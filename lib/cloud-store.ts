import "server-only";
import { neon } from "@neondatabase/serverless";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function cloudEnabled() {
  return process.env.PRINCORR_STORAGE_BACKEND === "cloud";
}

export function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw Error("Neon is not configured.");
  return neon(url);
}

let client: S3Client | undefined;
function bucket() {
  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_PRIVATE_BUCKET,
  } = process.env;
  if (
    !R2_ACCOUNT_ID ||
    !/^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID) ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_PRIVATE_BUCKET
  )
    throw Error("R2 is not configured.");
  client ??= new S3Client({
    region: "auto",
    forcePathStyle: true,
    endpoint: "https://" + R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
  return { client, bucket: R2_PRIVATE_BUCKET };
}

export async function uploadObject(key: string, bytes: Buffer) {
  const r2 = bucket();
  await r2.client.send(
    new PutObjectCommand({
      Bucket: r2.bucket,
      Key: key,
      Body: bytes,
      ContentType: key.endsWith(".webp")
        ? "image/webp"
        : "application/octet-stream",
    }),
  );
}

export async function publicImage(key: string) {
  const r2 = bucket();
  const result = await r2.client.send(
    new GetObjectCommand({ Bucket: r2.bucket, Key: key }),
  );
  if (!result.Body) return new Response(null, { status: 404 });
  return new Response(result.Body.transformToWebStream() as ReadableStream, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function signedDownload(key: string, filename: string) {
  const r2 = bucket();
  return getSignedUrl(
    r2.client,
    new GetObjectCommand({
      Bucket: r2.bucket,
      Key: key,
      ResponseContentType: "application/octet-stream",
      ResponseContentDisposition: 'attachment; filename="' + filename + '"',
      ResponseCacheControl: "private, no-store",
    }),
    { expiresIn: 120 },
  );
}
