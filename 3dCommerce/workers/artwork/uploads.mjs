import { createHash } from "node:crypto";
import sharp from "sharp";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
export async function processUpload(pool, s3, Bucket) {
  const {
    rows: [u],
  } =
    await pool.query(`update private.uploads set state='validating',attempts=attempts+1,lease_until=now()+interval '2 minutes' where id=(
 select id from private.uploads where state in ('queued','validating') and attempts<5 and (lease_until is null or lease_until<now()) order by created_at for update skip locked limit 1) returning *`);
  if (!u) return false;
  try {
    const source = await s3.send(
      new GetObjectCommand({ Bucket, Key: u.stage_key }),
    );
    if (source.ContentLength !== u.size_bytes) throw Error("rejected");
    const bytes = Buffer.from(await source.Body.transformToByteArray());
    const img = sharp(bytes, { limitInputPixels: 32000000 });
    const meta = await img.metadata();
    if (
      "image/" + meta.format !== u.mime ||
      !meta.width ||
      !meta.height ||
      meta.pages > 1
    )
      throw Error("rejected");
    await img.clone().raw().toBuffer();
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const key = "assets/" + u.owner + "/" + u.id + "/" + checksum + "/original";
    await s3.send(
      new PutObjectCommand({
        Bucket,
        Key: key,
        Body: bytes,
        ContentType: u.mime,
      }),
    );
    await pool.query(
      "update private.uploads set state='validated',validated_key=$1,checksum=$2,width=$3,height=$4 where id=$5 and attempts=$6",
      [key, checksum, meta.width, meta.height, u.id, u.attempts],
    );
  } catch (e) {
    await pool.query(
      "update private.uploads set state=case when attempts>=5 or $2 then 'rejected' else 'queued' end where id=$1 and attempts=$3",
      [u.id, e.message === "rejected", u.attempts],
    );
  }
  return true;
}
export async function sweep(pool, s3, Bucket) {
  const { rows } = await pool.query(
    "select id,stage_key from private.uploads where created_at<now()-interval '1 day' and state in ('pending','rejected','validated') and stage_key not like 'cleared/%' limit 20",
  );
  for (const row of rows) {
    await s3.send(new DeleteObjectCommand({ Bucket, Key: row.stage_key }));
    await pool.query(
      "update private.uploads set stage_key='cleared/'||id,state=case when state='pending' then 'expired' else state end where id=$1",
      [row.id],
    );
  }
}
