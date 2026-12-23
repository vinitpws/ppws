import { toast } from "sonner";
import type { LeaderItem, ManagerItem } from "@/types/leader";

function safe(v: string | undefined | null): string {
  return v && v.trim() ? v.trim() : "—";
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isPdf(url?: string): boolean {
  return Boolean(url && /\.pdf($|\?)/i.test(url.trim()));
}

interface LetterheadDossierData {
  entityTitle: "Leader" | "Risk Manager" | "Sales Manager" | "Employee";
  full_name: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  emp_code: string;
  status: string;
  step: number;
  step_status?: string;
  department: string;
  joining_date: string;
  reporting_head_name: string;
  reporting_head: string;
  supervisorLabel?: string;
  supervisorValue?: string;
  roles: string[];
  branches: string[];
  dob: string;
  gender: string;
  marital_status: string;
  blood_group?: string;
  office_mobile: string;
  initial_mobile: string;
  office_email: string;
  initial_email: string;
  address: string;
  area: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  aadhar_no: string;
  pan_no: string;
  driving_license_no: string;
  passport_no: string;
  bank_name: string;
  branch_name_bank: string;
  account_number: string;
  ifsc_code: string;
  micr_no: string;
  profile_photo_url: string;
  documents: Array<{ label: string; url: string }>;
}

function openCompanyLetterheadPdf(data: LetterheadDossierData): void {
  const win = window.open("", "_blank", "width=1040,height=860");
  if (!win) {
    toast.error("Please allow pop-ups to generate the Profile PDF.");
    return;
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const plogo = `${origin}/icons/prime_logo.png`;
  const cleanCode = (data.emp_code || "EMP").replace(/\s+/g, "_");
  const cleanName = (data.full_name || "Profile").replace(/\s+/g, "_");
  const docTitle = `${cleanCode}_${cleanName}_Details`;
  const generatedAt = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const fullAddress =
    [
      data.address,
      data.area,
      data.landmark,
      data.city,
      data.state,
      data.pincode,
    ]
      .filter(Boolean)
      .join(", ") || "—";

  const rolesText = data.roles.length > 0 ? data.roles.join(", ") : "—";
  const branchesText =
    data.branches.length > 0 ? data.branches.join(", ") : "—";

  const docThumbHtml = data.documents
    .map((doc) => {
      const hasUrl = Boolean(doc.url);
      const pdf = isPdf(doc.url);
      return `
        <div class="doc-card">
          <div class="doc-label">${escapeHtml(doc.label)}</div>
          ${
            hasUrl
              ? pdf
                ? `<div class="doc-pdf">PDF Document</div>`
                : `<img class="doc-thumb" src="${escapeHtml(doc.url)}" alt="${escapeHtml(doc.label)}" />`
              : `<div class="doc-empty">Not Uploaded</div>`
          }
          <div class="doc-status ${hasUrl ? "doc-ok" : "doc-miss"}">
            ${hasUrl ? "Uploaded" : "Pending"}
          </div>
        </div>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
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
    body {
      font-family: 'Poppins', sans-serif;
      background: #f1f5f9;
      color: var(--text-main);
      font-size: 9pt;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .container {
      max-width: 210mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 5mm;
      border: 2px solid var(--primary);
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }
    .header-wrapper {
      margin-bottom: 16px;
      background-color: var(--primary-light);
      padding: 16px;
      border-radius: 8px;
      border: 1px solid #ccfbf1;
    }
    .top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 10px;
      padding-bottom: 10px;
      border-bottom: 2px solid var(--primary);
    }
    .logo-left, .logo-right {
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }
    .logo-left img {
      height: 82px;
      max-width: 120px;
      object-fit: contain;
      display: block;
    }
    .company-name {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      flex: 1;
      line-height: 1.2;
    }
    .company-name .line1 {
      font-family: 'Poppins', sans-serif;
      font-size: 14pt;
      font-weight: 700;
      color: #1a3a5c;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .company-name .line3 {
      font-family: 'Poppins', sans-serif;
      font-size: 7pt;
      font-weight: 600;
      color: #1a3a5c;
      letter-spacing: 4px;
      text-transform: uppercase;
      margin-top: 3px;
    }
    .avatar-circle {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      object-fit: cover;
      object-position: top;
      border: 2px solid var(--primary);
      background: #ffffff;
      display: block;
    }
    .avatar-fallback {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      border: 2px solid var(--primary);
      background: #ffffff;
      color: var(--primary);
      font-weight: 700;
      font-size: 16pt;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .company-meta {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 7.5pt;
      color: var(--text-light);
      margin-bottom: 12px;
    }
    .company-address { max-width: 62%; }
    .company-reg { text-align: right; }
    .doc-title-bar {
      background: var(--primary);
      color: #ffffff;
      padding: 8px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-radius: 4px;
    }
    .doc-title {
      font-size: 12.5pt;
      font-weight: 700;
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
    .doc-plan-name {
      font-size: 8pt;
      font-weight: 600;
      background: rgba(255,255,255,0.2);
      padding: 3px 10px;
      border-radius: 12px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: var(--primary-light);
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid #ccfbf1;
      margin-bottom: 14px;
    }
    .info-box { text-align: center; }
    .info-box label {
      display: block;
      font-size: 6.5pt;
      color: var(--text-light);
      text-transform: uppercase;
      font-weight: 600;
    }
    .info-box span {
      display: block;
      font-size: 9pt;
      font-weight: 700;
      color: var(--primary);
    }
    .section {
      margin-bottom: 14px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .section-title {
      font-size: 8.5pt;
      font-weight: 700;
      background-color: var(--primary);
      color: #ffffff;
      padding: 6px 12px;
      border-radius: 4px;
      margin-bottom: 8px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 10px 12px;
      background: #ffffff;
    }
    .field-label {
      font-size: 7pt;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--text-light);
      margin-bottom: 1px;
    }
    .field-value {
      font-size: 8.5pt;
      font-weight: 600;
      color: var(--text-main);
      word-break: break-word;
    }
    .span-full { grid-column: 1 / -1; }
    .doc-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 8px;
    }
    .doc-card {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 6px;
      text-align: center;
      background: var(--row-alt);
    }
    .doc-label {
      font-size: 7pt;
      font-weight: 600;
      color: var(--secondary);
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-thumb {
      width: 100%;
      height: 54px;
      object-fit: cover;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: #ffffff;
    }
    .doc-pdf, .doc-empty {
      height: 54px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      border: 1px dashed var(--border);
      font-size: 7pt;
      color: var(--text-light);
      background: #ffffff;
    }
    .doc-status {
      margin-top: 3px;
      font-size: 6.8pt;
      font-weight: 600;
    }
    .doc-ok { color: #059669; }
    .doc-miss { color: #94a3b8; }
    .sign-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
      margin-top: 16px;
      padding-top: 8px;
      break-inside: avoid;
    }
    .sign-box {
      width: 190px;
      text-align: center;
      font-size: 7.5pt;
      color: var(--text-light);
    }
    .sign-line {
      border-top: 1px solid #94a3b8;
      margin-top: 26px;
      padding-top: 4px;
      font-weight: 600;
      color: #1a3a5c;
    }
    .footer {
      margin-top: 16px;
      border-top: 1px solid var(--border);
      padding-top: 8px;
      display: flex;
      justify-content: space-between;
      font-size: 7pt;
      color: var(--text-light);
    }
    @media print {
      @page { margin: 0; }
      body { background: white; padding: 3mm; }
      .container {
        margin: 0 auto;
        padding: 4mm;
        width: 100%;
        max-width: 100%;
        box-shadow: none;
        border: 2px solid var(--primary);
      }
    }
  </style>
</head>
<body>
<div class="container">
  <div class="header-wrapper">
    <div class="top-row">
      <div class="logo-left">
        <img src="${plogo}" alt="Prime Wealthcare" />
      </div>
      <div class="company-name">
        <span class="line1">Prime Wealthcare Solution</span>
        <span class="line3">IMF Private Limited</span>
      </div>
      <div class="logo-right">
        ${
          data.profile_photo_url
            ? `<img class="avatar-circle" src="${escapeHtml(data.profile_photo_url)}" alt="${escapeHtml(data.full_name)}" />`
            : `<div class="avatar-fallback">${escapeHtml((data.full_name || "P").slice(0, 2).toUpperCase())}</div>`
        }
      </div>
    </div>

    <div class="company-meta">
      <div class="company-address">
        <strong>Prime Wealthcare Solution IMF Pvt. Ltd.</strong><br />
        510/511, Shivalik Satyamev, Nr Vakil Saheb Bridge, Bopal<br />
        Support: info@primewealthcare.com
      </div>
      <div class="company-reg">
        Generated on: ${escapeHtml(generatedAt)}<br />
        IRDAI Reg No: IMF08261220240740
      </div>
    </div>

    <div class="doc-title-bar">
      <div class="doc-title">${escapeHtml(data.full_name)}</div>
      <div class="doc-plan-name">${escapeHtml(data.entityTitle)} • ${escapeHtml(safe(data.emp_code))} • ${escapeHtml(data.status)}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <label>Employee Code</label>
      <span>${escapeHtml(safe(data.emp_code))}</span>
    </div>
    <div class="info-box">
      <label>Department</label>
      <span>${escapeHtml(safe(data.department))}</span>
    </div>
    <div class="info-box">
      <label>Joining Date</label>
      <span>${escapeHtml(safe(data.joining_date))}</span>
    </div>
    <div class="info-box">
      <label>Onboarding</label>
      <span>Step ${data.step}/4 ${data.step_status ? `(${escapeHtml(data.step_status)})` : ""}</span>
    </div>
  </div>

  <div class="section">
    <div class="section-title">1. Personal &amp; Contact Information</div>
    <div class="detail-grid">
      <div><div class="field-label">Full Name</div><div class="field-value">${escapeHtml(data.full_name)}</div></div>
      <div><div class="field-label">Date of Birth</div><div class="field-value">${escapeHtml(safe(data.dob))}</div></div>
      <div><div class="field-label">Gender / Marital Status</div><div class="field-value">${escapeHtml(`${safe(data.gender)} / ${safe(data.marital_status)}`)}</div></div>
      <div><div class="field-label">Blood Group</div><div class="field-value">${escapeHtml(safe(data.blood_group))}</div></div>
      <div><div class="field-label">Office Mobile</div><div class="field-value">${escapeHtml(data.office_mobile ? `+91 ${data.office_mobile}` : "—")}</div></div>
      <div><div class="field-label">Personal Mobile</div><div class="field-value">${escapeHtml(data.initial_mobile ? `+91 ${data.initial_mobile}` : "—")}</div></div>
      <div><div class="field-label">Office Email</div><div class="field-value">${escapeHtml(safe(data.office_email))}</div></div>
      <div class="span-full"><div class="field-label">Personal Email</div><div class="field-value">${escapeHtml(safe(data.initial_email))}</div></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">2. Residential Address</div>
    <div class="detail-grid">
      <div><div class="field-label">Flat / Address</div><div class="field-value">${escapeHtml(safe(data.address))}</div></div>
      <div><div class="field-label">Area</div><div class="field-value">${escapeHtml(safe(data.area))}</div></div>
      <div><div class="field-label">Landmark</div><div class="field-value">${escapeHtml(safe(data.landmark))}</div></div>
      <div><div class="field-label">City</div><div class="field-value">${escapeHtml(safe(data.city))}</div></div>
      <div><div class="field-label">State</div><div class="field-value">${escapeHtml(safe(data.state))}</div></div>
      <div><div class="field-label">Pincode</div><div class="field-value">${escapeHtml(safe(data.pincode))}</div></div>
      <div class="span-full"><div class="field-label">Complete Address</div><div class="field-value">${escapeHtml(fullAddress)}</div></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">3. Employment &amp; Hierarchy Information</div>
    <div class="detail-grid">
      <div><div class="field-label">Reporting Head</div><div class="field-value">${escapeHtml(safe(data.reporting_head_name || data.reporting_head))}</div></div>
      ${
        data.supervisorLabel
          ? `<div><div class="field-label">${escapeHtml(data.supervisorLabel)}</div><div class="field-value">${escapeHtml(safe(data.supervisorValue))}</div></div>`
          : `<div><div class="field-label">Status</div><div class="field-value">${escapeHtml(data.status)}</div></div>`
      }
      <div><div class="field-label">Roles</div><div class="field-value">${escapeHtml(rolesText)}</div></div>
      <div class="span-full"><div class="field-label">Assigned Branches</div><div class="field-value">${escapeHtml(branchesText)}</div></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">4. KYC &amp; Document Details</div>
    <div class="detail-grid">
      <div><div class="field-label">Aadhaar Number</div><div class="field-value">${escapeHtml(safe(data.aadhar_no))}</div></div>
      <div><div class="field-label">PAN Number</div><div class="field-value">${escapeHtml(safe(data.pan_no))}</div></div>
      <div><div class="field-label">Driving Licence</div><div class="field-value">${escapeHtml(safe(data.driving_license_no))}</div></div>
      <div><div class="field-label">Passport Number</div><div class="field-value">${escapeHtml(safe(data.passport_no))}</div></div>
    </div>
    <div class="doc-grid">${docThumbHtml}</div>
  </div>

  <div class="section">
    <div class="section-title">5. Bank &amp; Settlement Details</div>
    <div class="detail-grid">
      <div><div class="field-label">Bank Name</div><div class="field-value">${escapeHtml(safe(data.bank_name))}</div></div>
      <div><div class="field-label">Branch Name</div><div class="field-value">${escapeHtml(safe(data.branch_name_bank))}</div></div>
      <div><div class="field-label">Account Number</div><div class="field-value">${escapeHtml(safe(data.account_number))}</div></div>
      <div><div class="field-label">IFSC Code</div><div class="field-value">${escapeHtml(safe(data.ifsc_code))}</div></div>
      <div><div class="field-label">MICR Number</div><div class="field-value">${escapeHtml(safe(data.micr_no))}</div></div>
      <div><div class="field-label">Cancel Cheque</div><div class="field-value">${data.documents.some((d) => d.label === "Cancel Cheque" && d.url) ? "Uploaded" : "Pending"}</div></div>
    </div>
  </div>

  <div class="sign-row">
    <div class="sign-box">
      <div class="sign-line">Employee Signature</div>
    </div>
    <div class="sign-box">
      <div class="sign-line">Authorized Signatory</div>
    </div>
  </div>

  <div class="footer">
    <span>Prime Wealthcare Solution IMF Pvt. Ltd. • Confidential Employee Dossier</span>
    <span>Ref: ${escapeHtml(docTitle)}</span>
  </div>
</div>
</body>
</html>`;

  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 450);
}

/**
 * Generates Prime Wealthcare Company Letterhead PDF for Leaders.
 */
export function downloadLeaderProfilePdf(item: LeaderItem): void {
  openCompanyLetterheadPdf({
    entityTitle: "Leader",
    full_name: item.full_name,
    first_name: item.first_name,
    middle_name: item.middle_name,
    last_name: item.last_name,
    emp_code: item.emp_code,
    status: item.status,
    step: item.step,
    step_status: item.step_status,
    department: item.department,
    joining_date: item.joining_date,
    reporting_head_name: item.reporting_head_name,
    reporting_head: item.reporting_head,
    roles: item.role_names,
    branches: item.branch_names,
    dob: item.dob,
    gender: item.gender ? item.gender.toUpperCase() : "—",
    marital_status: item.marital_status ? item.marital_status.toUpperCase() : "—",
    blood_group: item.blood_group,
    office_mobile: item.office_mobile,
    initial_mobile: item.initial_mobile,
    office_email: item.office_email,
    initial_email: item.initial_email,
    address: item.address,
    area: item.area,
    landmark: item.landmark,
    city: item.city,
    state: item.state,
    pincode: item.pincode,
    aadhar_no: item.aadhar_number,
    pan_no: item.pan_number,
    driving_license_no: item.driving_license,
    passport_no: item.passport_no,
    bank_name: item.bank_name,
    branch_name_bank: item.branch_name_bank,
    account_number: item.account_number,
    ifsc_code: item.ifsc_code,
    micr_no: item.micr_no,
    profile_photo_url: item.profile_photo_url,
    documents: [
      { label: "Profile Photo", url: item.profile_photo_url },
      { label: "Aadhaar Front", url: item.aadhar_front_url },
      { label: "Aadhaar Back", url: item.aadhar_back_url },
      { label: "PAN Card", url: item.pan_card_photo_url },
      { label: "Driving License", url: item.driving_license_photo_url },
      { label: "Passport Front", url: item.passport_front_url },
      { label: "Passport Back", url: item.passport_back_url },
      { label: "Cancel Cheque", url: item.cancel_cheque_url },
    ],
  });
}

/**
 * Generates Prime Wealthcare Company Letterhead PDF for Risk Manager, Sales Manager & Employee.
 */
export function downloadManagerProfilePdf(
  item: ManagerItem,
  entityTitle: "Risk Manager" | "Sales Manager" | "Employee"
): void {
  const supervisorLabel =
    item.leader_role === "SALES-MANAGER" || item.role_type === "SALES-MANAGER"
      ? "Sales Manager Name"
      : "Leader Name";
  const maritalLabel =
    item.marital_status === "M"
      ? "MARRIED"
      : item.marital_status === "U"
        ? "UNMARRIED"
        : "—";
  const genderLabel =
    item.gender === "M"
      ? "MALE"
      : item.gender === "F"
        ? "FEMALE"
        : item.gender === "O"
          ? "OTHER"
          : "—";

  openCompanyLetterheadPdf({
    entityTitle,
    full_name: item.full_name,
    first_name: item.first_name,
    middle_name: item.middle_name,
    last_name: item.last_name,
    emp_code: item.emp_code,
    status: item.status,
    step: item.step,
    step_status: item.step_status,
    department: item.department,
    joining_date: item.joining_date,
    reporting_head_name: item.reporting_head_name,
    reporting_head: item.reporting_head,
    supervisorLabel,
    supervisorValue: item.leader_name || item.leader_uuid,
    roles: item.role_names,
    branches: item.branch_names,
    dob: item.dob,
    gender: genderLabel,
    marital_status: maritalLabel,
    office_mobile: item.office_mobile,
    initial_mobile: item.initial_mobile,
    office_email: item.office_email,
    initial_email: item.initial_email,
    address: item.address,
    area: item.area,
    landmark: item.landmark,
    city: item.city_name || item.city,
    state: item.state_name || item.state,
    pincode: item.pincode,
    aadhar_no: item.aadhar_no,
    pan_no: item.pan_no,
    driving_license_no: item.driving_license_no,
    passport_no: item.passport_no,
    bank_name: item.bank_name,
    branch_name_bank: item.branch_name_bank,
    account_number: item.account_number,
    ifsc_code: item.ifsc_code,
    micr_no: item.micr_no,
    profile_photo_url: item.profile_photo_url,
    documents: [
      { label: "Profile Photo", url: item.profile_photo_url },
      { label: "Aadhaar Front", url: item.aadhar_front_url },
      { label: "Aadhaar Back", url: item.aadhar_back_url },
      { label: "PAN Card", url: item.pancard_url },
      { label: "Driving License", url: item.driving_license_url },
      { label: "Passport Front", url: item.passport_front_url },
      { label: "Passport Back", url: item.passport_back_url },
      { label: "Cancel Cheque", url: item.cancel_cheque_url },
    ],
  });
}
