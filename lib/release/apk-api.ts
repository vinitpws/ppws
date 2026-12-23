export const APK_MIME_TYPE = "application/vnd.android.package-archive";
export const DEFAULT_APK_FILENAME = "PWS_ADMIN.apk";
export const LOCAL_STORAGE_KEY = "pwc_react_apk_metadata";

export interface ApkMetadata {
  has_apk: boolean;
  file_name: string;
  original_name: string;
  file_size: number;
  uploaded_at: string;
  download_url: string;
  content_type: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let unitIdx = 0;
  while (val >= 1024 && unitIdx < units.length - 1) {
    val /= 1024;
    unitIdx += 1;
  }
  return `${val >= 100 || unitIdx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[unitIdx]}`;
}

export function getApkDownloadUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/apk/${DEFAULT_APK_FILENAME}`;
  }
  return `/apk/${DEFAULT_APK_FILENAME}`;
}

function readStoredApkMetadata(): Partial<ApkMetadata> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<ApkMetadata>) : null;
  } catch {
    return null;
  }
}

function saveStoredApkMetadata(meta: ApkMetadata): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Resolves live APK metadata from `/apk/apk-metadata.json`, `/apk-metadata.json`,
 * `localStorage`, and live `HEAD` inspection of `/apk/PWS_ADMIN.apk`.
 */
export async function getApkVersion(): Promise<ApkMetadata> {
  const defaultUrl = getApkDownloadUrl();
  let meta: Partial<ApkMetadata> = {};

  for (const metaPath of ["/apk/apk-metadata.json", "/apk-metadata.json"]) {
    try {
      const res = await fetch(`${metaPath}?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as Partial<ApkMetadata>;
        if (json && typeof json === "object") {
          meta = json;
          break;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const local = readStoredApkMetadata();
  if (!meta.file_size && local) {
    meta = { ...local, ...meta };
  }

  let headSize = 0;
  let headLastModified = "";
  let binaryExists = false;

  for (const apkPath of [
    `/apk/${DEFAULT_APK_FILENAME}`,
    `/${DEFAULT_APK_FILENAME}`,
  ]) {
    try {
      const headRes = await fetch(`${apkPath}?t=${Date.now()}`, {
        method: "HEAD",
        cache: "no-store",
      });
      if (headRes.ok) {
        binaryExists = true;
        const len = Number(headRes.headers.get("content-length") || "0");
        if (Number.isFinite(len) && len > 0) headSize = len;
        headLastModified = headRes.headers.get("last-modified") || "";
        break;
      }
    } catch {
      // Continue trying fallback
    }
  }

  const resolvedSize = headSize || Number(meta.file_size || 0);
  const hasApk = binaryExists || Boolean(meta.has_apk && resolvedSize > 0);
  const uploadedAt =
    meta.uploaded_at ||
    (headLastModified ? new Date(headLastModified).toISOString() : "");

  return {
    has_apk: hasApk,
    file_name: meta.file_name || DEFAULT_APK_FILENAME,
    original_name: meta.original_name || meta.file_name || DEFAULT_APK_FILENAME,
    file_size: resolvedSize,
    uploaded_at: uploadedAt,
    download_url: defaultUrl,
    content_type: meta.content_type || APK_MIME_TYPE,
  };
}

export interface ApkUploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

/**
 * Validates `.apk` extension and streams raw binary to `POST /api/direct-apk-upload`
 * with byte-level upload progress, falling back to `localStorage` metadata if static.
 */
export async function uploadApkFile(
  file: File,
  onProgress?: (progress: ApkUploadProgress) => void
): Promise<ApkMetadata> {
  if (!file || !file.name.toLowerCase().endsWith(".apk")) {
    throw new Error(
      "Invalid file. Please select an Android APK file ending with .apk"
    );
  }

  const downloadUrl = getApkDownloadUrl();

  const result = await new Promise<ApkMetadata>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/direct-apk-upload", true);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(
          100,
          Math.round((event.loaded / Math.max(1, event.total)) * 100)
        );
        onProgress({
          loaded: event.loaded,
          total: event.total,
          percent,
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText || "{}");
          const data = parsed?.data || parsed || {};
          const meta: ApkMetadata = {
            has_apk: true,
            file_name: data.file_name || DEFAULT_APK_FILENAME,
            original_name: data.original_name || file.name,
            file_size: Number(data.file_size || file.size),
            uploaded_at: data.uploaded_at || new Date().toISOString(),
            download_url: downloadUrl,
            content_type: APK_MIME_TYPE,
          };
          saveStoredApkMetadata(meta);
          resolve(meta);
          return;
        } catch {
          // Proceed with fallback metadata
        }
      }

      if (xhr.status === 404 || xhr.status === 405) {
        const fallbackMeta: ApkMetadata = {
          has_apk: true,
          file_name: DEFAULT_APK_FILENAME,
          original_name: file.name,
          file_size: file.size,
          uploaded_at: new Date().toISOString(),
          download_url: downloadUrl,
          content_type: APK_MIME_TYPE,
        };
        saveStoredApkMetadata(fallbackMeta);
        resolve(fallbackMeta);
        return;
      }

      let message = "Failed to upload APK binary.";
      try {
        const parsedErr = JSON.parse(xhr.responseText || "{}");
        if (parsedErr?.message) message = parsedErr.message;
      } catch {
        // Ignore parse error
      }
      reject(new Error(message));
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading APK binary."));
    };

    xhr.send(file);
  });

  return result;
}

/**
 * Triggers browser download with explicit APK filename & MIME type so mobile/desktop
 * browsers preserve `.apk` instead of saving as `.zip`.
 */
export function downloadApkFile(
  customUrl?: string,
  filename: string = DEFAULT_APK_FILENAME
): void {
  if (typeof window === "undefined") return;
  const targetUrl = customUrl || getApkDownloadUrl();
  const anchor = document.createElement("a");
  anchor.href = targetUrl;
  anchor.download = filename;
  anchor.type = APK_MIME_TYPE;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
