import { toast } from "sonner";
import { extractBajajFullPremiums } from "@/components/quotation/full/bajaj/bajaj-full.validation";
import { detectIsPlan9 } from "@/components/quotation/full/bajaj/bajaj-full.initial";
import { formatExternalMedicalAidDisplay } from "@/utils/external-medical-aid";
import { formatZoneDisplay } from "@/utils/zone.utils";
import type { BajajFullPreviewSessionState } from "@/types/full-quotation";
import type { QuickQuoteAgentDetails } from "@/types/quick-quotation";

function inr(n: number | string | undefined): string {
  const num = Number(String(n ?? 0).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num)) return "₹0";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function generateAndDownloadBajajFullQuotationPdf(
  session: BajajFullPreviewSessionState,
  agent?: QuickQuoteAgentDetails
): void {
  const win = window.open("", "_blank", "width=1050,height=840");
  if (!win) {
    toast.error("Please allow pop-ups to download Bajaj Full Quotation PDF.");
    return;
  }

  const pq = session.parsedQuote;
  const premiums = extractBajajFullPremiums(pq);
  const fd = session.formData;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const primeLogo = `${origin}/icons/prime_logo.png`;
  const bajajLogo = session.companyLogo || fd.company_logo || "";
  const insurerLogoHtml = bajajLogo
    ? `<img src="${bajajLogo}" alt="Bajaj General Insurance" style="height: 64px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block;" />`
    : `<div style="padding: 8px 14px; border: 1.5px solid #0b7ac0; border-radius: 6px; color: #0b7ac0; font-weight: 700; font-size: 9pt; letter-spacing: 0.5px;">BAJAJ GENERAL INSURANCE</div>`;

  const occupationMap = new Map(
    (session.occupationsList || []).map((o) => [o.value, o.label])
  );

  const isPlan9 = detectIsPlan9(session.subProductName || fd.sub_plan);
  const memberRows = fd.members
    .map((m, idx) => {
      const fullName =
        [m.first_name, m.middle_name, m.last_name]
          .map((s) => s.trim())
          .filter(Boolean)
          .join(" ") || `Member ${idx + 1}`;
      const isProposerOnly = m.relation.toUpperCase() === "PROPOSER";
      const occLabel =
        occupationMap.get(m.occupation_code) || m.occupation_code || "—";
      const parsedMem = pq.members[idx];
      const memberSi =
        fd.family_type === "FAMILY" ? fd.sum_insured : m.sum_insured;
      const memberRidersText =
        parsedMem?.activeRiders && parsedMem.activeRiders.length > 0
          ? parsedMem.activeRiders
              .filter((r) => isPlan9 || r.key !== "externalMedicalAid")
              .map((r) => {
                if (r.key === "externalMedicalAid") {
                  return `${r.label} (${formatExternalMedicalAidDisplay(memberSi, r.valueText)})`;
                }
                return r.valueText ? `${r.label} (${r.valueText})` : r.label;
              })
              .join(", ")
          : session.selectedRiderLabels.join(", ") || "Base Coverage";

      return `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong>${fullName}</strong>
          ${m.is_head ? '<div style="font-size:6.5pt;color:#0b7ac0;font-weight:700;">HEAD OF FAMILY</div>' : ""}
          ${isProposerOnly ? '<div style="font-size:6.5pt;color:#b45309;font-weight:700;">PROPOSER ONLY (NOT INSURED)</div>' : ""}
        </td>
        <td>${m.relation}</td>
        <td>${m.age ? `${m.age} yrs` : "—"} (${m.dob})</td>
        <td>${m.gender === "F" ? "Female" : "Male"}</td>
        <td>${occLabel}</td>
        <td>${isProposerOnly ? "—" : m.height && m.weight ? `${m.height}cm / ${m.weight}kg${m.bmi ? ` (BMI ${m.bmi})` : ""}` : "—"}</td>
        <td style="font-size:7pt;">${isProposerOnly ? "Not Insured" : memberRidersText}</td>
        <td class="text-right font-bold">${
          isProposerOnly
            ? "—"
            : inr(fd.family_type === "FAMILY" ? fd.sum_insured : m.sum_insured)
        }</td>
      </tr>`;
    })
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

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Bajaj Full Quotation - ${pq.quotationNumber || "Quote"}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');
  :root {
    --bajaj: #0b7ac0;
    --bajaj-dark: #095a92;
    --bajaj-soft: #eaf5fc;
    --border: #CBD5E1;
    --text-main: #1E293B;
    --text-muted: #64748B;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Poppins', Arial, sans-serif; background: #F1F5F9; color: var(--text-main); font-size: 8.5pt; line-height: 1.4; }
  .container { max-width: 210mm; margin: 0 auto; background: #FFFFFF; padding: 6mm; border: 2px solid var(--bajaj); }
  .header-wrapper { margin-bottom: 14px; background: var(--bajaj-soft); padding: 14px; border-radius: 8px; border: 1px solid #BAE6FD; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .top-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 2px solid var(--bajaj); }
  .logo-left img { height: 70px; max-width: 120px; object-fit: contain; display: block; }
  .company-name { flex: 1; text-align: center; }
  .company-name .line1 { display: block; font-size: 13pt; font-weight: 700; color: var(--bajaj-dark); letter-spacing: 1px; text-transform: uppercase; }
  .company-name .line3 { display: block; font-size: 7pt; font-weight: 600; color: var(--bajaj); letter-spacing: 2.5px; text-transform: uppercase; }
  .company-meta { display: flex; justify-content: space-between; font-size: 7pt; color: var(--text-muted); margin-bottom: 10px; }
  .doc-title-bar { background: linear-gradient(90deg, #0b7ac0, #095a92); color: #FFFFFF; padding: 8px 14px; display: flex; justify-content: space-between; align-items: center; border-radius: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc-title { font-size: 11pt; font-weight: 700; text-transform: uppercase; }
  .doc-plan-name { font-size: 8pt; font-weight: 600; background: rgba(255,255,255,0.18); padding: 2px 10px; border-radius: 12px; }
  .info-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; background: var(--bajaj-soft); padding: 10px; border-radius: 6px; border: 1px solid #BAE6FD; margin-bottom: 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-box { text-align: center; }
  .info-box label { display: block; font-size: 6.5pt; color: var(--text-muted); text-transform: uppercase; }
  .info-box span { display: block; font-size: 8.5pt; font-weight: 700; color: var(--bajaj-dark); }
  .section { margin-bottom: 14px; page-break-inside: avoid; }
  .section-title { font-size: 8pt; font-weight: 700; background: var(--bajaj); color: #FFFFFF; padding: 6px 12px; border-radius: 4px; margin-bottom: 8px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  table { width: 100%; border-collapse: collapse; font-size: 7.5pt; border: 1px solid var(--border); }
  th { text-align: left; padding: 6px 8px; background: #eaf5fc; color: var(--bajaj-dark); font-weight: 700; text-transform: uppercase; font-size: 6.5pt; border-bottom: 1.5px solid var(--border); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td { padding: 6px 8px; border-bottom: 1px solid #E2E8F0; vertical-align: middle; }
  tr:nth-child(even) td { background: #F8FAFC; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .text-right { text-align: right; }
  .font-bold { font-weight: 700; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .premium-box { border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .p-row { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid #E2E8F0; font-size: 8.5pt; }
  .p-row.total { background: var(--bajaj); color: #FFFFFF; font-weight: 700; font-size: 11.5pt; padding: 9px 12px; border-bottom: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .agent-box { border: 1px solid #99F6E4; background: #F0FDFA; border-radius: 6px; padding: 12px; font-size: 8pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .footer { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 8px; text-align: center; font-size: 7pt; color: var(--text-muted); }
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
      <div class="logo-left"><img src="${primeLogo}" alt="Prime Wealthcare"></div>
      <div class="company-name">
        <span class="line1">Prime Wealthcare Solution</span>
        <span class="line3">IMF Private Limited</span>
      </div>
      <div class="logo-right">${insurerLogoHtml}</div>
    </div>

    <div class="company-meta">
      <div>
        <strong>Prime Wealthcare Solution IMF Pvt. Ltd.</strong><br>
        510/511, Shivalik Satyamev, Nr Vakil Saheb Bridge, Bopal • support@primewealthcare.com
      </div>
      <div style="text-align:right;">
        Generated on: ${new Date().toLocaleDateString("en-IN")}<br>
        IRDAI Reg No: IMF08261220240740
      </div>
    </div>

    <div class="doc-title-bar">
      <div class="doc-title">Bajaj Full Quotation • ${pq.quotationNumber || "FULL QUOTE"}</div>
      <div class="doc-plan-name">${session.productName} • ${session.subProductName}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box"><label>Business Type</label><span>${fd.business_type}</span></div>
    <div class="info-box"><label>Family Type</label><span>${fd.family_type}</span></div>
    <div class="info-box"><label>Policy Term</label><span>${fd.duration} Year(s)</span></div>
    <div class="info-box"><label>Members</label><span>${fd.members.length} Listed</span></div>
    <div class="info-box"><label>Location / Zone</label><span>${[fd.pin_code, formatZoneDisplay(fd.zone)].filter(Boolean).join(" • ")}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Policy Coverage &amp; Benefits Summary</div>
    <table>
      <tr>
        <td><strong>Quotation / Txn ID</strong></td><td>${pq.quotationNumber || "—"} / ${pq.transactionId || "—"}</td>
        <td><strong>Policy Period</strong></td><td>${policyPeriod}</td>
      </tr>
      <tr>
        <td><strong>PED / Specific Disease Wait</strong></td><td>${fd.ped_waiting_period}m / ${fd.specific_disease_waiting}m</td>
        <td><strong>Pre / Post Hospitalization</strong></td><td>${fd.pre_hospitalization}d / ${fd.post_hospitalization}d</td>
      </tr>
      <tr>
        <td><strong>Voluntary Co-Pay / Deductible</strong></td><td>${fd.voluntary_co_pay || "Nil"} / ${Number(fd.voluntary_aggregate_deductible) > 0 ? inr(fd.voluntary_aggregate_deductible) : "Nil"}</td>
        <td><strong>Consumables / Bonus</strong></td><td>${fd.consumable} / ${fd.cumulative_bonus_options || "NA"}</td>
      </tr>
      <tr>
        <td><strong>Selected Riders &amp; Add-Ons</strong></td><td colspan="3"><strong>${riderListHtml}</strong></td>
      </tr>
    </table>
  </div>

  <div class="section">
    <div class="section-title">Insured Members &amp; Underwriting Details (${fd.members.length})</div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Member Name</th>
          <th>Relation</th>
          <th>Age (DOB)</th>
          <th>Gender</th>
          <th>Occupation</th>
          <th>Vitals / BMI</th>
          <th>Riders</th>
          <th class="text-right">Sum Insured</th>
        </tr>
      </thead>
      <tbody>${memberRows}</tbody>
    </table>
  </div>

  <div class="section two-col">
    <div class="agent-box">
      <strong style="color:#095a92; font-size:9pt;">${hasAgent ? "For more information please contact" : "Advisor / Support Information"}</strong>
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
      ${premiums.discountAmount > 0 ? `<div class="p-row" style="color:#16845B;"><span>Discounts</span><strong>- ${inr(premiums.discountAmount)}</strong></div>` : ""}
      <div class="p-row"><span>Loading</span><strong>${premiums.loadingAmount > 0 ? `+ ${inr(premiums.loadingAmount)}` : "₹0"}</strong></div>
      <div class="p-row"><span>Net Premium</span><strong>${inr(premiums.netPremium)}</strong></div>
      <div class="p-row"><span>GST / Service Tax</span><strong>${inr(premiums.taxAmount)}</strong></div>
      <div class="p-row total"><span>Final Payable Premium</span><span>${inr(premiums.finalPremium)}</span></div>
    </div>
  </div>

  <div class="footer">
    Full Underwriting Quotation generated via Prime Wealthcare Solution IMF Pvt. Ltd. Subject to Bajaj General Insurance terms &amp; underwriting approval.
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
