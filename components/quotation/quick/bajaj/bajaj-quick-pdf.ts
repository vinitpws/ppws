import { toast } from "sonner";
import {
  extractBajajPremiums,
  normalizeBajajZone,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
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
  const premiums = extractBajajPremiums(pq);
  const fd = session.formData;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const primeLogo = `${origin}/icons/prime_logo.png`;
  const bajajLogo = session.companyLogo || fd.company_logo || "";
  const insurerLogoHtml = bajajLogo
    ? `<img src="${bajajLogo}" alt="Bajaj General Insurance" style="height: 64px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block;" />`
    : `<div style="padding: 8px 14px; border: 1.5px solid #205F99; border-radius: 6px; color: #205F99; font-weight: 700; font-size: 9pt; letter-spacing: 0.5px;">BAJAJ GENERAL INSURANCE</div>`;

  const memberRows = fd.members
    .map(
      (m, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${m.name || `Member ${idx + 1}`}</strong></td>
        <td>${m.relation}</td>
        <td>${m.age} yrs (${m.dob})</td>
        <td>${m.gender === "F" ? "Female" : "Male"}</td>
        <td class="text-right font-bold">${inr(
          fd.family_type === "FAMILY" ? fd.sum_insured : m.sum_insured
        )}</td>
      </tr>`
    )
    .join("");

  const riderListHtml =
    session.selectedRiderLabels.length > 0
      ? session.selectedRiderLabels.join(", ")
      : "Standard Base Plan Coverage";

  const agentPhone = agent?.phone || agent?.mobile || "";
  const hasAgent = Boolean(
    agent && (agent.name?.trim() || agentPhone.trim() || agent.email?.trim())
  );

  const policyPeriod =
    fd.policy_start_date && fd.policy_end_date
      ? `${fd.policy_start_date} – ${fd.policy_end_date}`
      : `${fd.duration} Year(s)`;

  const pedDisplay = fd.ped_waiting_period
    ? `${fd.ped_waiting_period} Months`
    : "36 Months (Standard)";
  const copayDisplay = fd.voluntary_co_pay || "0% (No Co-Pay)";
  const deductibleDisplay =
    fd.deductible && Number(fd.deductible) > 0
      ? inr(fd.deductible)
      : "₹0 (Nil)";

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Bajaj Quick Quotation - ${pq.quotationNumber || "Quote"}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');
  :root {
    --bajaj: #205F99;
    --bajaj-dark: #173F5F;
    --bajaj-soft: #EAF3FA;
    --teal: #176B64;
    --border: #CBD5E1;
    --text-main: #1E293B;
    --text-muted: #64748B;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Poppins', Arial, sans-serif; background: #F1F5F9; color: var(--text-main); font-size: 9pt; line-height: 1.4; }
  .container { max-width: 210mm; margin: 0 auto; background: #FFFFFF; padding: 6mm; border: 2px solid var(--bajaj); }
  .header-wrapper { margin-bottom: 16px; background: var(--bajaj-soft); padding: 16px; border-radius: 8px; border: 1px solid #BFDBFE; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .top-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 2px solid var(--bajaj); }
  .logo-left, .logo-right { display: flex; align-items: center; flex-shrink: 0; }
  .logo-left img { height: 78px; max-width: 120px; object-fit: contain; display: block; }
  .company-name { flex: 1; text-align: center; line-height: 1.25; }
  .company-name .line1 { display: block; font-size: 13.5pt; font-weight: 700; color: var(--bajaj-dark); letter-spacing: 1.5px; text-transform: uppercase; }
  .company-name .line3 { display: block; font-size: 7pt; font-weight: 600; color: var(--bajaj); letter-spacing: 3px; text-transform: uppercase; margin-top: 2px; }
  .company-meta { display: flex; justify-content: space-between; align-items: flex-end; font-size: 7pt; color: var(--text-muted); margin-bottom: 12px; }
  .doc-title-bar { background: var(--bajaj); color: #FFFFFF; padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; border-radius: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc-title { font-size: 12pt; font-weight: 700; text-transform: uppercase; }
  .doc-plan-name { font-size: 8.5pt; font-weight: 600; background: rgba(255,255,255,0.18); padding: 2px 10px; border-radius: 12px; }
  .info-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; background: var(--bajaj-soft); padding: 10px; border-radius: 6px; border: 1px solid #BFDBFE; margin-bottom: 16px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-box { text-align: center; }
  .info-box label { display: block; font-size: 6.5pt; color: var(--text-muted); text-transform: uppercase; }
  .info-box span { display: block; font-size: 9pt; font-weight: 700; color: var(--bajaj-dark); }
  .section { margin-bottom: 16px; page-break-inside: avoid; }
  .section-title { font-size: 8.5pt; font-weight: 700; background: var(--bajaj); color: #FFFFFF; padding: 6px 12px; border-radius: 4px; margin-bottom: 8px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; border: 1px solid var(--border); }
  th { text-align: left; padding: 7px 10px; background: #EAF3FA; color: var(--bajaj-dark); font-weight: 700; text-transform: uppercase; font-size: 7pt; border-bottom: 1.5px solid var(--border); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td { padding: 7px 10px; border-bottom: 1px solid #E2E8F0; vertical-align: middle; }
  tr:nth-child(even) td { background: #F8FAFC; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .text-right { text-align: right; }
  .font-bold { font-weight: 700; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .premium-box { border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .p-row { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid #E2E8F0; font-size: 8.5pt; }
  .p-row.total { background: var(--bajaj); color: #FFFFFF; font-weight: 700; font-size: 12.5pt; padding: 9px 12px; border-bottom: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .agent-box { border: 1px solid #99F6E4; background: #F0FDFA; border-radius: 6px; padding: 12px; font-size: 8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .footer { margin-top: 18px; border-top: 1px solid var(--border); padding-top: 10px; text-align: center; font-size: 7pt; color: var(--text-muted); }
  @media print {
    @page { margin: 0; }
    body { background: #FFFFFF; padding: 3mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .container { width: 100%; max-width: 100%; padding: 4mm; border: 2px solid var(--bajaj); }
  }
</style>
</head>
<body>
<div class="container">
  <div class="header-wrapper">
    <div class="top-row">
      <div class="logo-left">
        <img src="${primeLogo}" alt="Prime Wealthcare">
      </div>
      <div class="company-name">
        <span class="line1">Prime Wealthcare Solution</span>
        <span class="line3">IMF Private Limited</span>
      </div>
      <div class="logo-right">
        ${insurerLogoHtml}
      </div>
    </div>

    <div class="company-meta">
      <div>
        <strong>Prime Wealthcare Solution IMF Pvt. Ltd.</strong><br>
        510/511, Shivalik Satyamev, Nr Vakil Saheb Bridge, Bopal • Support: info@primewealthcare.com
      </div>
      <div style="text-align:right;">
        Generated on: ${new Date().toLocaleDateString("en-IN")}<br>
        IRDAI Reg No: IMF08261220240740
      </div>
    </div>

    <div class="doc-title-bar">
      <div class="doc-title">Bajaj Quick Quotation • ${pq.quotationNumber || "LIVE QUOTE"}</div>
      <div class="doc-plan-name">${session.productName} • ${session.subProductName}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box"><label>Business Type</label><span>${fd.business_type}</span></div>
    <div class="info-box"><label>Family Type</label><span>${fd.family_type}</span></div>
    <div class="info-box"><label>Policy Term</label><span>${fd.duration} Year(s)</span></div>
    <div class="info-box"><label>Members</label><span>${fd.members.length} Covered</span></div>
    <div class="info-box"><label>Location / Zone</label><span>${[fd.pincode, normalizeBajajZone(fd.zone)].filter(Boolean).join(" • ")}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Policy Coverage &amp; Benefits Details</div>
    <table>
      <tr>
        <td><strong>Transaction / Quote ID</strong></td><td>${pq.transactionId || pq.quotationNumber || "—"}</td>
        <td><strong>Policy Period</strong></td><td>${policyPeriod}</td>
      </tr>
      <tr>
        <td><strong>PED Waiting Period</strong></td><td>${pedDisplay}</td>
        <td><strong>Voluntary Co-Pay</strong></td><td>${copayDisplay}</td>
      </tr>
      <tr>
        <td><strong>Deductible</strong></td><td>${deductibleDisplay}</td>
        <td><strong>Pre / Post Hospitalization</strong></td><td>60 Days / 90 Days (Plan Terms)</td>
      </tr>
      <tr>
        <td><strong>Selected Riders &amp; Add-Ons</strong></td><td colspan="3"><strong>${riderListHtml}</strong></td>
      </tr>
    </table>
  </div>

  <div class="section">
    <div class="section-title">Insured Members (${fd.members.length})</div>
    <table>
      <thead>
        <tr><th>#</th><th>Member Name</th><th>Relation</th><th>Age (DOB)</th><th>Gender</th><th class="text-right">Sum Insured</th></tr>
      </thead>
      <tbody>${memberRows}</tbody>
    </table>
  </div>

  <div class="section two-col">
    <div class="agent-box">
      <strong style="color:#176B64; font-size:9pt;">${hasAgent ? "For more information please contact" : "Advisor / Support Information"}</strong>
      <div style="margin-top:6px;">
        ${
          hasAgent
            ? `
          ${agent?.name ? `<div><strong>Name:</strong> ${agent.name}</div>` : ""}
          ${agentPhone ? `<div><strong>Mobile:</strong> +91 ${agentPhone}</div>` : ""}
          ${agent?.email ? `<div><strong>Email:</strong> ${agent.email}</div>` : ""}
        `
            : `<div>Prime Wealthcare Solution IMF Pvt. Ltd.<br>Email: info@primewealthcare.com</div>`
        }
      </div>
    </div>

    <div class="premium-box">
      <div class="p-row"><span>Base Premium</span><strong>${inr(premiums.basePremium)}</strong></div>
      <div class="p-row"><span>Loading Amount</span><strong>${premiums.loadingAmount > 0 ? `+ ${inr(premiums.loadingAmount)}` : "₹0"}</strong></div>
      ${premiums.discountAmount > 0 ? `<div class="p-row" style="color:#16845B;"><span>Discount Amount</span><strong>- ${inr(premiums.discountAmount)}</strong></div>` : ""}
      <div class="p-row"><span>Net Premium</span><strong>${inr(premiums.netPremium)}</strong></div>
      <div class="p-row"><span>Service Tax / GST</span><strong>${inr(premiums.taxAmount)}</strong></div>
      <div class="p-row total"><span>Final Payable Premium</span><span>${inr(premiums.finalPremium)}</span></div>
    </div>
  </div>

  <div class="footer">
    This is a system-generated quick quotation for illustration purposes. Exact terms and underwriting remain subject to Bajaj General Insurance policy wordings. • © ${new Date().getFullYear()} Prime Wealthcare Solution IMF Pvt. Ltd.
  </div>
</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();

  const imgs = Array.from(win.document.images);
  const waitForImages = Promise.all(
    imgs.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
    )
  );

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    Promise.race([
      waitForImages,
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]).then(() => {
      setTimeout(() => {
        win.focus();
        win.print();
      }, 300);
    });
  };

  win.onload = triggerPrint;
  if (win.document.readyState === "complete") {
    triggerPrint();
  }
}
