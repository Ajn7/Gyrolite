import { createClient } from "npm:@supabase/supabase-js@2.80.0";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "npm:@aws-sdk/client-s3@3.888.0";
import { getSignedUrl } from "npm:@aws-sdk/s3-request-presigner@3.888.0";
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      global: {
        headers: { Authorization: req.headers.get("authorization") ?? "" },
      },
    },
  );
  if (!(await db.auth.getUser()).data.user)
    return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await req.json();
  const client = new S3Client({
    endpoint: Deno.env.get("WASABI_ENDPOINT"),
    region: Deno.env.get("WASABI_REGION"),
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: Deno.env.get("WASABI_ACCESS_KEY_ID")!,
      secretAccessKey: Deno.env.get("WASABI_SECRET_ACCESS_KEY")!,
    },
  });
  if (body.action === "start-upload") {
    const { data, error } = await db.rpc("start_upload", {
      mime: body.mime,
      bytes: body.bytes,
    });
    if (error) return Response.json({ error: error.message }, { status: 422 });
    const row = data[0];
    const url = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: Deno.env.get("WASABI_BUCKET"),
        Key: row.staging,
        ContentType: body.mime,
        ContentLength: body.bytes,
      }),
      { expiresIn: 180 },
    );
    return Response.json(
      { id: row.id, url },
      { headers: { "cache-control": "no-store" } },
    );
  }
  if (body.action === "finalize-upload") {
    const { data, error } = await db.rpc("finalize_upload", {
      target: body.id,
    });
    return error || !data
      ? Response.json({ error: "Upload unavailable" }, { status: 404 })
      : Response.json({ state: data });
  }
  const { data: key } =
    body.action === "read-original"
      ? await db.rpc("resolve_design_asset", { asset: body.asset })
      : await db.rpc("resolve_order_file", { file_id: body.file });
  if (!key)
    return Response.json({ error: "File unavailable" }, { status: 404 });
  const url = await getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: Deno.env.get("WASABI_BUCKET"), Key: key }),
    { expiresIn: 120 },
  );
  return Response.json({ url }, { headers: { "cache-control": "no-store" } });
});
