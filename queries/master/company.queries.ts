import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";
import { MASTER_ENDPOINTS } from "@/lib/api/endpoints/master.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import type {
  CompanyItem,
  CompanyListParams,
  CompanyListResult,
  CompanyPayload,
  CompanyStatus,
} from "@/types/company";

function looksLikeUrl(value: unknown): boolean {
  return (
    typeof value === "string" &&
    (value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("/") ||
      value.startsWith("data:"))
  );
}

export function normalizeCompany(raw: any): CompanyItem {
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const rawStatus = String(raw?.status ?? "ACTIVE").toUpperCase();
  const status: CompanyStatus =
    rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0"
      ? "DEACTIVE"
      : "ACTIVE";

  const logoObj =
    typeof raw?.company_logo === "object" && raw?.company_logo !== null
      ? raw.company_logo
      : null;

  const logoUrl =
    raw?.company_logo_url ||
    logoObj?.url ||
    (looksLikeUrl(raw?.company_logo) ? String(raw.company_logo) : "") ||
    "";

  const logoUuid =
    raw?.company_logo_uuid ||
    logoObj?.uuid ||
    (!looksLikeUrl(raw?.company_logo) && typeof raw?.company_logo === "string"
      ? raw.company_logo
      : "") ||
    "";

  return {
    id: uuid,
    uuid,
    insurance_company_name: String(
      raw?.insurance_company_name || raw?.company_name || raw?.name || ""
    ).trim(),
    ado_code: String(raw?.ado_code || "").trim(),
    short_name: String(raw?.short_name || "").trim(),
    helpline_no: String(
      raw?.helpline_no || raw?.helpline_number || raw?.helpline || ""
    ).trim(),
    email: String(raw?.email || raw?.email_id || "").trim(),
    zone_head: String(raw?.zone_head || raw?.zone_head_name || "").trim(),
    zone_head_mobile: String(
      raw?.zone_head_mobile || raw?.zone_head_number || ""
    )
      .replace(/\D/g, "")
      .slice(-10),
    zone_head_email: String(raw?.zone_head_email || "").trim(),
    company_logo: String(logoUrl).trim(),
    company_logo_uuid: String(logoUuid).trim(),
    insurance_type: String(raw?.insurance_type || "GENERAL")
      .trim()
      .toUpperCase(),
    address_line1: String(
      raw?.address_line1 || raw?.address_line_1 || ""
    ).trim(),
    address_line2: String(
      raw?.address_line2 || raw?.address_line_2 || ""
    ).trim(),
    city: String(raw?.city || "").trim(),
    state: String(raw?.state || "").trim(),
    pincode: String(raw?.pincode || raw?.pin_code || "")
      .replace(/\D/g, "")
      .slice(0, 6),
    area_uuid: raw?.area_uuid ?? null,
    status,
    created_at: raw?.created_at || raw?.createdAt || undefined,
    updated_at: raw?.updated_at || raw?.updatedAt || undefined,
    raw,
  };
}

/**
 * GET /company — paginated company list with optional status & search filters
 */
