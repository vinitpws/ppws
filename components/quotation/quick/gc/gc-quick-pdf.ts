import { toast } from "sonner";
import {
  generateQuotationHTML,
  VARISHTHA_FREQUENCIES,
} from "@/components/quotation/quick/gc/varishtha-bima-pdf";
import type {
  GCPreviewSessionState,
  QuickQuoteAgentDetails,
} from "@/types/quick-quotation";

function formatCurrency(val: unknown): string {
  const num = Number(String(val ?? 0).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num)) return "₹0";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

function resolveHeadName(
  rawMembers: any[],
  fallbackMembers: GCPreviewSessionState["parsedQuote"]["members"]
): string {
  const rawSelf =
    rawMembers.find(
      (m) => String(m?.Relation?.[0] || "").toUpperCase() === "SELF"
    ) || rawMembers[0];

  const candidateFromRaw = String(rawSelf?.InsuredName?.[0] || "").trim();
  if (
    candidateFromRaw &&
    !candidateFromRaw.toLowerCase().startsWith("member")
  ) {
    return candidateFromRaw;
  }

  const parsedSelf =
    fallbackMembers.find((m) => m.relation.toUpperCase() === "SELF") ||
    fallbackMembers[0];
  const candidateFromParsed = String(parsedSelf?.insuredName || "").trim();
  if (
    candidateFromParsed &&
    !candidateFromParsed.toLowerCase().startsWith("member")
  ) {
    return candidateFromParsed;
  }

  return "Insurance Quotation";
}

