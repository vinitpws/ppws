import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Clock,
  LayoutDashboard,
  ReceiptText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface ModuleComingSoonInfo {
  title: string;
  section: string;
  description: string;
  plannedFeatures: string[];
}

const ROUTE_METADATA: Record<string, ModuleComingSoonInfo> = {
  "admin/new-policy/create": {
    title: "Create Manual Policy",
    section: "Policy",
    description:
      "Enter offline or manual policy issuances with full premium, advisor, and document details.",
    plannedFeatures: [
      "Unified offline policy entry across insurers",
      "Commission & risk manager attribution",
      "Direct PDF certificate & KYC attachment",
      "Instant sync with active policy register",
    ],
  },
  customer: {
    title: "All Customers",
    section: "Customer Mgmt.",
    description:
      "Complete policyholder directory, KYC verification history, and policy holdings.",
    plannedFeatures: [
      "Unified customer profile & family tree view",
      "Aadhaar / PAN & CKYC status tracking",
      "Linked policy & claim timeline",
      "Excel & dossier export support",
    ],
  },
  "customer/add": {
    title: "Add Customer",
    section: "Customer Mgmt.",
    description:
      "Register a new policyholder with KYC, nominee, and contact information.",
    plannedFeatures: [
      "Instant PAN / Aadhaar format validation",
      "Address & pincode auto-lookup",
      "Default nominee configuration",
      "Direct quote initiation from profile",
    ],
  },
  "customer/groups": {
    title: "Customer Groups",
    section: "Customer Mgmt.",
    description:
      "Corporate accounts, family clusters, and group insurance cohorts.",
    plannedFeatures: [
      "Corporate & family cluster grouping",
      "Consolidated renewal dashboard",
      "Group-level contact & billing head",
      "Bulk member roster management",
    ],
  },
  premium: {
    title: "All Premiums",
    section: "Premium Mgmt.",
    description:
      "Track scheduled, collected, and overdue premium installments across all policies.",
    plannedFeatures: [
      "Installment calendar & collection log",
      "Payment mode & UTR reconciliation",
      "Insurer remittance tracking",
      "Downloadable premium receipts",
    ],
  },
  "premium/pending": {
    title: "Pending Premiums",
    section: "Premium Mgmt.",
    description:
      "Upcoming and overdue premium installments requiring advisor follow-up.",
    plannedFeatures: [
      "Grace-period & due-date priority alerts",
      "One-click reminder triggers",
      "Advisor-wise follow-up assignment",
      "Ageing bucket analytics",
    ],
  },
  "premium/paid": {
    title: "Paid Premiums",
    section: "Premium Mgmt.",
    description:
      "Verified premium receipts, payment modes, and insurer remittance logs.",
    plannedFeatures: [
      "Verified payment receipt archive",
      "UTR & transaction reference search",
      "Monthly insurer remittance summary",
      "Audit-ready CSV & PDF exports",
    ],
  },
  claim: {
    title: "All Claims",
    section: "Claim",
    description:
      "End-to-end insurance claim tracking, surveyor updates, and settlement history.",
    plannedFeatures: [
      "Cashless & reimbursement claim intake",
      "Hospital & surveyor milestone tracking",
      "Checklist of medical & discharge bills",
      "Settlement & deduction breakdown",
    ],
  },
  "claim/pending": {
    title: "Pending Claims",
    section: "Claim",
    description:
      "Claims currently under document verification, medical review, or insurer assessment.",
    plannedFeatures: [
      "Query & missing document tracking",
      "Turnaround SLA monitoring",
      "Priority escalation tagging",
      "Insurer TPA status notes",
    ],
  },
  "claim/approved": {
    title: "Approved Claims",
    section: "Claim",
    description:
      "Approved and settled claims with payout references and discharge vouchers.",
    plannedFeatures: [
      "Final approved vs claimed summary",
      "NEFT / UTR settlement logs",
      "Discharge voucher PDF archive",
      "Claim settlement ratio metrics",
    ],
  },
  groups: {
    title: "All Groups",
    section: "Groups",
    description: "Manage family, corporate, and affinity policy groups.",
    plannedFeatures: [
      "Primary head & family group registry",
      "Multi-policy linkage per group",
      "Covered lives & sum insured totals",
      "Quick group member search",
    ],
  },
  "groups/create": {
    title: "Create Group",
    section: "Groups",
    description:
      "Set up a new family or corporate policyholder group and assign a primary head.",
    plannedFeatures: [
      "Family or corporate classification",
      "Primary group head assignment",
      "Instant member linking workflow",
      "Shared communication preferences",
    ],
  },
  members: {
    title: "All Members",
    section: "Members",
    description:
      "Insured family dependents, corporate employees, and nominee records.",
    plannedFeatures: [
      "Centralized insured person directory",
      "Relation, DOB & health declaration logs",
      "Active policy & floater mapping",
      "Nominee & KYC verification tracking",
    ],
  },
  "members/add": {
    title: "Add Member",
    section: "Members",
    description:
      "Add a dependent, spouse, child, or corporate member to an existing group.",
    plannedFeatures: [
      "Group head & relationship lookup",
      "KYC document & photo upload",
      "Age & eligibility verification",
      "Seamless policy endorsement readiness",
    ],
  },
};

