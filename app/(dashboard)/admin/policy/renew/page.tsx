import { Metadata } from "next";
import { RenewCompanySelection } from "@/components/policy/renew/renew-company-selection";

export const metadata: Metadata = {
  title: "Renew Policy",
  description:
    "Select an insurance company to start a digital or manual policy renewal.",
};

export default function PolicyRenewLandingPage() {
  return <RenewCompanySelection />;
}
