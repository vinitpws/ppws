import { toast } from "sonner";
import type {
  BajajPreviewSessionState,
  QuickQuoteAgentDetails,
} from "@/types/quick-quotation";

function inr(n: number | string | undefined): string {
  const num = Number(String(n ?? 0).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num)) return "₹0";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function generateAndDownloadBajajQuotationPdf(
  session: BajajPreviewSessionState,
  agent?: QuickQuoteAgentDetails
): void {
  const win = window.open("", "_blank", "width=1050,height=820");
  if (!win) {
    toast.error("Please allow pop-ups to download Bajaj Quotation PDF.");
    return;
  }

  const pq = session.parsedQuote;
  const memberRows = session.formData.members
    .map(
      (m, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>Member ${idx + 1}</strong></td>
        <td>${m.relation}</td>
        <td>${m.age} yrs (${m.dob})</td>
        <td>${m.gender === "F" ? "Female" : "Male"}</td>
        <td>${inr(
          session.formData.family_type === "FAMILY"
            ? session.formData.sum_insured
            : m.sum_insured
        )}</td>
      </tr>`
    )
    .join("");

  const riderListHtml =
    session.selectedRiderLabels.length > 0
      ? session.selectedRiderLabels.join(", ")
      : "Standard Base Plan Coverage";

  const agentPhone = agent?.phone || agent?.mobile || "";
  const agentBlock =
    agent && (agent.name || agentPhone || agent.email)
      ? `<div class="agent-box">
           <strong>Advisor / RM Contact:</strong>
           ${[agent.name, agentPhone, agent.email].filter(Boolean).join(" • ")}
         </div>`
      : "";

  win.document.write(`<!DOCTYPE html>
  <html>
    <head>
      <title>Bajaj Quick Quotation - ${pq.quotationNumber}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #173F5F; padding: 28px; }
        .banner { background: #205F99; color: #fff; padding: 20px 24px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; }
        .banner h1 { margin: 0 0 4px; font-size: 20px; }
        .banner p { margin: 0; font-size: 12px; opacity: 0.9; }
        .price { text-align: right; }
        .price .amt { font-size: 24px; font-weight: bold; }
        .section { margin-top: 20px; border: 1px solid #E2E8F0; border-radius: 10px; overflow: hidden; }
        .section-h { background: #EAF3FA; color: #205F99; font-weight: bold; padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #BFDBFE; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th { background: #F8FAFC; text-align: left; padding: 8px 12px; border-bottom: 1px solid #E2E8F0; }
        td { padding: 8px 12px; border-bottom: 1px solid #F1F5F9; }
        .agent-box { margin-top: 18px; padding: 12px 14px; background: #E8F5F2; border: 1px solid #A7F3D0; border-radius: 8px; font-size: 12px; }
        .foot { margin-top: 24px; font-size: 11px; color: #64748B; text-align: center; }
      </style>
    </head>
    <body>
      <div class="banner">
        <div>
          <h1>BAJAJ ALLIANZ GENERAL INSURANCE</h1>
          <p>${session.productName} • ${session.subProductName} • Quote #: ${pq.quotationNumber || "N/A"}</p>
          <p style="margin-top:4px;">Location: ${[session.formData.pincode, session.formData.city, session.formData.zone].filter(Boolean).join(" • ")}</p>
        </div>
        <div class="price">
          <div style="font-size:11px;opacity:0.85;">Final Payable Premium</div>
          <div class="amt">${inr(pq.finalPremium)}</div>
        </div>
      </div>

      <div class="section">
        <div class="section-h">Premium Breakdown</div>
        <table>
          <tr><td>Base Premium</td><td><strong>${inr(pq.basePremium)}</strong></td><td>Loading Amount</td><td><strong>${inr(pq.loadingAmount)}</strong></td></tr>
          <tr><td>Discount Amount</td><td><strong>- ${inr(pq.discountAmount)}</strong></td><td>Net Premium</td><td><strong>${inr(pq.netPremium)}</strong></td></tr>
          <tr><td>Service Tax / GST</td><td><strong>${inr(pq.taxAmount)}</strong></td><td>Final Premium</td><td><strong style="color:#205F99;">${inr(pq.finalPremium)}</strong></td></tr>
        </table>
      </div>

      <div class="section">
        <div class="section-h">Policy &amp; Rider Details</div>
        <table>
          <tr><td>Business Type</td><td><strong>${session.formData.business_type}</strong></td><td>Family Type</td><td><strong>${session.formData.family_type} (${session.formData.duration} Yr)</strong></td></tr>
          <tr><td>Transaction / Quote ID</td><td><strong>${pq.transactionId || pq.quotationNumber || "—"}</strong></td><td>Selected Riders</td><td><strong>${riderListHtml}</strong></td></tr>
        </table>
      </div>

      <div class="section">
        <div class="section-h">Insured Members (${session.formData.members.length})</div>
        <table>
          <thead>
            <tr><th>#</th><th>Member</th><th>Relation</th><th>Age (DOB)</th><th>Gender</th><th>Sum Insured</th></tr>
          </thead>
          <tbody>${memberRows}</tbody>
        </table>
      </div>

      ${agentBlock}
      <div class="foot">Bajaj Quick Quotation generated via Prime Wealth Care Portal • ${new Date().toLocaleDateString("en-IN")}</div>
    </body>
  </html>`);
  win.document.close();
  win.focus();
  win.print();
}