function generateStandardGcQuotationHTML({
  headName,
  productName,
  familyType,
  zoneLabel,
  plogo,
  genralilogo,
  sumInsured,
  selectedYear,
  membersCount,
  frequencyLabel,
  memberList,
  memberSIForPdf,
  grossBasePremium,
  totalFloaterDiscount,
  longTermDisc,
  longTermDiscRate,
  installmentCharge,
  premiumAfterDiscount,
  serviceTax,
  serviceTaxRate,
  finalTotal,
  totalSavings,
  hasAgentDetails,
  agentDetails,
}: {
  headName: string;
  productName: string;
  familyType: string;
  zoneLabel: string;
  plogo: string;
  genralilogo: string;
  sumInsured: number;
  selectedYear: number;
  membersCount: number;
  frequencyLabel: string;
  memberList: any[];
  memberSIForPdf: string[];
  grossBasePremium: number;
  totalFloaterDiscount: number;
  longTermDisc: number;
  longTermDiscRate: number;
  installmentCharge: number;
  premiumAfterDiscount: number;
  serviceTax: number;
  serviceTaxRate: number;
  finalTotal: number;
  totalSavings: number;
  hasAgentDetails: boolean;
  agentDetails: QuickQuoteAgentDetails;
}): string {
  const leftLogoSrc = plogo || "/icons/prime_logo.png";
  const rightLogoSrc = genralilogo || "/icons/gc_logo.png";
  const insurerLogoHtml = `<img src="${rightLogoSrc}" alt="Generali Central" style="height: 68px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block;" />`;

  const agentPhone = agentDetails?.phone || agentDetails?.mobile || "";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${headName} - Quotation</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');

  .company-name { display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; line-height: 1.2; }
  .company-name .line1 { font-family: 'Poppins', sans-serif; font-size: 14pt; font-weight: 700; color: #1a3a5c; letter-spacing: 2px; text-transform: uppercase; }
  .company-name .line3 { font-family: 'Poppins', sans-serif; font-size: 7pt; font-weight: 600; color: #1a3a5c; letter-spacing: 4px; text-transform: uppercase; margin-top: 3px; }

  :root {
    --primary: #0f766e;
    --primary-light: #f0fdfa;
    --secondary: #334155;
    --border: #cbd5e1;
    --text-main: #1e293b;
    --text-light: #64748b;
    --row-alt: #f8fafc;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Poppins', sans-serif; background: #f1f5f9; color: var(--text-main); font-size: 9pt; line-height: 1.4; }
  .container { max-width: 210mm; margin: 0 auto; background: #ffffff; padding: 5mm; border: 2px solid var(--primary); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
  .header-wrapper { margin-bottom: 20px; background-color: var(--primary-light); padding: 18px; border-radius: 8px; border: 1px solid #ccfbf1; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .top-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 2px solid var(--primary); }
  .logo-left, .logo-right { display: flex; align-items: center; flex-shrink: 0; }
  .logo-left img { height: 82px; max-width: 120px; object-fit: contain; display: block; }
  .logo-right img { height: 68px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block; }
  .company-meta { display: flex; justify-content: space-between; align-items: flex-end; font-size: 7pt; color: var(--text-light); margin-bottom: 14px; }
  .company-address { max-width: 60%; }
  .company-reg { text-align: right; }
  .doc-title-bar { background: var(--primary); color: #ffffff; padding: 8px 15px; display: flex; justify-content: space-between; align-items: center; border-radius: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc-title { font-size: 13pt; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; }
  .doc-plan-name { font-size: 8.5pt; font-weight: 600; background: rgba(255,255,255,0.2); padding: 2px 10px; border-radius: 12px; }
  .section { margin-bottom: 18px; page-break-inside: avoid; }
  .section-title { font-size: 9pt; font-weight: 700; background-color: var(--primary); color: #ffffff; padding: 7px 12px; border-radius: 4px; margin-bottom: 10px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; background: var(--primary-light); padding: 12px; border-radius: 6px; border: 1px solid #ccfbf1; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-box { text-align: center; }
  .info-box label { display: block; font-size: 7pt; color: var(--text-light); text-transform: uppercase; }
  .info-box span { display: block; font-size: 9.5pt; font-weight: 700; color: var(--primary); }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; }
  th { text-align: left; padding: 8px; background: #e2e8f0; color: var(--text-main); font-weight: 700; text-transform: uppercase; font-size: 7pt; border-bottom: 2px solid var(--border); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td { padding: 8px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) { background-color: var(--row-alt); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .text-right { text-align: right; }
  .font-bold { font-weight: 700; }
  .text-green { color: #059669; }
  .line-through { text-decoration: line-through; color: #94a3b8; margin-right: 4px; font-size: 7pt; }
  .price-wrapper { display: flex; align-items: center; justify-content: flex-end; }
  .badge-discount { font-size: 6pt; background: #fff7ed; color: #c2410c; border: 1px solid #ffedd5; padding: 2px 5px; border-radius: 4px; font-weight: 700; white-space: nowrap; margin-right: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .premium-table-container { border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .row-item { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid var(--border); font-size: 8.5pt; }
  .row-item:nth-child(even) { background-color: var(--row-alt); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .row-item.total { background: var(--primary); color: #ffffff; font-weight: 700; font-size: 14pt; padding: 10px 12px; border-bottom: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .benefits-list { list-style: none; }
  .benefits-list li { position: relative; padding-left: 20px; margin-bottom: 5px; font-size: 8pt; }
  .benefits-list li::before { content: '✓'; position: absolute; left: 0; color: var(--primary); font-weight: bold; }
  .savings-box { margin-top: 12px; border: 1.5px dashed #16a34a; background: #f0fdf4; border-radius: 6px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .footer { margin-top: 26px; border-top: 1px solid var(--border); padding-top: 12px; text-align: center; font-size: 7pt; color: var(--text-light); }
  @media print {
    @page { margin: 0; }
    body { background: white; padding: 3mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .container { margin: 0 auto; padding: 3mm; width: 100%; max-width: 100%; box-shadow: none; border: 2px solid var(--primary); }
  }
</style>
</head>
<body>
<div class="container">

  <div class="header-wrapper">
    <div class="top-row">
      <div class="logo-left">
        <img src="${leftLogoSrc}" alt="Prime Wealthcare">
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
      <div class="company-address">
        <strong>Prime Wealthcare Solution IMF Pvt. Ltd.</strong><br>
        510/511,Shivalik Satyamev,Nr Vakil Saheb Bridge,Bopal<br>
        Support: info@primewealthcare.com
      </div>
      <div class="company-reg">
        Generated on: ${new Date().toLocaleDateString()}<br>
        IRDAI Reg No: IMF08261220240740
      </div>
    </div>

    <div class="doc-title-bar">
      <div class="doc-title">${headName}</div>
      <div class="doc-plan-name">${productName} • ${familyType} PLAN</div>
    </div>
  </div>

  <div class="section">
    <div class="info-grid">
      <div class="info-box">
        <label>Sum Insured</label>
        <span>${formatCurrency(sumInsured)}</span>
      </div>
      <div class="info-box">
        <label>Policy Term</label>
        <span>${selectedYear} Year${selectedYear > 1 ? "s" : ""}</span>
      </div>
      <div class="info-box">
        <label>Members</label>
        <span>${membersCount} Covered</span>
      </div>
      <div class="info-box">
        <label>Frequency</label>
        <span>${frequencyLabel}</span>
      </div>
      <div class="info-box">
        <label>Opted Zone</label>
        <span>${zoneLabel}</span>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Insured Member Details</div>
    <table>
      <thead>
        <tr>
          <th width="36%">Name / Relationship</th>
          <th width="22%">Coverage</th>
          <th width="20%" class="text-right">Base Rate</th>
          <th width="22%" class="text-right">Net Premium</th>
        </tr>
      </thead>
      <tbody>
        ${memberList
          .map((member: any, index: number) => {
            const name = member.InsuredName?.[0] || `Member ${index + 1}`;
            const relation = member.Relation?.[0] || "";
            const premium = parseFloat(
              member.PerPersonPremium?.[0] ||
                member.PerPrsnPremium?.[0] ||
                "0"
            );
            const individualSI = Number(memberSIForPdf[index] || sumInsured);
            const discountAmount = parseFloat(
              member.FloaterDiscount?.[0] || "0"
            );
            const discountRate = parseFloat(
              member.FloaterDiscountRate?.[0] || "0"
            );
            const originalPrice = premium + discountAmount;
            return `
            <tr>
              <td>
                <div class="font-bold">${name}</div>
                <div style="font-size:7pt; color:#64748b;">${relation}</div>
              </td>
              <td>${formatCurrency(individualSI)}</td>
              <td class="text-right">
                ${
                  discountAmount > 0
                    ? `<div class="line-through">${formatCurrency(originalPrice)}</div>`
                    : "-"
                }
              </td>
              <td class="text-right">
                <div class="price-wrapper">
                  ${
                    discountRate > 0
                      ? `<div class="badge-discount">${discountRate}% OFF</div>`
                      : ""
                  }
                  <span class="font-bold text-green">${formatCurrency(premium)}</span>
                </div>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <div style="display: flex; gap: 28px;">
    <div style="flex: 1;">
      <div class="section-title">Plan Benefits &amp; Contact</div>
      <ul class="benefits-list">
        <li>Comprehensive coverage for ${selectedYear} year(s)</li>
        <li>Cashless treatment at network hospitals</li>
        <li>Tax benefit under Section 80D</li>
        <li>No hassle of yearly renewals</li>
        ${longTermDisc > 0 ? `<li>Long Term Discount savings included (${longTermDiscRate}%)</li>` : ""}
        ${totalFloaterDiscount > 0 ? `<li>Floater Discount applied across family members</li>` : ""}
      </ul>

      ${
        totalSavings > 0
          ? `
      <div class="savings-box">
        <span style="font-size: 7.5pt; font-weight: 700; color: #15803d; letter-spacing: 0.5px;">TOTAL SAVINGS</span>
        <span style="font-size: 11pt; font-weight: 700; color: #15803d;">${formatCurrency(totalSavings)}</span>
      </div>`
          : ""
      }

      ${
        hasAgentDetails
          ? `
      <div style="margin-top: 14px; padding-top: 10px; border-top: 1px dashed #cbd5e1;">
        <div style="font-size: 6.5pt; font-weight: 700; color: #0f766e; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">For more information please contact</div>
        <div style="display: flex; flex-direction: column; gap: 2px;">
          ${agentDetails.name ? `<span style="font-size: 7.5pt; color: #1e293b; font-weight: 600;">👤 ${agentDetails.name}</span>` : ""}
          ${agentPhone ? `<span style="font-size: 7.5pt; color: #475569;">📞 ${agentPhone}</span>` : ""}
          ${agentDetails.email ? `<span style="font-size: 7.5pt; color: #475569;">✉ ${agentDetails.email}</span>` : ""}
        </div>
      </div>`
          : ""
      }
    </div>

    <div style="flex: 1;">
      <div class="section-title">Premium Summary</div>
      <div class="premium-table-container">
        <div class="row-item">
          <span>Base Premium</span>
          <span>${formatCurrency(grossBasePremium)}</span>
        </div>
        ${
          totalFloaterDiscount > 0
            ? `
        <div class="row-item text-green">
          <span>Less: Floater Discount</span>
          <span>- ${formatCurrency(totalFloaterDiscount)}</span>
        </div>`
            : ""
        }
        ${
          longTermDisc > 0
            ? `
        <div class="row-item text-green">
          <span>Less: Long Term Disc (${longTermDiscRate}%)</span>
          <span>- ${formatCurrency(longTermDisc)}</span>
        </div>`
            : ""
        }
        ${
          installmentCharge > 0
            ? `
        <div class="row-item">
          <span>Add: Installment Interest</span>
          <span>+ ${formatCurrency(installmentCharge)}</span>
        </div>`
            : ""
        }
        <div class="row-item">
          <span>Premium Amount</span>
          <span class="font-bold">${formatCurrency(premiumAfterDiscount)}</span>
        </div>
        <div class="row-item">
          <span>GST (${serviceTaxRate || 18}%) ${serviceTax === 0 ? '<span style="display:inline-block; background:#dc2626; color:white; font-size:6pt; font-weight:700; padding:2px 7px; border-radius:50px; margin-left:4px; vertical-align:middle; -webkit-print-color-adjust:exact; print-color-adjust:exact;">FREE</span>' : ""}</span>
          <span>+ ${formatCurrency(serviceTax)}</span>
        </div>
        <div class="row-item total">
          <span>Total Payable</span>
          <span>${formatCurrency(finalTotal)}</span>
        </div>
      </div>

      <div style="margin-top: 10px; font-size: 8.5pt; text-align: right; color: var(--primary); font-weight: 600; font-style: italic;">
        * EMI options available
      </div>
    </div>
  </div>

  <div class="footer">
    <p><strong>Disclaimer:</strong> This is a computer-generated quotation. Prices are subject to underwriting approval and medical history.<br>
    Please refer to the policy wording for full terms and conditions.</p>
    <p style="margin-top: 5px;">© ${new Date().getFullYear()} Prime Wealthcare Solution. All Rights Reserved.</p>
  </div>

</div>
</body>
</html>`;
}

export function handleGcDownloadQuote(
  session: GCPreviewSessionState,
  agentDetails: QuickQuoteAgentDetails
): void {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast.error("Please allow pop-ups to download Quotation PDF.");
    return;
  }

  const pq = session.parsedQuote;
  const rawInput = pq.raw;
  const outer = Array.isArray(rawInput)
    ? rawInput[0]
    : Array.isArray(rawInput?.data)
      ? rawInput.data[0]
      : rawInput?.data || rawInput || {};
  const inputParams = Array.isArray(outer?.InputParameters)
    ? outer.InputParameters[0]
    : outer?.InputParameters || {};
  const outputRes = Array.isArray(outer?.OutputRes)
    ? outer.OutputRes[0]
    : outer?.OutputRes || {};
  const beneficiaryContainer = Array.isArray(inputParams?.BeneficiaryDetails)
    ? inputParams.BeneficiaryDetails[0]
    : inputParams?.BeneficiaryDetails || {};

  const rawMemberList: any[] = Array.isArray(beneficiaryContainer?.Member)
    ? beneficiaryContainer.Member
    : pq.members.map((m, idx) => ({
        InsuredName: [m.insuredName],
        Relation: [m.relation],
        Age: [m.age || session.formData.members[idx]?.age || ""],
        PerPersonPremium: [String(m.perPersonPremium)],
        FloaterDiscount: [String(m.floaterDiscount)],
        FloaterDiscountRate: [String(m.floaterDiscountRate)],
      }));

  const selectedPlanName =
    session.subProducts.find((s) => s.uuid === session.coverType)
      ?.sub_product_name ||
    session.originalPayload?.cover_type ||
    "PLAN";

  const isVarishthaBima =
    selectedPlanName.toUpperCase() === "FG VARISHTHA BIMA" ||
    session.productName.toUpperCase().includes("VARISHTHA") ||
    String(session.originalPayload?.cover_type || "").toUpperCase() ===
      "FG VARISHTHA BIMA";

  const activeSumInsuredNum = Number(
    String(
      session.formData.family_type === "FLOATER"
        ? session.formData.family_sum_insured
        : session.formData.members[0]?.sum_insured || "0"
    ).replace(/[₹,\s]/g, "")
  );

  const memberSIForPdf = session.formData.members.map((m) =>
    session.formData.family_type === "FLOATER"
      ? String(session.formData.family_sum_insured || "0")
      : String(m.sum_insured || "0")
  );

  const totalFloaterDiscount = rawMemberList.reduce(
    (sum, m) => sum + parseFloat(m?.FloaterDiscount?.[0] || "0"),
    0
  );

  const basePremium = pq.basePremium || 0;
  const grossBasePremium = basePremium + totalFloaterDiscount;
  const longTermDisc = pq.longTermDiscount || 0;
  const longTermDiscRate = pq.longTermDiscountRate || 0;
  const totalSavings = totalFloaterDiscount + longTermDisc;

  const medicalLoadingAmount =
    parseFloat(outputRes?.MedicalLoadingAmt?.[0] || "0") ||
    pq.smokingLoading + pq.gutkhaLoading;
  const medicalLoadingRate =
    parseFloat(outputRes?.MedicalLoadingRate?.[0] || "0") ||
    pq.smokingPercentage + pq.gutkhaPercentage;
  const afterMedicalLoading = basePremium + medicalLoadingAmount;
  const copayRate = parseFloat(outputRes?.CopayRate?.[0] || "0") || 0;
  const copayAmt = parseFloat(outputRes?.CopayAmt?.[0] || "0") || 0;
  const ratingAdjustment = parseFloat(outputRes?.RatingAdjustment?.[0] || "0") || 0;
  const installmentCharge =
    parseFloat(outputRes?.InstallmentCharge?.[0] || "0") || 0;

  const headName = resolveHeadName(rawMemberList, pq.members);
  const selectedYear = Number(session.formData.duration || pq.duration || 1);
  const frequency = session.formData.payment_frequency || "FULL";
  const frequencyLabel =
    VARISHTHA_FREQUENCIES[frequency]?.label || frequency || "One-time";

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const plogo = `${origin}/icons/prime_logo.png`;
  const genralilogo = `${origin}/icons/gc_logo.png`;

  const hasAgentDetails = Boolean(
    agentDetails.name?.trim() ||
      agentDetails.phone?.trim() ||
      agentDetails.mobile?.trim() ||
      agentDetails.email?.trim()
  );

  const html = isVarishthaBima
    ? generateQuotationHTML({
        headName,
        originalPayload: session.originalPayload,
        plogo,
        genralilogo,
        details: {
          suminsured: activeSumInsuredNum,
          NoOfmembers: rawMemberList.length || session.formData.members.length,
        },
        selectedYear,
        frequency,
        FREQUENCIES: VARISHTHA_FREQUENCIES,
        memberList: rawMemberList,
        memberSIForPdf,
        formatCurrency,
        hasAgentDetails,
        agentDetails,
        basePremium,
        medicalLoadingAmount,
        medicalLoadingRate,
        afterMedicalLoading,
        ratingAdjustment,
        taxableAmount: pq.premWithoutServiceTax,
        serviceTax: pq.serviceTax,
        finalTotal: pq.finalPremium,
        copayRate,
        copayAmt,
        familyDiscount: totalFloaterDiscount,
        familyDiscountRate: 0,
        longTermDisc,
        longTermDiscRate,
      })
    : generateStandardGcQuotationHTML({
        headName,
        productName: session.productName || selectedPlanName,
        familyType: session.formData.family_type,
        zoneLabel: session.formData.zone === "Zone2" ? "Zone 2" : "Zone 1",
        plogo,
        genralilogo,
        sumInsured: activeSumInsuredNum,
        selectedYear,
        membersCount: rawMemberList.length || session.formData.members.length,
        frequencyLabel,
        memberList: rawMemberList,
        memberSIForPdf,
        grossBasePremium,
        totalFloaterDiscount,
        longTermDisc,
        longTermDiscRate,
        installmentCharge,
        premiumAfterDiscount: pq.premWithoutServiceTax,
        serviceTax: pq.serviceTax,
        serviceTaxRate: pq.serviceTaxRate || 18,
        finalTotal: pq.finalPremium,
        totalSavings,
        hasAgentDetails,
        agentDetails,
      });

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  const imgs = Array.from(printWindow.document.images);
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
        printWindow.focus();
        printWindow.print();
      }, 300);
    });
  };

  printWindow.onload = triggerPrint;
  if (printWindow.document.readyState === "complete") {
    triggerPrint();
  }
}

export const downloadGcQuickQuotePdf = handleGcDownloadQuote;
