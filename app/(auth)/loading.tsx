import { DualRingLoader } from "@/components/ui/dual-ring-loader";

export default function AuthLoading() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[var(--background)]">
      <DualRingLoader size="lg" text="Loading..." />
    </div>
  );
}
