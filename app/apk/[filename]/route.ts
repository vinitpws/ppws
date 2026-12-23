import { NextResponse } from "next/server";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const DEFAULT_APK_FILENAME = "PWS_ADMIN.apk";
const APK_MIME_TYPE = "application/vnd.android.package-archive";

async function findFirstExistingFile(
  candidates: string[]
): Promise<{ filePath: string; size: number; mtime: Date } | null> {
  for (const filePath of candidates) {
    try {
      const info = await stat(filePath);
      if (info.isFile()) {
        return { filePath, size: info.size, mtime: info.mtime };
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function getApkCandidates(requestedName: string): string[] {
  const cwd = process.cwd();
  return [
    path.join(cwd, ".apk-storage", DEFAULT_APK_FILENAME),
    path.join(cwd, ".apk-storage", path.basename(requestedName)),
    path.join(cwd, "public", "apk", DEFAULT_APK_FILENAME),
    path.join(cwd, "public", DEFAULT_APK_FILENAME),
  ];
}

function getMetadataCandidates(): string[] {
  const cwd = process.cwd();
  return [
    path.join(cwd, ".apk-storage", "apk-metadata.json"),
    path.join(cwd, "public", "apk", "apk-metadata.json"),
    path.join(cwd, "public", "apk-metadata.json"),
  ];
}

async function handleRequest(
  filename: string,
  method: "GET" | "HEAD"
): Promise<NextResponse> {
  const safeName = path.basename(filename || "");

  if (safeName === "apk-metadata.json") {
    const found = await findFirstExistingFile(getMetadataCandidates());
    if (!found) {
      return NextResponse.json(
        { has_apk: false, message: "No live APK metadata found." },
        {
          status: 404,
          headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
        }
      );
    }

    if (method === "HEAD") {
      return new NextResponse(null, {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(found.size),
          "Last-Modified": found.mtime.toUTCString(),
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    const content = await readFile(/*turbopackIgnore: true*/ found.filePath, "utf8");
    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  }

  if (!safeName.toLowerCase().endsWith(".apk")) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const found = await findFirstExistingFile(getApkCandidates(safeName));
  if (!found) {
    return NextResponse.json(
      { message: "APK binary not uploaded yet." },
      { status: 404 }
    );
  }

  const headers = {
    "Content-Type": APK_MIME_TYPE,
    "Content-Disposition": `attachment; filename="${DEFAULT_APK_FILENAME}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Content-Length": String(found.size),
    "Last-Modified": found.mtime.toUTCString(),
  };

  if (method === "HEAD") {
    return new NextResponse(null, { status: 200, headers });
  }

  const buffer = await readFile(/*turbopackIgnore: true*/ found.filePath);
  return new NextResponse(buffer, { status: 200, headers });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  return handleRequest(filename, "GET");
}

export async function HEAD(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  return handleRequest(filename, "HEAD");
}
