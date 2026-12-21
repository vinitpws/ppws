"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { AppSelect } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  BajajFilePreviewDialog,
  BajajFileUploadField,
} from "@/components/policy/bajaj/steps/bajaj-file-upload-field";
import {
  BAJAJ_KYC_DOC_OPTIONS,
  buildBajajStep6AadhaarInitiatePayload,
  buildBajajStep6DocUploadPayload,
  buildBajajStep6OtpVerifyPayload,
  buildBajajStep6PanPayload,
  collageTwoImagesToBase64,
  extractOtpId,
  isKycSuccess,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  formatPanInput,
  validateBajajStep6,
  validateFileUpload,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import {
  getBajajStep6CkycAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  BajajProposalRecord,
  BajajStep6KycState,
} from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function isTruthyKycFlag(val: unknown): boolean {
  if (val === true || val === 1) return true;
  const s = String(val ?? "").trim().toLowerCase();
  return s === "true" || s === "1";
}

function fileToRawBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf("base64,");
      resolve(idx !== -1 ? result.slice(idx + 7) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read selected file."));
    reader.readAsDataURL(file);
  });
}

function extractApiErrCodeAndMsg(raw: any): {
  errCode: string;
  errMsg: string;
} {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const kd = d?.kyc_data || d;
  return {
    errCode: String(
      kd?.errCode ?? kd?.errorCode ?? kd?.error_code ?? d?.errCode ?? ""
    ).trim(),
    errMsg: String(
      kd?.errMsg ?? kd?.errorMsg ?? kd?.message ?? d?.errMsg ?? d?.message ?? ""
    ).trim(),
  };
}

function BajajAnimatedSuccessSeal() {
  const points: string[] = [];
  const spikes = 12;
  const outerR = 46;
  const innerR = 39;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    points.push(
      `${(50 + r * Math.cos(angle)).toFixed(2)},${(50 + r * Math.sin(angle)).toFixed(2)}`
    );
  }

  return (
    <div className="relative flex h-20 w-20 items-center justify-center select-none">
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.92, 1.18, 0.92], opacity: [0.35, 0.08, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-1 rounded-full bg-[#0277BD]/25"
      />
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        initial={{ scale: 0.6, opacity: 0, rotate: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: 360 }}
        transition={{
          scale: { type: "spring", stiffness: 240, damping: 18 },
          opacity: { duration: 0.25 },
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
        }}
        className="absolute inset-0 h-full w-full"
      >
        <polygon
          points={points.join(" ")}
          className="fill-sky-100 dark:fill-sky-950/60"
          strokeLinejoin="round"
        />
      </motion.svg>
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.08, type: "spring", stiffness: 280, damping: 18 }}
        className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#0277BD] to-[#01579B] text-white shadow-xs"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 fill-none stroke-current"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <motion.path
            d="M5 13l4 4L19 7"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.22, duration: 0.35, ease: "easeOut" }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

interface BajajStep6CKYCProps {
  proposal?: BajajProposalRecord;
  kycState: BajajStep6KycState;
  isFetching?: boolean;
  onRefetchCustomerDetails?: () => Promise<void>;
  onChange: (next: BajajStep6KycState) => void;
  onSubmitStep6Payload: (
    payload: Record<string, any>
  ) => Promise<{ data?: any; error?: string }>;
  onCompleteAndNext: () => Promise<void>;
  onBack: () => void;
  isSubmitting: boolean;
}

