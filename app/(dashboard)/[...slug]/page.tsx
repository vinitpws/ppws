import { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  Activity,
  Database,
  Plus,
  Download,
} from "lucide-react";

interface ModuleInfo {
  title: string;
  section: string;
  description: string;
  kpi1Title: string;
  kpi1Value: string;
  kpi2Title: string;
  kpi2Value: string;
  kpi3Title: string;
  kpi3Value: string;
  endpoint: string;
  actionLabel?: string;
}

const ROUTE_METADATA: Record<string, ModuleInfo> = {
  "admin/master/branch": {
    title: "Branch Master",
    section: "Master Entry",
    description: "Manage regional offices, branch codes, and operational jurisdictions.",
    kpi1Title: "Active Branches",
    kpi1Value: "24 Branches",
    kpi2Title: "Regional Hubs",
    kpi2Value: "6 Zones",
    kpi3Title: "Sync Status",
    kpi3Value: "Active",
    endpoint: "/api/v1/master/branches",
    actionLabel: "Add Branch",
  },
  "admin/master/company": {
    title: "Insurance Companies",
    section: "Master Entry",
    description: "Partner insurance carriers, insurer codes, and underwriting agreements.",
    kpi1Title: "Partner Insurers",
    kpi1Value: "18 Companies",
    kpi2Title: "Active Plans",
    kpi2Value: "142 Products",
    kpi3Title: "API Integration",
    kpi3Value: "Connected",
    endpoint: "/api/v1/master/companies",
    actionLabel: "Add Company",
  },
  "admin/master/agency": {
    title: "Agency Master",
    section: "Master Entry",
    description: "Registered agencies, broker codes, and hierarchy assignments.",
    kpi1Title: "Registered Agencies",
    kpi1Value: "64 Agencies",
    kpi2Title: "Active Advisors",
    kpi2Value: "1,120 Agents",
    kpi3Title: "Compliance",
    kpi3Value: "100% Verified",
    endpoint: "/api/v1/master/agencies",
    actionLabel: "Add Agency",
  },
  "admin/master/productcategory": {
    title: "Product Categories",
    section: "Master Entry",
    description: "Health, Life, Motor, and Wealth protection insurance categories.",
    kpi1Title: "Total Categories",
    kpi1Value: "8 Categories",
    kpi2Title: "Active Offerings",
    kpi2Value: "142 Plans",
    kpi3Title: "Status",
    kpi3Value: "Published",
    endpoint: "/api/v1/master/product-categories",
    actionLabel: "Add Category",
  },
  "admin/master/product": {
    title: "Product Master",
    section: "Master Entry",
    description: "Insurance products, coverage terms, and insurer plan mappings.",
    kpi1Title: "Active Products",
    kpi1Value: "142 Plans",
    kpi2Title: "Top Category",
    kpi2Value: "Health & Term",
    kpi3Title: "Sync Status",
    kpi3Value: "Live",
    endpoint: "/api/v1/master/products",
    actionLabel: "Add Product",
  },
  "admin/master/sub-product": {
    title: "Sub Product Master",
    section: "Master Entry",
    description: "Plan variants, riders, add-ons, and sum-insured tiers.",
    kpi1Title: "Sub Products",
    kpi1Value: "318 Variants",
    kpi2Title: "Rider Options",
    kpi2Value: "48 Add-ons",
    kpi3Title: "Catalog Health",
    kpi3Value: "Up to Date",
    endpoint: "/api/v1/master/sub-products",
    actionLabel: "Add Sub Product",
  },
  "admin/quotations": {
    title: "Quotation Dashboard",
    section: "Quote",
    description: "Track customer quotations, conversion ratios, and pending proposals.",
    kpi1Title: "Quotes Generated",
    kpi1Value: "1,420 MTD",
    kpi2Title: "Conversion Rate",
    kpi2Value: "34.6%",
    kpi3Title: "Open Proposals",
    kpi3Value: "184 Pending",
    endpoint: "/api/v1/quotations",
    actionLabel: "New Quote",
  },
  "admin/quotations/quick-quotations/create": {
    title: "Quick Quotation",
    section: "Quote",
    description: "Generate instant premium illustrations with minimal customer inputs.",
    kpi1Title: "Avg Turnaround",
    kpi1Value: "< 45 Seconds",
    kpi2Title: "Supported Insurers",
    kpi2Value: "18 Partners",
    kpi3Title: "Templates",
    kpi3Value: "12 Presets",
    endpoint: "/api/v1/quotations/quick",
    actionLabel: "Create Quick Quote",
  },
  "admin/quotations/full-quotations/create": {
    title: "Full Quotation",
    section: "Quote",
    description: "Detailed multi-member underwriting quotation with riders and comparisons.",
    kpi1Title: "Comparison Matrix",
    kpi1Value: "Up to 5 Plans",
    kpi2Title: "Rider Support",
    kpi2Value: "Full Coverage",
    kpi3Title: "PDF Export",
    kpi3Value: "Enabled",
    endpoint: "/api/v1/quotations/full",
    actionLabel: "Create Full Quote",
  },
  "admin/policy": {
    title: "Policy Dashboard",
    section: "Policy",
    description: "Central registry of active policies, endorsements, and insurer issuances.",
    kpi1Title: "Active Policies",
    kpi1Value: "12,480 Policies",
    kpi2Title: "Issued This Month",
    kpi2Value: "618 New",
    kpi3Title: "Retention Rate",
    kpi3Value: "94.1%",
    endpoint: "/api/v1/policies",
    actionLabel: "Create Policy",
  },
  "admin/policy/renew": {
    title: "Renew Policy",
    section: "Policy",
    description: "Upcoming policy renewals, grace-period tracking, and renewal reminders.",
    kpi1Title: "Due in 30 Days",
    kpi1Value: "148 Policies",
    kpi2Title: "Renewed (MTD)",
    kpi2Value: "312 Policies",
    kpi3Title: "Renewal Rate",
    kpi3Value: "91.8%",
    endpoint: "/api/v1/policies/renewals",
    actionLabel: "Process Renewal",
  },
  "admin/new-policy/create": {
    title: "Create Manual Policy",
    section: "Policy",
    description: "Enter offline or manual policy issuances with full premium and advisor details.",
    kpi1Title: "Manual Entries",
    kpi1Value: "94 This Month",
    kpi2Title: "Verification",
    kpi2Value: "Dual Approval",
    kpi3Title: "Document Upload",
    kpi3Value: "PDF / Image",
    endpoint: "/api/v1/policies/manual",
    actionLabel: "Save Policy",
  },
  "admin/master/commission": {
    title: "Commission Master",
    section: "Commission",
    description: "Configure commission slabs by insurer, product category, and advisor tier.",
    kpi1Title: "Active Slabs",
    kpi1Value: "86 Rules",
    kpi2Title: "Partner Insurers",
    kpi2Value: "18 Mapped",
    kpi3Title: "Audit Status",
    kpi3Value: "Verified",
    endpoint: "/api/v1/commission/master",
    actionLabel: "Add Commission Rule",
  },
  "commission/recovery": {
    title: "Commission Recovery",
    section: "Commission",
    description: "Track clawbacks, policy cancellations, and commission adjustments.",
    kpi1Title: "Pending Recoveries",
    kpi1Value: "12 Cases",
    kpi2Title: "Recovered (MTD)",
    kpi2Value: "₹ 1,42,000",
    kpi3Title: "Reconciliation",
    kpi3Value: "99.4%",
    endpoint: "/api/v1/commission/recovery",
    actionLabel: "Record Recovery",
  },
  "commission/reports": {
    title: "Commission Reports",
    section: "Commission",
    description: "Detailed brokerage, advisor earnings, TDS deductions, and monthly statements.",
    kpi1Title: "Total Brokerage",
    kpi1Value: "₹ 48,20,000",
    kpi2Title: "Statements Ready",
    kpi2Value: "312 Advisors",
    kpi3Title: "Export Formats",
    kpi3Value: "CSV / PDF",
    endpoint: "/api/v1/commission/reports",
    actionLabel: "Generate Report",
  },
  "commission/payouts": {
    title: "Commission Payouts",
    section: "Commission",
    description: "Approve and disburse advisor commission batches and settlement transfers.",
    kpi1Title: "Ready for Payout",
    kpi1Value: "₹ 18,65,000",
    kpi2Title: "Processed Batches",
    kpi2Value: "28 Batches",
    kpi3Title: "Settlement Cycle",
    kpi3Value: "Monthly",
    endpoint: "/api/v1/commission/payouts",
    actionLabel: "Release Payout",
  },
  "admin/leader": {
    title: "Leaders",
    section: "Leader",
    description: "Team leaders, branch heads, and regional business hierarchies.",
    kpi1Title: "Active Leaders",
    kpi1Value: "42 Leaders",
    kpi2Title: "Team Size Avg",
    kpi2Value: "16 Advisors",
    kpi3Title: "Target Attainment",
    kpi3Value: "108%",
    endpoint: "/api/v1/leaders",
    actionLabel: "Add Leader",
  },
  "admin/risk-manager": {
    title: "Risk Managers",
    section: "Leader",
    description: "Risk evaluation officers, underwriting reviewers, and compliance managers.",
    kpi1Title: "Risk Managers",
    kpi1Value: "18 Officers",
    kpi2Title: "Reviewed Cases",
    kpi2Value: "426 MTD",
    kpi3Title: "SLA Compliance",
    kpi3Value: "98.5%",
    endpoint: "/api/v1/risk-managers",
    actionLabel: "Add Risk Manager",
  },
  "admin/sale_manager": {
    title: "Sales Managers",
    section: "Leader",
    description: "Sales supervisors overseeing quotation pipelines and advisor productivity.",
    kpi1Title: "Sales Managers",
    kpi1Value: "36 Managers",
    kpi2Title: "Monthly Volume",
    kpi2Value: "₹ 2.4 Cr",
    kpi3Title: "Growth (YoY)",
    kpi3Value: "+19.2%",
    endpoint: "/api/v1/sales-managers",
    actionLabel: "Add Sales Manager",
  },
  employee: {
    title: "Employee Management",
    section: "Employee Mgmt.",
    description: "Manage staff profiles, branch assignments, reporting managers, and employment status.",
    kpi1Title: "Total Employees",
    kpi1Value: "148 Staff",
    kpi2Title: "Active Branches",
    kpi2Value: "24 Locations",
    kpi3Title: "Onboarding",
    kpi3Value: "5 Pending",
    endpoint: "/api/v1/employees",
    actionLabel: "Add Employee",
  },
  "admin/role": {
    title: "Role Management",
    section: "Role & Permission",
    description: "Define organizational roles and assign access profiles across Prime Wealth Care.",
    kpi1Title: "Configured Roles",
    kpi1Value: "9 Roles",
    kpi2Title: "Assigned Staff",
    kpi2Value: "148 Users",
    kpi3Title: "Policy Enforcement",
    kpi3Value: "Active",
    endpoint: "/api/v1/roles",
    actionLabel: "Create Role",
  },
  "admin/permission": {
    title: "Permission Management",
    section: "Role & Permission",
    description: "Configure granular read, write, approve, and export permissions by module.",
    kpi1Title: "Permission Scopes",
    kpi1Value: "64 Scopes",
    kpi2Title: "Modules Covered",
    kpi2Value: "14 Modules",
    kpi3Title: "Audit Compliance",
    kpi3Value: "100%",
    endpoint: "/api/v1/permissions",
    actionLabel: "Create Permission",
  },
  "admin/release-management": {
    title: "APK Management",
    section: "APK Management",
    description: "Manage Android APK builds, version rollouts, and mandatory update flags.",
    kpi1Title: "Latest Build",
    kpi1Value: "v3.4.2 (Prod)",
    kpi2Title: "Active Installs",
    kpi2Value: "1,084 Devices",
    kpi3Title: "Release Channel",
    kpi3Value: "Production",
    endpoint: "/api/v1/release-management",
    actionLabel: "Upload New APK",
  },
  customer: {
    title: "All Customers",
    section: "Customer Mgmt.",
    description: "Complete policyholder directory, KYC verification status, and policy holdings.",
    kpi1Title: "Total Customers",
    kpi1Value: "18,450 Clients",
    kpi2Title: "KYC Verified",
    kpi2Value: "97.8%",
    kpi3Title: "New This Month",
    kpi3Value: "+412 Clients",
    endpoint: "/api/v1/customers",
    actionLabel: "Add Customer",
  },
  "customer/add": {
    title: "Add Customer",
    section: "Customer Mgmt.",
    description: "Register a new policyholder with KYC, nominee, and contact information.",
    kpi1Title: "KYC Channels",
    kpi1Value: "PAN / Aadhaar",
    kpi2Title: "Avg Onboarding",
    kpi2Value: "2 Minutes",
    kpi3Title: "Validation",
    kpi3Value: "Automated",
    endpoint: "/api/v1/customers",
    actionLabel: "Save Customer",
  },
  "customer/groups": {
    title: "Customer Groups",
    section: "Customer Mgmt.",
    description: "Corporate accounts, family clusters, and group insurance cohorts.",
    kpi1Title: "Customer Groups",
    kpi1Value: "128 Groups",
    kpi2Title: "Covered Lives",
    kpi2Value: "6,420 Members",
    kpi3Title: "Renewal Health",
    kpi3Value: "95.4%",
    endpoint: "/api/v1/customer-groups",
    actionLabel: "New Customer Group",
  },
  premium: {
    title: "All Premiums",
    section: "Premium Mgmt.",
    description: "Track scheduled, collected, and overdue premium installments across all policies.",
    kpi1Title: "Total Volume",
    kpi1Value: "₹ 4.82 Cr",
    kpi2Title: "Receipts Issued",
    kpi2Value: "3,840 MTD",
    kpi3Title: "Collection Rate",
    kpi3Value: "94.6%",
    endpoint: "/api/v1/premiums",
    actionLabel: "Record Premium",
  },
  "premium/pending": {
    title: "Pending Premiums",
    section: "Premium Mgmt.",
    description: "Upcoming and overdue premium installments requiring advisor follow-up.",
    kpi1Title: "Pending Count",
    kpi1Value: "218 Dues",
    kpi2Title: "Pending Value",
    kpi2Value: "₹ 38,40,000",
    kpi3Title: "Grace Period",
    kpi3Value: "44 Urgent",
    endpoint: "/api/v1/premiums/pending",
    actionLabel: "Send Reminder",
  },
  "premium/paid": {
    title: "Paid Premiums",
    section: "Premium Mgmt.",
    description: "Verified premium receipts, payment modes, and insurer remittance logs.",
    kpi1Title: "Paid (MTD)",
    kpi1Value: "3,622 Receipts",
    kpi2Title: "Collected Value",
    kpi2Value: "₹ 4.43 Cr",
    kpi3Title: "Reconciled",
    kpi3Value: "100%",
    endpoint: "/api/v1/premiums/paid",
    actionLabel: "Download Receipts",
  },
  claim: {
    title: "All Claims",
    section: "Claim",
    description: "End-to-end insurance claim tracking, surveyor updates, and settlement history.",
    kpi1Title: "Total Claims",
    kpi1Value: "412 Claims",
    kpi2Title: "Settlement Ratio",
    kpi2Value: "96.2%",
    kpi3Title: "Avg Resolution",
    kpi3Value: "6.4 Days",
    endpoint: "/api/v1/claims",
    actionLabel: "Register Claim",
  },
  "claim/pending": {
    title: "Pending Claims",
    section: "Claim",
    description: "Claims currently under document verification, medical review, or insurer assessment.",
    kpi1Title: "Open Claims",
    kpi1Value: "34 Cases",
    kpi2Title: "Docs Pending",
    kpi2Value: "11 Cases",
    kpi3Title: "Escalated",
    kpi3Value: "2 Priority",
    endpoint: "/api/v1/claims/pending",
    actionLabel: "Update Status",
  },
  "claim/approved": {
    title: "Approved Claims",
    section: "Claim",
    description: "Approved and settled claims with payout references and discharge vouchers.",
    kpi1Title: "Approved (MTD)",
    kpi1Value: "88 Claims",
    kpi2Title: "Settled Amount",
    kpi2Value: "₹ 1.12 Cr",
    kpi3Title: "CSAT Score",
    kpi3Value: "4.9 / 5.0",
    endpoint: "/api/v1/claims/approved",
    actionLabel: "Export Settlements",
  },
  groups: {
    title: "All Groups",
    section: "Groups",
    description: "Manage family, corporate, and affinity policy groups.",
    kpi1Title: "Active Groups",
    kpi1Value: "214 Groups",
    kpi2Title: "Total Members",
    kpi2Value: "8,940 Lives",
    kpi3Title: "Active Policies",
    kpi3Value: "412 Policies",
    endpoint: "/api/v1/groups",
    actionLabel: "Create Group",
  },
  "groups/create": {
    title: "Create Group",
    section: "Groups",
    description: "Set up a new family or corporate policyholder group and assign a primary head.",
    kpi1Title: "Group Types",
    kpi1Value: "Family / Corp",
    kpi2Title: "Max Members",
    kpi2Value: "Unlimited",
    kpi3Title: "Status",
    kpi3Value: "Ready",
    endpoint: "/api/v1/groups",
    actionLabel: "Save Group",
  },
  members: {
    title: "All Members",
    section: "Members",
    description: "Insured family dependents, corporate employees, and nominee records.",
    kpi1Title: "Insured Members",
    kpi1Value: "26,180 Lives",
    kpi2Title: "Primary Holders",
    kpi2Value: "12,480",
    kpi3Title: "Dependents",
    kpi3Value: "13,700",
    endpoint: "/api/v1/members",
    actionLabel: "Add Member",
  },
  "members/add": {
    title: "Add Member",
    section: "Members",
    description: "Add a dependent, spouse, child, or corporate member to an existing group.",
    kpi1Title: "Verification",
    kpi1Value: "DOB & ID Check",
    kpi2Title: "Group Mapping",
    kpi2Value: "Instant",
    kpi3Title: "Status",
    kpi3Value: "Ready",
    endpoint: "/api/v1/members",
    actionLabel: "Save Member",
  },
};

