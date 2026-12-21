import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Database,
  ShieldCheck,
  KeyRound,
  Smartphone,
  ArrowUpRight,
  LayoutDashboard,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Admin Overview",
  description:
    "Prime Wealth Care administrative masters, policies, role permissions, and release management.",
};

const ADMIN_MODULES = [
  {
    title: "Master Entry",
    description:
      "Configure branches, insurance companies, agencies, product categories, products, and sub-products.",
    href: "/admin/master/branch",
    icon: Database,
    accent: "blue",
  },
  {
    title: "Policy Operations",
    description:
      "Oversee active policies, upcoming renewals, and manual policy creation workflows.",
    href: "/admin/policy",
    icon: ShieldCheck,
    accent: "teal",
  },
  {
    title: "Role & Permission",
    description:
      "Manage administrative roles and granular route/module permissions across your organization.",
    href: "/admin/role",
    icon: KeyRound,
    accent: "blue",
  },
  {
    title: "APK Management",
    description:
      "Publish and monitor mobile application releases and version rollouts for field advisors.",
    href: "/admin/release-management",
    icon: Smartphone,
    accent: "teal",
  },
];

export default function AdminPage() {
  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Administration Overview"
        description="Central hub for Prime Wealth Care master data, policy administration, and access control."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Administration" },
        ]}
        actions={
          <Link href="/dashboard">
            <Button size="sm" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              Open Dashboard
            </Button>
          </Link>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
        {ADMIN_MODULES.map((mod) => {
          const Icon = mod.icon;
          const isTeal = mod.accent === "teal";
          return (
            <Card
              key={mod.title}
              className="border border-[var(--border)] bg-[var(--surface)] hover:shadow-md transition-all"
            >
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="text-base font-bold text-[var(--text-primary)]">
                    {mod.title}
                  </CardTitle>
                  <CardDescription>{mod.description}</CardDescription>
                </div>
                <div
                  className={
                    isTeal
                      ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--section-teal)] text-[var(--teal-dark)]"
                      : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--section-blue)] text-[var(--primary)]"
                  }
                >
                  <Icon className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <Link href={mod.href}>
                  <Button variant={isTeal ? "teal" : "secondary"} size="sm" className="gap-1.5">
                    Manage {mod.title}
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
