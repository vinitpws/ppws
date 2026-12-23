import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_APK_FILENAME = "PWS_ADMIN.apk";
const APK_MIME_TYPE = "application/vnd.android.package-archive";

function getStorageDir() {
  return path.join(process.cwd(), ".apk-storage");
}

export async function POST(request: Request) {
  try {
    const rawHeaderName = request.headers.get("x-file-name") || "";
    const originalName = rawHeaderName
      ? decodeURIComponent(rawHeaderName).trim()
      : DEFAULT_APK_FILENAME;

    if (!originalName.toLowerCase().endsWith(".apk")) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid file. Only Android .apk binaries are accepted.",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength === 0) {
      return NextResponse.json(
        { success: false, message: "Uploaded APK file is empty." },
        { status: 400 }
      );
    }

    const storageDir = getStorageDir();
    await mkdir(storageDir, { recursive: true });

    const apkPath = path.join(storageDir, DEFAULT_APK_FILENAME);
    await writeFile(apkPath, buffer);

    const metadata = {
      has_apk: true,
      file_name: DEFAULT_APK_FILENAME,
      original_name: originalName,
      file_size: buffer.byteLength,
      uploaded_at: new Date().toISOString(),
      download_url: `/apk/${DEFAULT_APK_FILENAME}`,
      content_type: APK_MIME_TYPE,
    };

    const metaPath = path.join(storageDir, "apk-metadata.json");
    await writeFile(metaPath, JSON.stringify(metadata, null, 2), "utf8");

    return NextResponse.json({
      success: true,
      message: "APK uploaded successfully.",
      data: metadata,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        message: err?.message || "Failed to store APK binary.",
      },
      { status: 500 }
    );
  }
}