export function BajajStep6CKYC({
  proposal,
  kycState,
  isFetching = false,
  onRefetchCustomerDetails,
  onChange,
  onSubmitStep6Payload,
  onCompleteAndNext,
  onBack,
  isSubmitting,
}: BajajStep6CKYCProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [verificationMethod, setVerificationMethod] = useState<"otp" | "direct">(
    "otp"
  );
  const [otpValue, setOtpValue] = useState("");
  const [otpError, setOtpError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const [isDualSingleCollage, setIsDualSingleCollage] = useState<"yes" | "no">(
    "no"
  );
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [docFilename, setDocFilename] = useState("");
  const [previewUrls, setPreviewUrls] = useState<{
    single?: string;
    front?: string;
    back?: string;
  }>({});
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const [isInitiating, setIsInitiating] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isDocUploading, setIsDocUploading] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);

  const didMountRefetchRef = useRef(false);
  const previewUrlsRef = useRef(previewUrls);
  previewUrlsRef.current = previewUrls;

  const revokeAllPreviews = useCallback((urls = previewUrlsRef.current) => {
    if (urls.single) URL.revokeObjectURL(urls.single);
    if (urls.front) URL.revokeObjectURL(urls.front);
    if (urls.back) URL.revokeObjectURL(urls.back);
  }, []);

  // Cleanup preview object URLs on unmount
  useEffect(() => {
    return () => {
      revokeAllPreviews();
    };
  }, [revokeAllPreviews]);

  // Trigger customer/proposal details refetch on entering Step 6
  useEffect(() => {
    if (didMountRefetchRef.current || !onRefetchCustomerDetails) return;
    didMountRefetchRef.current = true;
    void onRefetchCustomerDetails();
  }, [onRefetchCustomerDetails]);

  // Sync kycVerified & prefill from latest customer/proposal details
  useEffect(() => {
    if (!proposal) return;
    const raw = proposal.raw || {};
    const detailsVerified =
      isTruthyKycFlag(raw?.is_kyc_done) ||
      isTruthyKycFlag(raw?.ckyc_verified) ||
      isTruthyKycFlag(proposal.is_kyc_done);

    const headMember =
      proposal.members.find(
        (m) => m.is_head || m.relation.trim().toUpperCase() === "SELF"
      ) || proposal.members[0];

    const fallbackFirst =
      headMember?.first_name || proposal.step1.first_name || "";
    const fallbackMiddle =
      headMember?.middle_name || proposal.step1.middle_name || "";
    const fallbackLast =
      headMember?.last_name || proposal.step1.last_name || "";
    const fallbackMobile =
      proposal.step1.mobile ||
      String(raw?.mobile_number || raw?.mobile || "")
        .replace(/\D/g, "")
        .slice(-10);
    const fallbackPrem = String(
      proposal.step5_data?.finalPremium ||
        raw?.total_payable_premium ||
        raw?.basic_premium ||
        ""
    );
    const fallbackQno = String(
      raw?.bajaj_json_policy?.bajaj_qno ||
        raw?.travel_ref_no ||
        raw?.quotation_no ||
        raw?.unique_code ||
        proposal.step3.bajaj_qno ||
        proposal.step5_data?.quotationNo ||
        raw?.quotationCode ||
        ""
    ).trim();

    const needsVerifiedSync = detailsVerified && !kycState.verified;
    const needsPrefill =
      (!kycState.kyc_first_name && fallbackFirst) ||
      (!kycState.kyc_last_name && fallbackLast) ||
      (!kycState.kyc_mobile_no && fallbackMobile) ||
      (!kycState.kyc_premium_amount && fallbackPrem) ||
      (!kycState.kyc_quotation_no && fallbackQno) ||
      !kycState.premiumFrequency;

    if (needsVerifiedSync || needsPrefill) {
      onChange({
        ...kycState,
        verified: detailsVerified || kycState.verified,
        status:
          detailsVerified || kycState.verified ? "VERIFIED" : kycState.status,
        kyc_first_name: kycState.kyc_first_name || fallbackFirst,
        kyc_middle_name: kycState.kyc_middle_name || fallbackMiddle,
        kyc_last_name: kycState.kyc_last_name || fallbackLast,
        kyc_mobile_no: kycState.kyc_mobile_no || fallbackMobile,
        kyc_premium_amount: kycState.kyc_premium_amount || fallbackPrem,
        kyc_quotation_no: kycState.kyc_quotation_no || fallbackQno,
        premiumFrequency: kycState.premiumFrequency || "B",
      });
    }
  }, [proposal, kycState, onChange]);

  // 30-second OTP resend countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResendCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const kycVerified = Boolean(
    kycState.verified ||
      isTruthyKycFlag(proposal?.raw?.is_kyc_done) ||
      isTruthyKycFlag(proposal?.is_kyc_done)
  );

  const anyBusy =
    isSubmitting ||
    isInitiating ||
    isVerifyingOtp ||
    isDocUploading ||
    isEncoding ||
    isFetching;

  useRegisterAutoFill(
    !kycVerified
      ? {
          id: "bajaj-policy-step-6",
          label: "Bajaj Step 6 CKYC",
          onFill: () => {
            onChange(getBajajStep6CkycAutoFillValues(kycState));
            setErrors({});
            setOtpError("");
            toast.success("Bajaj Step 6 CKYC fields auto-filled.");
          },
        }
      : null
  );

  const docConfig = BAJAJ_KYC_DOC_OPTIONS.find(
    (d) => d.value === kycState.kyc_doc_type
  );
  const isDualDoc = Boolean(docConfig?.dualSide);

  const handleToggleHasAadhaar = (nextVal: "yes" | "no") => {
    if (kycState.kyc_has_aadhaar === nextVal) return;
    revokeAllPreviews();
    setPreviewUrls({});
    setSingleFile(null);
    setFrontFile(null);
    setBackFile(null);
    setDocFilename("");
    setIsDualSingleCollage("no");
    setOtpValue("");
    setOtpError("");
    setResendCooldown(0);
    setErrors({});
    onChange({
      ...kycState,
      kyc_has_aadhaar: nextVal,
      kyc_doc_type: nextVal === "yes" ? "AADHAAR" : "",
      kyc_id_type: "AADHAAR",
      kyc_aadhaar_no: "",
      kyc_pan_no: "",
      kyc_document_base64: "",
      otp_id: "",
      status: "NOT_STARTED",
    });
  };

  const handleDocTypeChange = (
    nextDocType: BajajStep6KycState["kyc_doc_type"]
  ) => {
    revokeAllPreviews();
    setPreviewUrls({});
    setSingleFile(null);
    setFrontFile(null);
    setBackFile(null);
    setDocFilename("");
    setIsDualSingleCollage("no");
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.kyc_doc_type;
      delete copy.kyc_document_base64;
      return copy;
    });
    onChange({
      ...kycState,
      kyc_doc_type: nextDocType,
      kyc_document_base64: "",
    });
  };

  const handleSingleFileSelect = async (file: File | null) => {
    if (previewUrls.single) URL.revokeObjectURL(previewUrls.single);
    setSingleFile(file);
    if (!file) {
      setDocFilename("");
      setPreviewUrls((p) => ({ ...p, single: undefined }));
      onChange({ ...kycState, kyc_document_base64: "" });
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrls((p) => ({ ...p, single: nextUrl }));
    try {
      setIsEncoding(true);
      const rawB64 = await fileToRawBase64(file);
      setDocFilename(file.name);
      onChange({ ...kycState, kyc_document_base64: rawB64 });
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.kyc_document_base64;
        return copy;
      });
    } catch {
      toast.error("Unable to read selected file.");
    } finally {
      setIsEncoding(false);
    }
  };

  const handleDualSideFiles = async (
    nextFront: File | null,
    nextBack: File | null
  ) => {
    if (nextFront !== frontFile && previewUrls.front) {
      URL.revokeObjectURL(previewUrls.front);
    }
    if (nextBack !== backFile && previewUrls.back) {
      URL.revokeObjectURL(previewUrls.back);
    }
    const nextFrontUrl =
      nextFront === null
        ? undefined
        : nextFront !== frontFile
          ? URL.createObjectURL(nextFront)
          : previewUrls.front;
    const nextBackUrl =
      nextBack === null
        ? undefined
        : nextBack !== backFile
          ? URL.createObjectURL(nextBack)
          : previewUrls.back;
    setFrontFile(nextFront);
    setBackFile(nextBack);
    setPreviewUrls({
      front: nextFrontUrl,
      back: nextBackUrl,
    });

    // Only encode & populate kyc_document_base64 once BOTH front and back are uploaded
    if (!nextFront || !nextBack) {
      setDocFilename("");
      onChange({ ...kycState, kyc_document_base64: "" });
      return;
    }

    try {
      setIsEncoding(true);
      const b64 = await collageTwoImagesToBase64(nextFront, nextBack);
      setDocFilename(`${nextFront.name} + ${nextBack.name}`);
      onChange({ ...kycState, kyc_document_base64: b64 });
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.kyc_document_base64;
        return copy;
      });
    } catch {
      toast.error("Unable to collage Front and Back images.");
    } finally {
      setIsEncoding(false);
    }
  };

  const markVerifiedAndRefresh = async (successToast: string) => {
    onChange({
      ...kycState,
      verified: true,
      status: "VERIFIED",
      otp_id: "",
    });
    setOtpValue("");
    setOtpError("");
    toast.success(successToast);
    if (onRefetchCustomerDetails) {
      await onRefetchCustomerDetails();
    }
  };

  const runBaseValidation = (): boolean => {
    const baseErrs = validateBajajStep6(kycState, "base_only");
    if (Object.keys(baseErrs).length > 0) {
      setErrors(baseErrs);
      toast.error("Please complete all required customer CKYC details.");
      return false;
    }
    return true;
  };

  const handleDirectVerify = async () => {
    if (!runBaseValidation()) return;
    const errs = validateBajajStep6(kycState, "direct");
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error("Please fix the highlighted Aadhaar / PAN field.");
      return;
    }
    setErrors({});

    const docTypeCode: "E" | "C" = kycState.kyc_id_type === "PAN" ? "C" : "E";
    const docNumber =
      docTypeCode === "C" ? kycState.kyc_pan_no : kycState.kyc_aadhaar_no;

    try {
      setIsInitiating(true);
      const { data: res, error } = await onSubmitStep6Payload(
        buildBajajStep6PanPayload({
          docTypeCode,
          docNumber,
          quotation_no: kycState.kyc_quotation_no,
          first_name: kycState.kyc_first_name,
          middle_name: kycState.kyc_middle_name,
          last_name: kycState.kyc_last_name,
          premiumFrequency: kycState.premiumFrequency || "B",
        })
      );

      if (error || !res) {
        toast.error(error || "Direct CKYC lookup failed.");
        return;
      }

      if (isKycSuccess(res)) {
        await markVerifiedAndRefresh("Direct CKYC verified successfully!");
      } else {
        const { errMsg } = extractApiErrCodeAndMsg(res);
        toast.error(
          errMsg || "Direct KYC lookup did not match. Try OTP or Document Upload."
        );
      }
    } finally {
      setIsInitiating(false);
    }
  };

  const handleInitiateOtp = async () => {
    if (!runBaseValidation()) return;
    const errs = validateBajajStep6(kycState, "initiate_otp");
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error("Please fix the highlighted Aadhaar / PAN field.");
      return;
    }
    setErrors({});

    const docType: "E" | "C" = kycState.kyc_id_type === "PAN" ? "C" : "E";
    const docNumber =
      docType === "C" ? kycState.kyc_pan_no : kycState.kyc_aadhaar_no;
    const kycMode = docType === "C" ? "CKYC" : "EKYC";

    try {
      setIsInitiating(true);
      const { data: res, error } = await onSubmitStep6Payload(
        buildBajajStep6AadhaarInitiatePayload({
          docType,
          docNumber,
          quotation_no: kycState.kyc_quotation_no,
          mobile_no: kycState.kyc_mobile_no,
          first_name: kycState.kyc_first_name,
          middle_name: kycState.kyc_middle_name,
          last_name: kycState.kyc_last_name,
          kycMode,
          premium_amount: kycState.kyc_premium_amount,
          premiumFrequency: kycState.premiumFrequency || "B",
        })
      );

      if (error || !res) {
        toast.error(error || "OTP initiation failed.");
        return;
      }

      if (isKycSuccess(res)) {
        await markVerifiedAndRefresh("CKYC verified successfully!");
        return;
      }

      const nextOtpId = extractOtpId(res);
      if (!nextOtpId) {
        const { errMsg } = extractApiErrCodeAndMsg(res);
        toast.error(
          errMsg ||
            "OTP could not be initiated. Try Direct verification or Document Upload."
        );
        return;
      }

      setOtpValue("");
      setOtpError("");
      setResendCooldown(30);
      onChange({ ...kycState, status: "OTP_SENT", otp_id: nextOtpId });
      toast.success("OTP sent to Aadhaar-linked mobile number.");
    } finally {
      setIsInitiating(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!runBaseValidation()) return;
    if (!/^\d{4,6}$/.test(otpValue.trim())) {
      setOtpError("Enter a valid 4 to 6-digit OTP.");
      setErrors((prev) => ({
        ...prev,
        otp: "Enter a valid 4 to 6-digit OTP.",
      }));
      return;
    }
    setErrors({});
    setOtpError("");

    const docTypeCode: "E" | "C" = kycState.kyc_id_type === "PAN" ? "C" : "E";
    const docNumber =
      docTypeCode === "C" ? kycState.kyc_pan_no : kycState.kyc_aadhaar_no;
    const kycMode = docTypeCode === "C" ? "KYC" : "EKYC";

    try {
      setIsVerifyingOtp(true);
      const { data: res, error } = await onSubmitStep6Payload(
        buildBajajStep6OtpVerifyPayload({
          otp: otpValue,
          otp_id: kycState.otp_id,
          docTypeCode,
          docNumber,
          quotation_no: kycState.kyc_quotation_no,
          kycMode,
          premiumFrequency: kycState.premiumFrequency || "B",
        })
      );

      if (error || !res) {
        setOtpError(error || "OTP verification failed. Please try again.");
        return;
      }

      if (isKycSuccess(res)) {
        await markVerifiedAndRefresh("CKYC OTP verified successfully!");
      } else {
        const { errMsg } = extractApiErrCodeAndMsg(res);
        setOtpError(
          errMsg || "OTP verification failed. Please check the OTP and try again."
        );
      }
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleChangeDocOrMobile = () => {
    setOtpValue("");
    setOtpError("");
    setResendCooldown(0);
    onChange({ ...kycState, otp_id: "", status: "NOT_STARTED" });
  };

  const handleDocUploadSubmit = async () => {
    if (!runBaseValidation()) return;
    const errs = validateBajajStep6(kycState, "doc_upload");
    if (Object.keys(errs).length > 0 || !docConfig) {
      setErrors(errs);
      toast.error(
        docConfig?.dualSide && isDualSingleCollage === "no" && (!frontFile || !backFile)
          ? "Please upload both Front and Back images before submitting."
          : "Please select document type and upload the required document."
      );
      return;
    }
    setErrors({});

    try {
      setIsDocUploading(true);
      const { data: res, error } = await onSubmitStep6Payload(
        buildBajajStep6DocUploadPayload({
          docCategory: docConfig.docCategory,
          docTypeCode: docConfig.code,
          documentArray: kycState.kyc_document_base64,
          quotation_no: kycState.kyc_quotation_no,
          first_name: kycState.kyc_first_name,
          middle_name: kycState.kyc_middle_name,
          last_name: kycState.kyc_last_name,
          premiumFrequency: kycState.premiumFrequency || "B",
        })
      );

      if (error || !res) {
        toast.error(error || "CKYC document verification failed.");
        return;
      }

      const { errCode, errMsg } = extractApiErrCodeAndMsg(res);
      if (errCode === "0" || errCode === "001" || isKycSuccess(res)) {
        await markVerifiedAndRefresh("CKYC document uploaded & verified!");
      } else {
        toast.error(errMsg || "CKYC document verification failed.");
      }
    } finally {
      setIsDocUploading(false);
    }
  };

  if (kycVerified) {
    return (
      <Card className="border-[#BFDBFE] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs dark:border-sky-900/50">
        <CardContent className="p-5 sm:p-8 space-y-6">
          <div className="mx-auto max-w-xl flex flex-col items-center text-center space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex flex-col items-center space-y-2.5"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Bajaj General Health
              </span>
              <BajajAnimatedSuccessSeal />
              <h3 className="text-lg sm:text-xl font-extrabold text-[#0277BD] dark:text-sky-300">
                Bajaj CKYC Verification Completed
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Customer KYC is verified with Bajaj General. You can now proceed to Proposal Preview.
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-3.5 py-1 text-xs font-bold text-[#0277BD] dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0277BD]" />
                CKYC Verified Successfully
              </span>
            </motion.div>

            <div className="w-full rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EAF3FA]/65 to-white p-4 text-left text-xs space-y-2 dark:border-sky-900/50 dark:from-sky-950/25 dark:to-[var(--surface)]">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Customer Name</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {[
                    kycState.kyc_first_name,
                    kycState.kyc_middle_name,
                    kycState.kyc_last_name,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Quotation No</span>
                <span className="font-mono font-semibold text-[#0277BD] dark:text-sky-300">
                  {kycState.kyc_quotation_no || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              disabled={anyBusy}
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              type="button"
              disabled={anyBusy}
              onClick={() => void onCompleteAndNext()}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              Next: Preview Proposal
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 dark:from-sky-950/25">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            Step 6 — Bajaj CKYC Verification
          </CardTitle>
          <span className="rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
            Bajaj General
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-[#BFDBFE] bg-[var(--background)] p-0.5 dark:border-sky-900/50">
          <button
            type="button"
            disabled={anyBusy}
            onClick={() => handleToggleHasAadhaar("yes")}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60",
              kycState.kyc_has_aadhaar === "yes"
                ? "bg-[#0277BD] text-white"
                : "text-[var(--text-secondary)]"
            )}
          >
            Aadhaar / PAN Verification
          </button>
          <button
            type="button"
            disabled={anyBusy}
            onClick={() => handleToggleHasAadhaar("no")}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60",
              kycState.kyc_has_aadhaar === "no"
                ? "bg-[#0277BD] text-white"
                : "text-[var(--text-secondary)]"
            )}
          >
            Document Upload
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Common Proposer Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div>
            <FormFieldLabel required>First Name</FormFieldLabel>
            <Input
              value={kycState.kyc_first_name}
              onChange={(e) => {
                onChange({
                  ...kycState,
                  kyc_first_name: e.target.value.toUpperCase(),
                });
                setErrors((p) => ({ ...p, kyc_first_name: "" }));
              }}
              error={errors.kyc_first_name}
            />
            <FormFieldError message={errors.kyc_first_name} />
          </div>
          <div>
            <FormFieldLabel required={false}>Middle Name</FormFieldLabel>
            <Input
              value={kycState.kyc_middle_name}
              onChange={(e) =>
                onChange({
                  ...kycState,
                  kyc_middle_name: e.target.value.toUpperCase(),
                })
              }
            />
          </div>
          <div>
            <FormFieldLabel required>Last Name</FormFieldLabel>
            <Input
              value={kycState.kyc_last_name}
              onChange={(e) => {
                onChange({
                  ...kycState,
                  kyc_last_name: e.target.value.toUpperCase(),
                });
                setErrors((p) => ({ ...p, kyc_last_name: "" }));
              }}
              error={errors.kyc_last_name}
            />
            <FormFieldError message={errors.kyc_last_name} />
          </div>
          <div>
            <FormFieldLabel required>Mobile Number</FormFieldLabel>
            <MobileNumberInput
              maxLength={10}
              value={kycState.kyc_mobile_no}
              onChange={(e) => {
                onChange({
                  ...kycState,
                  kyc_mobile_no: e.target.value.replace(/\D/g, "").slice(0, 10),
                });
                setErrors((p) => ({ ...p, kyc_mobile_no: "" }));
              }}
              placeholder="10-digit mobile number"
              error={errors.kyc_mobile_no}
            />
            <FormFieldError message={errors.kyc_mobile_no} />
          </div>
          <div>
            <FormFieldLabel required>Premium Amount (₹)</FormFieldLabel>
            <Input
              inputMode="decimal"
              value={kycState.kyc_premium_amount}
              onChange={(e) => {
                onChange({
                  ...kycState,
                  kyc_premium_amount: e.target.value.replace(/[^\d.]/g, ""),
                });
                setErrors((p) => ({ ...p, kyc_premium_amount: "" }));
              }}
              error={errors.kyc_premium_amount}
            />
            <FormFieldError message={errors.kyc_premium_amount} />
          </div>
        </div>

        {kycState.kyc_has_aadhaar === "yes" ? (
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EAF3FA]/45 p-4 space-y-4 dark:border-sky-900/50 dark:bg-sky-950/20">
            {/* Verification Method Toggle (OTP vs Direct) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
                Verification Method
              </span>
              <div className="inline-flex rounded-lg border border-[#BFDBFE] bg-[var(--surface)] p-0.5 dark:border-sky-800/60">
                <button
                  type="button"
                  disabled={anyBusy}
                  onClick={() => setVerificationMethod("otp")}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-semibold cursor-pointer transition-colors",
                    verificationMethod === "otp"
                      ? "bg-[#0277BD] text-white"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  OTP Verification
                </button>
                <button
                  type="button"
                  disabled={anyBusy}
                  onClick={() => {
                    setVerificationMethod("direct");
                    handleChangeDocOrMobile();
                  }}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-semibold cursor-pointer transition-colors",
                    verificationMethod === "direct"
                      ? "bg-[#0277BD] text-white"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  Direct Lookup (No OTP)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <FormFieldLabel required>ID Type</FormFieldLabel>
                <AppSelect
                  options={[
                    { label: "Aadhaar Card (E)", value: "AADHAAR" },
                    { label: "PAN Card (C)", value: "PAN" },
                  ]}
                  value={kycState.kyc_id_type}
                  onChange={(val) => {
                    const nextType = val === "PAN" ? "PAN" : "AADHAAR";
                    setOtpValue("");
                    setOtpError("");
                    setResendCooldown(0);
                    onChange({
                      ...kycState,
                      kyc_id_type: nextType,
                      kyc_doc_type: nextType,
                      otp_id: "",
                    });
                  }}
                  searchable={false}
                />
              </div>

              {kycState.kyc_id_type === "PAN" ? (
                <div className="sm:col-span-2">
                  <FormFieldLabel required>PAN Number</FormFieldLabel>
                  <Input
                    maxLength={10}
                    disabled={Boolean(kycState.otp_id)}
                    value={kycState.kyc_pan_no}
                    onChange={(e) => {
                      onChange({
                        ...kycState,
                        kyc_pan_no: formatPanInput(e.target.value),
                      });
                      setErrors((p) => ({ ...p, kyc_pan_no: "" }));
                    }}
                    placeholder="ABCDE1234F"
                    error={errors.kyc_pan_no}
                  />
                  <FormFieldError message={errors.kyc_pan_no} />
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <FormFieldLabel required>Aadhaar Number</FormFieldLabel>
                  <Input
                    inputMode="numeric"
                    maxLength={12}
                    disabled={Boolean(kycState.otp_id)}
                    value={kycState.kyc_aadhaar_no}
                    onChange={(e) => {
                      onChange({
                        ...kycState,
                        kyc_aadhaar_no: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 12),
                      });
                      setErrors((p) => ({ ...p, kyc_aadhaar_no: "" }));
                    }}
                    placeholder="12-digit Aadhaar Number"
                    error={errors.kyc_aadhaar_no}
                  />
                  <FormFieldError message={errors.kyc_aadhaar_no} />
                </div>
              )}
            </div>

            {verificationMethod === "otp" && kycState.otp_id ? (
              <div className="space-y-3 rounded-lg border border-[#BFDBFE] bg-[var(--surface)] p-3.5 dark:border-sky-800/50">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <FormFieldLabel required>Enter OTP</FormFieldLabel>
                    <Input
                      inputMode="numeric"
                      maxLength={6}
                      value={otpValue}
                      onChange={(e) => {
                        setOtpValue(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        );
                        setOtpError("");
                      }}
                      placeholder="4-6 digit OTP"
                      error={otpError || errors.otp}
                      leftIcon={<KeyRound className="h-4 w-4 text-[#0277BD]" />}
                    />
                    <FormFieldError message={otpError || errors.otp} />
                  </div>
                  <Button
                    type="button"
                    disabled={anyBusy}
                    onClick={() => void handleVerifyOtp()}
                    className="bg-[#16845B] text-white hover:bg-[#126b49]"
                  >
                    {isVerifyingOtp ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    )}
                    {isVerifyingOtp ? "Verifying OTP..." : "Verify OTP"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={resendCooldown > 0 || isInitiating || anyBusy}
                    onClick={() => void handleInitiateOtp()}
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : "Resend OTP"}
                  </Button>
                </div>

                <div>
                  <button
                    type="button"
                    disabled={anyBusy}
                    onClick={handleChangeDocOrMobile}
                    className="text-xs font-semibold text-[#0277BD] hover:underline cursor-pointer dark:text-sky-300"
                  >
                    Change Number / Document
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {verificationMethod === "otp" ? (
                  <Button
                    type="button"
                    disabled={anyBusy || resendCooldown > 0}
                    onClick={() => void handleInitiateOtp()}
                    className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
                  >
                    {isInitiating ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <KeyRound className="mr-1.5 h-4 w-4" />
                    )}
                    {isInitiating ? "Sending OTP..." : "Send Aadhaar / PAN OTP"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={anyBusy}
                    onClick={() => void handleDirectVerify()}
                    className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
                  >
                    {isInitiating ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="mr-1.5 h-4 w-4" />
                    )}
                    {isInitiating
                      ? "Verifying..."
                      : "Verify Direct PAN / Aadhaar CKYC"}
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EAF3FA]/45 p-4 space-y-4 dark:border-sky-900/50 dark:bg-sky-950/20">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start">
              <div>
                <FormFieldLabel required>Document Type</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_KYC_DOC_OPTIONS.map((d) => ({
                    label: d.label,
                    value: d.value,
                  }))}
                  value={kycState.kyc_doc_type}
                  onChange={(val) => handleDocTypeChange(val as any)}
                  placeholder="Select Document"
                  searchable={false}
                  error={Boolean(errors.kyc_doc_type)}
                />
                <FormFieldError message={errors.kyc_doc_type} />
              </div>

              {isDualDoc && (
                <div>
                  <FormFieldLabel required={false}>
                    Combined Front+Back File?
                  </FormFieldLabel>
                  <div className="inline-flex h-11 w-full items-center rounded-lg border border-[var(--input-border)] bg-[var(--surface)] p-1">
                    {(
                      [
                        { label: "Separate (Front/Back)", value: "no" },
                        { label: "Single File", value: "yes" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={anyBusy}
                        onClick={() => {
                          if (isDualSingleCollage === opt.value) return;
                          setIsDualSingleCollage(opt.value);
                          revokeAllPreviews();
                          setPreviewUrls({});
                          setSingleFile(null);
                          setFrontFile(null);
                          setBackFile(null);
                          setDocFilename("");
                          onChange({ ...kycState, kyc_document_base64: "" });
                        }}
                        className={cn(
                          "flex-1 h-full rounded-md text-[11px] font-semibold cursor-pointer transition-colors",
                          isDualSingleCollage === opt.value
                            ? "bg-[#0277BD] text-white"
                            : "text-[var(--text-secondary)]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isDualDoc || isDualSingleCollage === "yes" ? (
                <div className="sm:col-span-2">
                  <BajajFileUploadField
                    label={
                      isDualDoc
                        ? "Combined Document (Image/PDF)"
                        : "Document File"
                    }
                    required
                    placeholder="Choose file (JPG/PNG/WEBP/PDF, max 5MB)..."
                    fileUrl={previewUrls.single || ""}
                    fileUuid={singleFile ? "selected-single" : ""}
                    isBusy={isEncoding}
                    defaultFileName={singleFile?.name || "Uploaded document"}
                    isPdf={singleFile?.type === "application/pdf"}
                    error={errors.kyc_document_base64}
                    onSelectFile={(f) => void handleSingleFileSelect(f)}
                    onRemoveFile={() => void handleSingleFileSelect(null)}
                    onPreview={(url, title) => setPreviewDoc({ url, title })}
                  />
                </div>
              ) : (
                <>
                  <BajajFileUploadField
                    label="Front Side (Image)"
                    required
                    placeholder="Select front image..."
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    fileUrl={previewUrls.front || ""}
                    fileUuid={frontFile ? "selected-front" : ""}
                    isBusy={isEncoding}
                    defaultFileName={frontFile?.name || "Front image"}
                    onSelectFile={(f) => void handleDualSideFiles(f, backFile)}
                    onRemoveFile={() =>
                      void handleDualSideFiles(null, backFile)
                    }
                    onPreview={(url, title) => setPreviewDoc({ url, title })}
                  />

                  <BajajFileUploadField
                    label="Back Side (Auto-Collaged)"
                    required
                    placeholder="Select back image..."
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    fileUrl={previewUrls.back || ""}
                    fileUuid={backFile ? "selected-back" : ""}
                    isBusy={isEncoding}
                    defaultFileName={backFile?.name || "Back image"}
                    onSelectFile={(f) =>
                      void handleDualSideFiles(frontFile, f)
                    }
                    onRemoveFile={() =>
                      void handleDualSideFiles(frontFile, null)
                    }
                    onPreview={(url, title) => setPreviewDoc({ url, title })}
                  />
                </>
              )}
            </div>

            {docFilename && (
              <p className="text-[11px] font-medium text-[#16845B] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Ready to upload: {docFilename}</span>
              </p>
            )}

            {isDualDoc &&
              isDualSingleCollage === "no" &&
              (frontFile || backFile) &&
              errors.kyc_document_base64 && (
                <FormFieldError message={errors.kyc_document_base64} />
              )}

            <Button
              type="button"
              disabled={anyBusy}
              onClick={() => void handleDocUploadSubmit()}
              className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              {isDocUploading ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-1.5 h-4 w-4" />
              )}
              {isDocUploading
                ? "Uploading & Verifying..."
                : "Submit CKYC Document"}
            </Button>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
          <Button
            type="button"
            variant="outline"
            disabled={anyBusy}
            onClick={onBack}
            className="w-full sm:w-auto gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>
      </CardContent>

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </Card>
  );
}