function resolveModuleInfo(slug: string[]): ModuleInfo {
  const fullPath = slug.join("/").toLowerCase();
  if (ROUTE_METADATA[fullPath]) {
    return ROUTE_METADATA[fullPath];
  }

  // Prefix fallback for nested child routes like /employee/123, /admin/role/create, /admin/permission/4/edit
  const prefixMatch = Object.keys(ROUTE_METADATA)
    .sort((a, b) => b.length - a.length)
    .find((key) => fullPath.startsWith(`${key}/`));

  if (prefixMatch) {
    const base = ROUTE_METADATA[prefixMatch];
    const subAction = slug.slice(prefixMatch.split("/").length).join(" / ");
    return {
      ...base,
      title: `${base.title} — ${subAction.toUpperCase()}`,
    };
  }

  const label = slug
    .map((segment) =>
      segment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    )
    .join(" / ");

  return {
    title: label || "Prime Wealth Care Module",
    section: "Operations",
    description:
      "Prime Wealth Care insurance and financial services management module.",
    kpi1Title: "Module Status",
    kpi1Value: "Active",
    kpi2Title: "Records Synced",
    kpi2Value: "1,240 Entries",
    kpi3Title: "Service Health",
    kpi3Value: "99.9%",
    endpoint: `/api/v1/${fullPath}`,
    actionLabel: "New Entry",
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
    title: info.title,
    description: info.description,
  };
}

