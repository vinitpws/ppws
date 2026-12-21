import { DualRingLoader } from "@/components/ui/dual-ring-loader";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--background)]/35 backdrop-blur-sm p-4">
      <DualRingLoader size="lg" text="Loading Prime Wealth Care..." />
    </div>
  );
}
