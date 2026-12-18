import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Prime Wealth Care Portal";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#173F5F",
          padding: "60px 80px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Bar */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              backgroundColor: "#238F83",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "20px",
            }}
          >
            <div
              style={{
                width: "20px",
                height: "20px",
                borderWidth: "4px",
                borderStyle: "solid",
                borderColor: "#FFFFFF",
                borderRadius: "4px",
              }}
            />
          </div>
          <span
            style={{
              fontSize: "36px",
              fontWeight: "bold",
              color: "#FFFFFF",
              letterSpacing: "-0.5px",
            }}
          >
            PRIME WEALTH CARE
          </span>
          <span
            style={{
              fontSize: "18px",
              color: "#DDF2EC",
              marginLeft: "16px",
              padding: "4px 14px",
              backgroundColor: "#176B64",
              borderRadius: "20px",
              fontWeight: "600",
            }}
          >
            ADMIN PORTAL
          </span>
        </div>

        {/* Central Content */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <h1
            style={{
              fontSize: "60px",
              fontWeight: "800",
              color: "#FFFFFF",
              lineHeight: 1.15,
              marginBottom: "20px",
              maxWidth: "940px",
            }}
          >
            Insurance &amp; Financial Services Platform
          </h1>
          <p
            style={{
              fontSize: "24px",
              color: "#DCECF8",
              maxWidth: "820px",
              margin: 0,
            }}
          >
            Unified operations for Quotations, Policies, Claims, Premiums &amp; Advisor Commissions
          </p>
        </div>

        {/* Bottom Feature Badges */}
        <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
          {["Policy Management", "Quick & Full Quotes", "Commission Payouts", "Claims Tracking"].map(
            (tag) => (
              <div
                key={tag}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#205F99",
                  borderRadius: "8px",
                  border: "1px solid #238F83",
                  color: "#FFFFFF",
                  fontSize: "16px",
                  fontWeight: "600",
                }}
              >
                {tag}
              </div>
            )
          )}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
