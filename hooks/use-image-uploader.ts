"use client";

import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";
import { toast } from "sonner";

export interface UploadedImageResult {
  url: string;
  uuid: string;
}

export interface UploadImageVariables {
  type: string;
  formData: FormData;
}

export async function uploadImage(
  type: string,
  formData: FormData
): Promise<UploadedImageResult> {
  const res = await apiClient.upload<any>(UPLOAD_ENDPOINTS.IMAGE, formData, {
    params: { type },
  });

  if (!res.success) {
    throw new Error(res.message || "Error in uploading server");
  }

  const raw = res.data?.data ?? res.data ?? res;
  const fileData = Array.isArray(raw) ? raw[0] || {} : raw || {};

  const url = String(
    fileData?.url ||
      fileData?.aws_path ||
      fileData?.file_url ||
      fileData?.image_url ||
      fileData?.location ||
      fileData?.secure_url ||
      fileData?.path ||
      (typeof fileData === "string" ? fileData : "")
  ).trim();

  const rawUuid = String(
    fileData?.uuid ||
      fileData?.file_uuid ||
      fileData?.image_uuid ||
      fileData?.s3_uuid ||
      fileData?.id ||
      ""
  ).trim();
  const uuid = /^https?:\/\//i.test(rawUuid) ? "" : rawUuid;

  if (!url && !uuid) {
    throw new Error("Upload succeeded but server did not return URL or UUID");
  }

  return { url, uuid };
}

export async function deleteUploadedImage(uuid: string): Promise<void> {
  const cleanUuid = (uuid || "").trim();
  if (!cleanUuid || /^https?:\/\//i.test(cleanUuid)) return;
  const res = await apiClient.delete<any>(
    `${UPLOAD_ENDPOINTS.DELETE_IMAGE}/${encodeURIComponent(cleanUuid)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to delete uploaded image");
  }
}

/**
 * Reusable React Query image upload hook for `POST /s3/upload?type=<type>`.
 */
export function useImageUploader() {
  return useMutation({
    mutationFn: ({ type, formData }: UploadImageVariables) =>
      uploadImage(type, formData),
    onSuccess: () => {
      toast.success("Image successfully added");
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Error in uploading server"
      );
    },
  });
}
