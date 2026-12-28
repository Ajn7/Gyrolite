import { createHash } from "node:crypto";
import pg from "pg";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
const env = process.env;
for (const value of [env.DATABASE_URL, env.WASABI_ENDPOINT])
  if (!["localhost", "127.0.0.1"].includes(new URL(value).hostname))
    throw Error("Use isolated local restore services");
const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
const s3 = new S3Client({
  endpoint: env.WASABI_ENDPOINT,
  region: env.WASABI_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.WASABI_ACCESS_KEY_ID,
    secretAccessKey: env.WASABI_SECRET_ACCESS_KEY,
  },
});
try {
  const result = await db.query(
    "select object_key,sha256 from private.files union all select validated_key,checksum from private.uploads where state='validated'",
  );
  for (const row of result.rows) {
    const obj = await s3.send(
      new GetObjectCommand({ Bucket: env.WASABI_BUCKET, Key: row.object_key }),
    );
    const hash = createHash("sha256");
    for await (const buf of obj.Body) hash.update(buf);
    if (hash.digest("hex") !== row.sha256)
      throw Error("Restored object checksum mismatch");
  }
  console.log("Verified " + result.rowCount + " object references.");
} finally {
  await db.end();
}