function resolveModuleInfo(slug: string[]): ModuleComingSoonInfo {
  const fullPath = slug.join("/").toLowerCase();
  if (ROUTE_METADATA[fullPath]) {
    return ROUTE_METADATA[fullPath];
  }

  const prefixMatch = Object.keys(ROUTE_METADATA)
    .sort((a, b) => b.length - a.length)
    .find((key) => fullPath.startsWith(`${key}/`));

  if (prefixMatch) {
    return ROUTE_METADATA[prefixMatch];
  }

  const label = slug
    .map((segment) =>
      segment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    )
    .join(" / ");

  return {
    title: label || "Upcoming Module",
    section: "Prime Wealth Care",
    description:
      "This workspace section is currently under active development and will roll out in an upcoming release.",
    plannedFeatures: [
      "Role-aware workspace integration",
      "Mobile & desktop responsive tables",
      "Real-time search, filters & exports",
      "Audit logging & API synchronization",
    ],
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const info = resolveModuleInfo(slug);
  return {
    title: `${info.title} — Coming Soon`,
    description: info.description,
  };
}

export default async function ComingSoonModulePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const moduleInfo = resolveModuleInfo(slug);

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={moduleInfo.title}
        description={moduleInfo.description}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: moduleInfo.section },
          { label: moduleInfo.title },
        ]}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            Coming Soon
          </span>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 w-full">
        <Card className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          {/* Gradient Banner Header */}
          <div className="border-b border-[var(--border-light)] bg-gradient-to-r from-[var(--section-teal)] via-[var(--section-teal)]/50 to-transparent px-4 py-5 sm:px-6 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--teal-dark)] text-white shadow-sm">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                    {moduleInfo.title}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                    <Clock className="h-3 w-3" />
                    Coming Soon
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  We&apos;re building the {moduleInfo.title} experience under{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {moduleInfo.section}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <CardContent className="p-4 sm:p-6 space-y-5">
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                What&apos;s Planned Here
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {moduleInfo.plannedFeatures.map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--border-light)] bg-[var(--background)]/70 px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[var(--teal)] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-light)] pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <Link href="/dashboard" className="w-full sm:w-auto">
                <Button
                  variant="teal"
                  size="sm"
                  className="w-full sm:w-auto h-10 rounded-xl justify-center gap-1.5 font-semibold"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Back to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/admin/policy" className="w-full sm:w-auto">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full sm:w-auto h-10 rounded-xl justify-center gap-1.5"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Policy Dashboard
                </Button>
              </Link>
              <Link href="/admin/quotations" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto h-10 rounded-xl justify-center gap-1.5"
                >
                  <ReceiptText className="h-4 w-4" />
                  Quotations
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
