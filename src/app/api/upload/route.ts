import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";
import { requireAdmin } from "@/lib/adminAuth";
import { reportError } from "@/lib/monitoring";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let uploadsTableReady: Promise<void> | null = null;

async function ensureUploadsTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!uploadsTableReady) {
    uploadsTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS uploaded_images (
          filename TEXT PRIMARY KEY,
          content_type TEXT NOT NULL,
          data_base64 TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      uploadsTableReady = null;
      throw err;
    });
  }

  await uploadsTableReady;
  return sql;
}

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
const MAX_DIMENSION_PX = 10_000;
const DANGEROUS_EXT_RE = /\.(php|phtml|phar|exe|sh|bat|cmd|js|mjs|cjs|html|htm|svg|xml|asp|aspx|jsp)(\.|$)/i;

function matchesImageMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 24) return false;
  if (ext === ".jpg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === ".png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === ".gif") {
    const header = buf.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (ext === ".webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function hasEmbeddedScriptOrPhp(buf: Buffer): boolean {
  const sample = buf.toString("latin1").toLowerCase();
  return (
    sample.includes("<?php") ||
    sample.includes("<script") ||
    sample.includes("<svg") ||
    sample.includes("<!doctype html")
  );
}

function hasSafeImageDimensions(buf: Buffer, ext: string): boolean {
  if (ext === ".png") {
    if (buf.length < 24 || buf.subarray(12, 16).toString("ascii") !== "IHDR") {
      return false;
    }
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    return (
      width > 0 &&
      height > 0 &&
      width <= MAX_DIMENSION_PX &&
      height <= MAX_DIMENSION_PX
    );
  }
  if (ext === ".gif") {
    const width = buf.readUInt16LE(6);
    const height = buf.readUInt16LE(8);
    return (
      width > 0 &&
      height > 0 &&
      width <= MAX_DIMENSION_PX &&
      height <= MAX_DIMENSION_PX
    );
  }
  if (ext === ".jpg") {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x00) {
        i += 2;
        continue;
      }
      if (i + 4 >= buf.length) break;
      const segLen = buf.readUInt16BE(i + 2);
      if (segLen < 2 || i + 2 + segLen > buf.length) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (i + 9 <= buf.length) {
          const height = buf.readUInt16BE(i + 5);
          const width = buf.readUInt16BE(i + 7);
          return (
            width > 0 &&
            height > 0 &&
            width <= MAX_DIMENSION_PX &&
            height <= MAX_DIMENSION_PX
          );
        }
      }
      i += 2 + segLen;
    }
    return false;
  }
  return true;
}

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const limited = await checkRateLimit(
    `upload:${getClientIp(request)}`,
    20,
    10 * 60 * 1000
  );
  if (limited) return limited;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required in 'file' field." },
        { status: 400 }
      );
    }

    if (file.name && DANGEROUS_EXT_RE.test(file.name)) {
      return NextResponse.json(
        { error: "Unsupported or unsafe filename." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or GIF images are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image size must be between 1 byte and 4 MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!matchesImageMagicBytes(buffer, ext)) {
      return NextResponse.json(
        { error: "File content does not match the declared image format." },
        { status: 400 }
      );
    }

    if (!hasSafeImageDimensions(buffer, ext)) {
      return NextResponse.json(
        { error: "Invalid or oversized image dimensions." },
        { status: 400 }
      );
    }

    if (hasEmbeddedScriptOrPhp(buffer)) {
      return NextResponse.json(
        { error: "Image rejected due to embedded script or markup content." },
        { status: 400 }
      );
    }

    const filename = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
      const blob = await put(`projects/${filename}`, buffer, {
        access: "public",
        contentType: file.type,
      });
      return NextResponse.json({ url: blob.url }, { status: 201 });
    }

    const sql = await ensureUploadsTable();
    if (sql) {
      await sql`
        INSERT INTO uploaded_images (filename, content_type, data_base64)
        VALUES (${filename}, ${file.type}, ${buffer.toString("base64")})
        ON CONFLICT (filename) DO UPDATE
        SET content_type = EXCLUDED.content_type, data_base64 = EXCLUDED.data_base64
      `;
      return NextResponse.json(
        { url: `/api/upload?file=${encodeURIComponent(filename)}` },
        { status: 201 }
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, filename), buffer);

    return NextResponse.json(
      { url: `/api/upload?file=${encodeURIComponent(filename)}` },
      { status: 201 }
    );
  } catch (error) {
    await reportError("image-upload", error);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const fileParam = request.nextUrl.searchParams.get("file");
  if (!fileParam) {
    return NextResponse.json(
      { error: "Missing 'file' query parameter." },
      { status: 400 }
    );
  }

  const safeName = path.basename(fileParam);
  if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) {
    return NextResponse.json(
      { error: "Unsupported file type." },
      { status: 400 }
    );
  }

  try {
    const sql = await ensureUploadsTable();
    if (sql) {
      const rows = (await sql`
        SELECT content_type, data_base64
        FROM uploaded_images
        WHERE filename = ${safeName}
        LIMIT 1
      `) as Array<{ content_type: string; data_base64: string }>;

      if (rows[0]?.data_base64) {
        const data = Buffer.from(rows[0].data_base64, "base64");
        return new NextResponse(data, {
          status: 200,
          headers: {
            "Content-Type": rows[0].content_type || contentType,
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": `inline; filename="${safeName}"`,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }

    const data = await readFile(path.join(UPLOAD_DIR, safeName));
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