export default async function PrimeWealthModulePage({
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
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" />
              {moduleInfo.actionLabel || "New Entry"}
            </Button>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="group border border-[var(--border)] bg-[var(--surface)] hover:shadow-md transition-all rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {moduleInfo.kpi1Title}
              </CardTitle>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {moduleInfo.kpi1Value}
              </div>
              <p className="text-xs text-[var(--success)] mt-2 flex items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-[var(--success)] inline-block" />
                Live synchronized
              </p>
            </CardContent>
          </Card>

          <Card className="group border border-[var(--border)] bg-[var(--surface)] hover:shadow-md transition-all rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {moduleInfo.kpi2Title}
              </CardTitle>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--section-blue)] text-[var(--primary)]">
                <Activity className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {moduleInfo.kpi2Value}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2">
                Updated in real-time
              </p>
            </CardContent>
          </Card>

          <Card className="group border border-[var(--border)] bg-[var(--surface)] hover:shadow-md transition-all rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {moduleInfo.kpi3Title}
              </CardTitle>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
                <Database className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {moduleInfo.kpi3Value}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2">
                Prime Wealth Care API Ready
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Module Data Workspace */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <CardHeader className="border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold text-[var(--text-primary)]">
                {moduleInfo.title} Records
              </CardTitle>
              <CardDescription>
                Endpoint:{" "}
                <code className="font-mono text-xs text-[var(--primary)]">
                  {moduleInfo.endpoint}
                </code>
              </CardDescription>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--section-teal)] px-3 py-1 text-xs font-semibold text-[var(--teal-dark)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
              Module Active
            </span>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Reference ID</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono text-xs font-semibold text-[var(--primary)]">
                    PWC-1001
                  </TableCell>
                  <TableCell className="font-medium text-[var(--text-primary)]">
                    {moduleInfo.title}
                  </TableCell>
                  <TableCell>{moduleInfo.section}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--section-teal)] px-2.5 py-0.5 text-xs font-semibold text-[var(--success)]">
                      Active
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
