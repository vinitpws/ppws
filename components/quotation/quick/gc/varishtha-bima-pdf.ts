export const VARISHTHA_FREQUENCIES: Record<string, { label: string }> = {
  FULL: { label: "One-time" },
  MONTHLY: { label: "Monthly" },
  QUARTERLY: { label: "Quarterly" },
  HALFYEARLY: { label: "Half-Yearly" },
  HALF_YEARLY: { label: "Half-Yearly" },
  YEARLY: { label: "Yearly" },
};

// Varishtha Bima separate PDF HTML generator
export const generateQuotationHTML = ({
  headName,
  originalPayload,
  plogo,
  genralilogo,
  details,
  selectedYear,
  frequency,
  FREQUENCIES = VARISHTHA_FREQUENCIES,
  memberList,
  memberSIForPdf,
  formatCurrency,
  hasAgentDetails,
  agentDetails,
  basePremium,
  medicalLoadingAmount,
  medicalLoadingRate,
  afterMedicalLoading,
  ratingAdjustment,
  taxableAmount: _taxableAmount,
  serviceTax,
  finalTotal,
  copayRate,
  copayAmt,
  familyDiscount,
  familyDiscountRate,
  longTermDisc,
  longTermDiscRate,
}: any) => {
  void _taxableAmount;

  const leftLogoSrc = plogo || "/icons/prime_logo.png";
  const rightLogoSrc = genralilogo || "/icons/gc_logo.png";
  const insurerLogoHtml = `<img src="${rightLogoSrc}" alt="Generali Central" style="height: 68px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block;" />`;

  // --- VARISHTHA BIMA PREMIUM SUMMARY HTML ---
  const premiumSummaryHTML = `
    <div class="row-item">
      <span>Base Premium</span>
      <span>${formatCurrency(basePremium)}</span>
    </div>
    ${
      medicalLoadingAmount > 0
        ? `
    <div class="row-item text-orange">
      <span>Medical Loading (+${medicalLoadingRate}%)</span>
      <span>+ ${formatCurrency(medicalLoadingAmount)}</span>
    </div>
    <div class="row-item subtotal">
      <span>After Medical Loading</span>
      <span>${formatCurrency(afterMedicalLoading)}</span>
    </div>`
        : ""
    }
    ${
      familyDiscount > 0
        ? `
    <div class="row-item text-green">
      <span>Family Discount ${familyDiscountRate > 0 ? `(${familyDiscountRate}%)` : ""}</span>
      <span>- ${formatCurrency(familyDiscount)}</span>
    </div>`
        : ""
    }
    ${
      longTermDisc > 0
        ? `
    <div class="row-item text-green">
      <span>Long Term Discount ${longTermDiscRate > 0 ? `(${longTermDiscRate}%)` : ""}</span>
      <span>- ${formatCurrency(longTermDisc)}</span>
    </div>`
        : ""
    }
    ${
      Math.abs(copayAmt) > 1
        ? `
    <div class="row-item ${ratingAdjustment > 0 ? "text-orange" : "text-green"}">
      <span>Co Payment <span style="font-size:7pt;">(${copayRate}%)</span></span>
      <span>${formatCurrency(copayAmt)}</span>
    </div>`
        : ""
    }

    <div class="row-item">
      <span>GST (18%) ${serviceTax === 0 ? '<span style="display:inline-block; background:#dc2626; color:white; font-size:6pt; font-weight:700; padding:2px 7px; border-radius:50px; margin-left:4px; vertical-align:middle; -webkit-print-color-adjust:exact; print-color-adjust:exact;">FREE</span>' : ""}</span>
      <span>+ ${formatCurrency(serviceTax)}</span>
    </div>
    <div class="row-item total">
      <span>Total Payable</span>
      <span>${formatCurrency(finalTotal)}</span>
    </div>
  `;

  // --- 2. COPAY NOTICE HTML ---
  const copayHTML =
    copayRate > 0
      ? `
    <div style="margin-top: 10px; background: #eff6ff; border: 1px solid #bfdbfe; padding: 8px; border-radius: 4px; font-size: 7.5pt; color: #1d4ed8; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
      <strong>Co-Payment (${copayRate}%):</strong> ${Math.abs(copayAmt) > 0 ? `Co-pay adjustment of ${formatCurrency(copayAmt)} applied. ` : ""}Please refer to the opted co-payment terms for claim settlement.
    </div>`
      : `
    <div style="margin-top: 10px; background: #f0fdfa; border: 1px solid #99f6e4; padding: 8px; border-radius: 4px; font-size: 7.5pt; color: #0f766e; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
      <strong>Zero Co-Payment (0%):</strong> Full eligible claim coverage without co-pay deduction.
    </div>`;

  const agentPhone = agentDetails?.phone || agentDetails?.mobile || "";

  // --- 3. RETURN FULL HTML DOCUMENT ---
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${headName} - Quotation</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');

  .company-name { display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; line-height: 1.2; }
  .company-name .line1 { font-family: 'Poppins', sans-serif; font-size: 14pt; font-weight: 700; color: #1a3a5c; letter-spacing: 2px; text-transform: uppercase; }
  .company-name .line2 { font-family: 'Poppins', sans-serif; font-size: 11pt; font-weight: 700; color: #1a3a5c; letter-spacing: 2px; text-transform: uppercase; }
  .company-name .line3 { font-family: 'Poppins', sans-serif; font-size:7pt; font-weight: 600; color: #1a3a5c; letter-spacing: 4px; text-transform: uppercase; margin-top: 3px; }

  :root { --primary: #0f766e; --primary-light: #f0fdfa; --secondary: #334155; --border: #cbd5e1; --text-main: #1e293b; --text-light: #64748b; --row-alt: #f8fafc; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Poppins', sans-serif; background: #f1f5f9; color: var(--text-main); font-size: 9pt; line-height: 1.4; padding: 0px; }
  .container { max-width: 210mm; margin: 0 auto; background: #ffffff; padding: 5mm 5mm; position: relative; border: 2px solid var(--primary); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
  .header-wrapper { margin-bottom: 25px; background-color: var(--primary-light); padding: 20px; border-radius: 8px; border: 1px solid #ccfbf1; }
  .top-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 2px solid var(--primary); }
  .logo-left, .logo-right { display: flex; align-items: center; flex-shrink: 0; }
  .logo-left img { height: 82px; max-width: 120px; object-fit: contain; display: block; }
  .logo-right img { height: 68px; max-width: 150px; object-fit: contain; border-radius: 6px; display: block; }
  .company-meta { display: flex; justify-content: space-between; align-items: flex-end; font-size: 7pt; color: var(--text-light); margin-bottom: 15px; }
  .company-address { max-width: 60%; }
  .company-reg { text-align: right; }
  .doc-title-bar { background: var(--primary); color: white; padding: 8px 15px; display: flex; justify-content: space-between; align-items: center; border-radius: 4px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc-title { font-size: 14pt; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; }
  .doc-plan-name { font-size: 9pt; font-weight: 600; background: rgba(255,255,255,0.2); padding: 2px 10px; border-radius: 12px; }
  .section { margin-bottom: 20px; page-break-inside: avoid; }
  .section-title { font-size: 9pt; font-weight: 700; background-color: var(--primary); color: #ffffff; padding: 8px 12px; border-radius: 4px; margin-bottom: 10px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; background: var(--primary-light); padding: 12px; border-radius: 6px; border: 1px solid #ccfbf1; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .info-box { text-align: center; }
  .info-box label { display: block; font-size: 7pt; color: var(--text-light); text-transform: uppercase; }
  .info-box span { display: block; font-size: 10pt; font-weight: 700; color: var(--primary); }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; }
  th { text-align: left; padding: 8px; background: #e2e8f0; color: var(--text-main); font-weight: 700; text-transform: uppercase; font-size: 7pt; border-bottom: 2px solid var(--border); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td { padding: 8px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) { background-color: var(--row-alt); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .text-right { text-align: right; }
  .font-bold { font-weight: 700; }
  .text-green { color: #059669; }
  .text-red { color: #dc2626; }
  .text-orange { color: #ea580c; }
  .line-through { text-decoration: line-through; color: #94a3b8; margin-right: 4px; font-size: 7pt; }
  .price-wrapper { display: flex; align-items: center; justify-content: flex-end; }
  .badge-discount { font-size: 6pt; background: #fff7ed; color: #c2410c; border: 1px solid #ffedd5; padding: 2px 5px; border-radius: 4px; font-weight: 700; white-space: nowrap; margin-right: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .premium-table-container { border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .row-item { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid var(--border); }
  .row-item:nth-child(even) { background-color: var(--row-alt); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .row-item.total { background: var(--primary); color: white; font-weight: 700; font-size: 16pt !important; padding: 10px 12px; border-bottom: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .row-item.subtotal { background: #e2e8f0; font-weight: 600; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .benefits-list { list-style: none; }
  .benefits-list li { position: relative; padding-left: 20px; margin-bottom: 4px; font-size: 8pt; }
  .benefits-list li::before { content: '✓'; position: absolute; left: 0; color: var(--primary); font-weight: bold; }
  .footer { margin-top: 30px; border-top: 1px solid var(--border); padding-top: 15px; text-align: center; font-size: 7pt; color: var(--text-light); }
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
        510/511,Shivalik Satyamev,Nr Vakil Saheb Bridge,Bopal <br>Support:info@primewealthcare.com
      </div>
      <div class="company-reg">
        Generated on: ${new Date().toLocaleDateString()}<br>
        IRDAI Reg No: IMF08261220240740
      </div>
    </div>

    <div class="doc-title-bar">
      <div class="doc-title">${headName}</div>
      <div class="doc-plan-name">Varishtha Bima • ${originalPayload?.family_type || "FAMILY"} PLAN</div>
    </div>
  </div>

  <div class="section">
    <div class="info-grid">
      <div class="info-box">
        <label>Sum Insured</label>
        <span>${formatCurrency(details.suminsured)}</span>
      </div>
      <div class="info-box">
        <label>Policy Term</label>
        <span>${selectedYear} Year${Number(selectedYear) > 1 ? "s" : ""}</span>
      </div>
      <div class="info-box">
        <label>Members</label>
        <span>${details.NoOfmembers} Covered</span>
      </div>
      <div class="info-box">
        <label>Frequency</label>
        <span>${FREQUENCIES[frequency]?.label || "One-time"}</span>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Insured Member Details</div>
    <table>
      <thead>
        <tr>
          <th width="30%">Name / Relationship</th>
          <th width="10%">Age</th>
          <th width="20%">Coverage</th>
          <th width="20%" class="text-right">Base Rate</th>
          <th width="20%" class="text-right">Net Premium</th>
        </tr>
      </thead>
      <tbody>
        ${memberList
          .map((member: any, index: number) => {
            const name = member.InsuredName?.[0] || `Member ${index + 1}`;
            const relation = member.Relation?.[0] || "";
            const age = member.Age?.[0] || "";
            const premium = parseFloat(
              member.PerPersonPremium?.[0] ||
                member.PerPrsnPremium?.[0] ||
                "0"
            );
            const individualSI = Number(memberSIForPdf[index]);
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
              <td>${age} Yrs</td>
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

  <div style="display: flex; gap: 30px;">

    <div style="flex: 1;">
      <div class="section-title">Plan Benefits</div>
      <ul class="benefits-list">
        <li>Comprehensive coverage for ${selectedYear} year(s)</li>
        <li>Cashless treatment at network hospitals</li>
        <li>Tax benefit under Section 80D</li>
        <li>No hassle of yearly renewals</li>
      </ul>

      ${
        hasAgentDetails
          ? `
      <div style="margin-top: 10px; margin-left:20px; padding-top: 8px; border-top: 1px dashed #cbd5e1;">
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
        ${premiumSummaryHTML}
      </div>

      ${copayHTML}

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
};
