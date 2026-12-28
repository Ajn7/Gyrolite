import { invoice, artwork } from "./render.mjs";
import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import pg from "pg";
import { processUpload, sweep } from "./uploads.mjs";
import {
  S3Client,
  CreateBucketCommand,
  HeadBucketCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
const env = process.env;
if (
  env.GYROLITE_LOCAL_FIXTURES !== "true" ||
  !["127.0.0.1", "localhost"].includes(new URL(env.DATABASE_URL).hostname) ||
  !["127.0.0.1", "localhost"].includes(new URL(env.WASABI_ENDPOINT).hostname)
)
  throw Error("Local fixture services required");
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 2 });
const s3 = new S3Client({
  endpoint: env.WASABI_ENDPOINT,
  region: env.WASABI_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.WASABI_ACCESS_KEY_ID,
    secretAccessKey: env.WASABI_SECRET_ACCESS_KEY,
  },
});
const Bucket = env.WASABI_BUCKET;
try {
  await s3.send(new HeadBucketCommand({ Bucket }));
} catch (e) {
  if (e.$metadata?.httpStatusCode !== 404) throw e;
  await s3.send(new CreateBucketCommand({ Bucket }));
}
async function publish(order, kind, label, bytes, contentType) {
  const hash = createHash("sha256").update(bytes).digest("hex");
  const key = "orders/" + order.id + "/" + kind + "/" + label + "/" + hash;
  await s3.send(
    new PutObjectCommand({
      Bucket,
      Key: key,
      Body: bytes,
      ContentType: contentType,
    }),
  );
  await pool.query(
    "insert into private.files(order_id,kind,label,object_key,sha256,content_type,size_bytes) values($1,$2,$3,$4,$5,$6,$7) on conflict(order_id,kind,label) do nothing",
    [order.id, kind, label, key, hash, contentType, bytes.length],
  );
}
let nextSweep = 0;
for (;;) {
  if (Date.now() > nextSweep) {
    await sweep(pool, s3, Bucket);
    // A pending external provider order needs reconciliation before releasing its coupon.
    await pool.query(`with expired as (
   update public.orders o set status='Expired',version=version+1 where status='Awaiting payment' and totals->>'fixture'='true' and created_at<now()-interval '30 minutes'
   and not exists(select 1 from private.gateway_orders g where g.order_id=o.id) returning id)
   insert into public.order_history(order_id,status) select id,'Expired' from expired`);
    nextSweep = Date.now() + 60000;
  }
  if (await processUpload(pool, s3, Bucket)) continue;
  const {
    rows: [job],
  } =
    await pool.query(`update private.jobs set state='running',lease_until=now()+interval '5 minutes',attempts=attempts+1 where id=(
 select id from private.jobs where state in ('queued','running') and attempts<5 and (lease_until is null or lease_until<now()) order by id for update skip locked limit 1) returning *`);
  if (!job) {
    if (process.argv.includes("--once")) break;
    await pause(1000);
    continue;
  }
  try {
    const {
      rows: [order],
    } = await pool.query("select * from public.orders where id=$1", [
      job.order_id,
    ]);
    if (!order.totals.fixture)
      throw Error("Fixture worker requires test order");
    if (job.kind === "invoice") await invoice(order, { pool, publish });
    else if (job.kind === "artwork")
      await artwork(order, {
        pool,
        publish,
        s3,
        Bucket,
        channel: env.PLAYWRIGHT_CHANNEL || undefined,
      });
    const manual=job.kind.startsWith("share/");
    if (manual || job.kind.startsWith("correction/") || ["confirmation", "invoice", "dispatch"].includes(job.kind)) {
      const channel=manual ? job.kind.split("/")[2] : null;
      if(channel!=="whatsapp") await pool.query(
        "insert into private.notifications(order_id,event,channel,destination) select $1,$2,'email',email from auth.users where id=$3 on conflict do nothing",
        [order.id, job.kind, order.owner],
      );
      if(channel!=="email") await pool.query(
        "insert into private.notifications(order_id,event,channel,destination) select $1,$2,'whatsapp',whatsapp from public.profiles where owner=$3 and opted_in_at is not null and withdrawn_at is null and whatsapp is not null on conflict do nothing",
        [order.id, job.kind, order.owner],
      );
    }
    await pool.query(
      "update private.jobs set state='done',lease_until=null where id=$1 and attempts=$2",
      [job.id, job.attempts],
    );
  } catch (e) {
    console.error("Job", job.id, "failed", e.name);
    await pool.query(
      "update private.jobs set state=case when attempts>=5 then 'failed' else 'queued' end,lease_until=now()+interval '15 seconds' where id=$1 and attempts=$2",
      [job.id, job.attempts],
    );
  }
}
await pool.end();
