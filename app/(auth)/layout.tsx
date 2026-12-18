import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full overflow-x-hidden bg-[#173F5F]">
      {children}
    </div>
  );
}
