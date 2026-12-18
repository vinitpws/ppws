import { DualRingLoader } from "@/components/ui/dual-ring-loader";

export default function DashboardShellLoading() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center">
      <DualRingLoader size="lg" text="Loading..." />
    </div>
  );
}