export async function getCompanies(
  page = 1,
  page_size = 10,
  status?: CompanyStatus | "ALL" | "",
  search?: string
): Promise<CompanyListResult> {
  const res = await apiClient.get<any>(MASTER_ENDPOINTS.COMPANY, {
    params: {
      page,
      page_size,
      per_page: page_size,
      status: status && status !== "ALL" ? status : undefined,
      search: search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load companies");
  }

  const payload = res.data;
  const resMeta = (res as any)?.meta || payload?.meta;

  const rawItems: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.companies)
        ? payload.companies
        : Array.isArray(payload?.rows)
          ? payload.rows
          : [];

  const totalFromMeta =
    resMeta?.total_rows ??
    resMeta?.total ??
    payload?.total_rows ??
    payload?.total ??
    payload?.pagination?.total;

  const total =
    totalFromMeta !== undefined && totalFromMeta !== null
      ? Number(totalFromMeta) || 0
      : rawItems.length;

  const totalPages = Math.max(
    1,
    Number(
      resMeta?.total_pages ??
        resMeta?.totalPages ??
        payload?.total_pages ??
        payload?.totalPages ??
        payload?.pagination?.totalPages ??
        Math.ceil(total / Math.max(1, page_size))
    ) || 1
  );

  return {
    items: rawItems.map(normalizeCompany),
    total,
    page,
    pageSize: page_size,
    totalPages,
  };
}

/**
 * POST /company — create a new insurance company
 */
export async function createCompany(payload: CompanyPayload) {
  const res = await apiClient.post<any>(MASTER_ENDPOINTS.COMPANY, payload);
  if (!res.success) {
    const err = new Error(res.message || "Failed to create company") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * GET /company/:id — fetch single company details
 */
export async function GetCompanyByIdApi(id: string): Promise<CompanyItem> {
  const res = await apiClient.get<any>(`${MASTER_ENDPOINTS.COMPANY}/${id}`);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load company details");
  }

  const raw = res.data?.company || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Company record not found");
  }

  return normalizeCompany(record);
}

/**
 * PUT /company/:id — update an existing company
 */
export async function updateCompany(id: string, payload: CompanyPayload) {
  const res = await apiClient.put<any>(
    `${MASTER_ENDPOINTS.COMPANY}/${id}`,
    payload
  );
  if (!res.success) {
    const err = new Error(res.message || "Failed to update company") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  return res.data;
}

/**
 * PATCH /company/:id — deactivate a company
 */
export async function DeactiveCompany(
  id: string,
  body: { status: "DEACTIVE" } = { status: "DEACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.COMPANY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate company");
  }
  return res.data;
}

/**
 * PATCH /company/:id — activate a company
 */
export async function activateCompany(
  id: string,
  body: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${MASTER_ENDPOINTS.COMPANY}/${id}`,
    body
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate company");
  }
  return res.data;
}

const MAX_LOGO_UPLOAD_BYTES = 350 * 1024; // Auto-optimize oversized logos before upload

export async function compressLogoImageForUpload(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  if (file.type === "image/svg+xml" || file.size <= MAX_LOGO_UPLOAD_BYTES) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const origW = img.naturalWidth || img.width || 800;
        const origH = img.naturalHeight || img.height || 800;
        const maxDim = 800;
        const baseScale = Math.min(1, maxDim / Math.max(origW, origH));

        const tryEncode = (
          scale: number,
          mime: string,
          quality?: number
        ): Promise<Blob | null> =>
          new Promise((resBlob) => {
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(origW * scale));
            canvas.height = Math.max(1, Math.round(origH * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resBlob(null);
              return;
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => resBlob(blob), mime, quality);
          });

        void (async () => {
          const attempts: Array<{
            scale: number;
            mime: string;
            quality: number;
            ext: string;
          }> = [
            { scale: baseScale, mime: "image/webp", quality: 0.85, ext: "webp" },
            { scale: baseScale, mime: "image/webp", quality: 0.68, ext: "webp" },
            {
              scale: baseScale * 0.75,
              mime: "image/webp",
              quality: 0.6,
              ext: "webp",
            },
            {
              scale: baseScale * 0.6,
              mime: "image/jpeg",
              quality: 0.72,
              ext: "jpg",
            },
          ];

          for (const attempt of attempts) {
            const blob = await tryEncode(
              attempt.scale,
              attempt.mime,
              attempt.quality
            );
            if (blob && blob.size <= MAX_LOGO_UPLOAD_BYTES) {
              const baseName = file.name.replace(/\.[^.]+$/, "") || "company_logo";
              resolve(
                new File([blob], `${baseName}.${attempt.ext}`, {
                  type: attempt.mime,
                })
              );
              return;
            }
          }

          // Final fallback at reduced dimensions
          const fallbackBlob = await tryEncode(baseScale * 0.5, "image/jpeg", 0.6);
          if (fallbackBlob && fallbackBlob.size < file.size) {
            const baseName = file.name.replace(/\.[^.]+$/, "") || "company_logo";
            resolve(
              new File([fallbackBlob], `${baseName}.jpg`, {
                type: "image/jpeg",
              })
            );
            return;
          }
          resolve(file);
        })();
      } catch {
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

function parseS3UploadResponse(data: any): { url: string; uuid: string } {
  const raw = data?.data ?? data;
  const d = Array.isArray(raw) ? raw[0] || {} : raw || {};

  const url = String(
    d?.aws_path ||
      d?.url ||
      d?.file_url ||
      d?.image_url ||
      d?.location ||
      d?.secure_url ||
      d?.path ||
      (typeof d === "string" ? d : "")
  ).trim();

  const rawUuid = String(
    d?.uuid || d?.file_uuid || d?.image_uuid || d?.s3_uuid || d?.id || ""
  ).trim();
  const uuid = /^https?:\/\//i.test(rawUuid) ? "" : rawUuid;

  return { url, uuid };
}

/**
 * POST /s3/upload (type=company_logo) — upload company logo image returning URL & UUID
 */
export async function uploadCompanyLogoApi(
  file: File
): Promise<{ url: string; uuid: string }> {
  const uploadFile = await compressLogoImageForUpload(file);

  const sendUpload = async (fieldKey: "files" | "file") => {
    const formData = new FormData();
    formData.append(fieldKey, uploadFile);
    return apiClient.upload<any>(UPLOAD_ENDPOINTS.IMAGE, formData, {
      params: { type: "company_logo" },
    });
  };

  let res = await sendUpload("files");
  if (
    !res.success &&
    typeof res.message === "string" &&
    /unexpected field|file.*required/i.test(res.message)
  ) {
    res = await sendUpload("file");
  }

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to upload company logo");
  }

  const { url, uuid } = parseS3UploadResponse(res.data);

  if (!url && !uuid) {
    throw new Error("Upload succeeded but server did not return logo URL or UUID");
  }

  return { url, uuid };
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useCompaniesQuery(params: CompanyListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.COMPANY_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      getCompanies(
        params.page,
        params.page_size,
        params.status,
        params.search
      ),
  });
}

export function useCompanyByIdQuery(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.MASTER.COMPANY_DETAIL(id),
    enabled: Boolean(id),
    queryFn: () => GetCompanyByIdApi(id),
  });
}

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CompanyPayload) => createCompany(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.COMPANIES,
      });
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CompanyPayload }) =>
      updateCompany(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.COMPANIES,
      });
    },
  });
}

export function useDeactivateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => DeactiveCompany(id, { status: "DEACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.COMPANIES,
      });
    },
  });
}

export function useActivateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => activateCompany(id, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.MASTER.COMPANIES,
      });
    },
  });
}

export function useUploadCompanyLogoMutation() {
  return useMutation({
    mutationFn: (file: File) => uploadCompanyLogoApi(file),
  });
}
