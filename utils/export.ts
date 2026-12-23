import { toast } from "sonner";

/**
 * Exports tabular rows to a UTF-8 BOM CSV file compatible with Excel.
 */
export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
  successMessage = "Exported to Excel CSV."
): void {
  if (rows.length === 0) {
    toast.info("No records available to export.");
    return;
  }

  const escapeCsv = (val: string | number | null | undefined) =>
    `"${String(val ?? "").replace(/"/g, '""')}"`;

  const csvLines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) => r.map(escapeCsv).join(",")),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  toast.success(successMessage);
}

export interface PrintReportSummaryItem {
  label: string;
  value: string | number;
}

export interface PrintReportOptions {
  title: string;
  heading: string;
  subtitle: string;
  headers: string[];
  bodyRowsHtml: string;
  hasRows: boolean;
  orientation?: "portrait" | "landscape";
  summaryItems?: PrintReportSummaryItem[];
  footerNote?: string;
}

function escapePrintHtml(value: string | number | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Opens a printable report window styled with the Prime Wealthcare Solution letterhead.
 */
export function openPrintReportWindow(options: PrintReportOptions): void {
  if (!options.hasRows) {
    toast.info("No records available to export.");
    return;
  }

  const printWin = window.open("", "_blank", "width=1120,height=820");
  if (!printWin) {
    toast.error("Please allow pop-ups to export PDF.");
    return;
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const primeLogo = `${origin}/icons/prime_logo.png`;
  const orientation = options.orientation === "landscape" ? "landscape" : "portrait";
  const now = new Date();
  const generatedDate = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const generatedTime = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const cleanHeading = options.heading
    .replace(/^Prime Wealth\s*Care\s*[—–-]\s*/i, "")
    .trim();

  const thHtml = options.headers
    .map((h) => `<th>${escapePrintHtml(h)}</th>`)
    .join("");

  const summaryHtml =
    options.summaryItems && options.summaryItems.length > 0
      ? `<div class="summary-strip" style="grid-template-columns: repeat(${Math.min(options.summaryItems.length, 4)}, 1fr);">
          ${options.summaryItems
            .map(
              (item) => `
            <div class="summary-card">
              <div class="summary-label">${escapePrintHtml(item.label)}</div>
              <div class="summary-value">${escapePrintHtml(item.value)}</div>
            </div>`
            )
            .join("")}
        </div>`
      : "";

  const footerNote =
    options.footerNote ||
    "System-generated report for internal & advisory reference • Confidential";

  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>${escapePrintHtml(options.title)}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
      :root {
        --navy: #173F5F;
        --teal: #176B64;
        --teal-soft: #F0FDFA;
        --blue-soft: #EAF3FA;
        --border: #CBD5E1;
        --border-light: #E2E8F0;
        --text-main: #1E293B;
        --text-muted: #64748B;
      }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        font-family: 'Poppins', 'Segoe UI', Arial, sans-serif;
        background: #E2E8F0;
        color: var(--text-main);
        font-size: 8.5pt;
        line-height: 1.4;
        padding: 16px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .no-print {
        max-width: ${orientation === "landscape" ? "297mm" : "210mm"};
        margin: 0 auto 12px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .action-btn {
        border: 0;
        border-radius: 6px;
        padding: 8px 14px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .btn-print { background: var(--teal); color: #FFFFFF; }
      .btn-close { background: #FFFFFF; color: var(--navy); border: 1px solid var(--border); }
      .sheet {
        max-width: ${orientation === "landscape" ? "297mm" : "210mm"};
        margin: 0 auto;
        background: #FFFFFF;
        padding: 18px 20px;
        border-radius: 8px;
        border: 1px solid var(--border);
        box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.12);
      }
      .letterhead {
        background: linear-gradient(135deg, var(--teal-soft) 0%, var(--blue-soft) 100%);
        border: 1px solid #BFDBFE;
        border-top: 4px solid var(--teal);
        border-radius: 8px;
        padding: 12px 16px;
        margin-bottom: 12px;
      }
      .lh-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding-bottom: 9px;
        border-bottom: 1.5px solid var(--teal);
      }
      .lh-brand-left {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      .lh-logo {
        height: 58px;
        width: auto;
        max-width: 110px;
        object-fit: contain;
        display: block;
        flex-shrink: 0;
      }
      .lh-company {
        line-height: 1.2;
      }
      .lh-company-name {
        font-size: 13pt;
        font-weight: 700;
        color: var(--navy);
        letter-spacing: 1px;
        text-transform: uppercase;
      }
      .lh-company-sub {
        font-size: 7.5pt;
        font-weight: 700;
        color: var(--teal);
        letter-spacing: 2.6px;
        text-transform: uppercase;
        margin-top: 2px;
      }
      .lh-company-tag {
        font-size: 7pt;
        color: var(--text-muted);
        margin-top: 2px;
      }
      .lh-reg-box {
        text-align: right;
        font-size: 7.2pt;
        color: var(--text-main);
        background: rgba(255, 255, 255, 0.85);
        border: 1px solid #CBD5E1;
        border-radius: 6px;
        padding: 6px 10px;
        line-height: 1.45;
        flex-shrink: 0;
      }
      .lh-reg-box strong { color: var(--navy); }
      .lh-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-top: 7px;
        font-size: 7.2pt;
        color: var(--text-muted);
      }
      .report-bar {
        background: linear-gradient(90deg, var(--navy) 0%, var(--teal) 100%);
        color: #FFFFFF;
        padding: 8px 14px;
        border-radius: 6px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      .report-title {
        font-size: 11pt;
        font-weight: 700;
        letter-spacing: 0.3px;
      }
      .report-sub {
        font-size: 7.3pt;
        font-weight: 500;
        background: rgba(255, 255, 255, 0.16);
        padding: 3px 10px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .summary-strip {
        display: grid;
        gap: 8px;
        margin-bottom: 12px;
      }
      .summary-card {
        background: #F8FAFC;
        border: 1px solid var(--border-light);
        border-left: 3px solid var(--teal);
        border-radius: 6px;
        padding: 7px 10px;
      }
      .summary-label {
        font-size: 6.8pt;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--text-muted);
      }
      .summary-value {
        font-size: 10pt;
        font-weight: 700;
        color: var(--navy);
        margin-top: 1px;
      }
      .table-wrap {
        border: 1px solid var(--border);
        border-radius: 6px;
        overflow: hidden;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 7.8pt;
      }
      thead { display: table-header-group; }
      tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      th {
        background: var(--navy);
        color: #FFFFFF;
        text-align: left;
        padding: 7px 7px;
        font-size: 7pt;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.35px;
        border-bottom: 2px solid var(--teal);
        border-right: 1px solid rgba(255, 255, 255, 0.12);
        white-space: nowrap;
      }
      th:last-child { border-right: none; }
      td {
        padding: 6px 7px;
        border-bottom: 1px solid var(--border-light);
        border-right: 1px solid #F1F5F9;
        vertical-align: middle;
        color: var(--text-main);
      }
      td:last-child { border-right: none; }
      tbody tr:nth-child(even) td { background: #F8FAFC; }
      tbody tr:last-child td { border-bottom: none; }
      .nowrap { white-space: nowrap; }
      .text-right { text-align: right; }
      .text-center { text-align: center; }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 7.4pt;
      }
      .break-email {
        overflow-wrap: anywhere;
        word-break: break-word;
      }
      .muted { color: var(--text-muted); font-size: 7.2pt; }
      .badge {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 6.8pt;
        font-weight: 700;
        letter-spacing: 0.25px;
        white-space: nowrap;
      }
      .badge-bajaj {
        background: #DBEAFE;
        color: #1E40AF;
        border: 1px solid #BFDBFE;
      }
      .badge-gc {
        background: #FEE2E2;
        color: #991B1B;
        border: 1px solid #FECACA;
      }
      .badge-teal {
        background: #CCFBF1;
        color: #115E59;
        border: 1px solid #99F6E4;
      }
      .badge-success {
        background: #DCFCE7;
        color: #166534;
        border: 1px solid #BBF7D0;
      }
      .badge-error {
        background: #FEE2E2;
        color: #991B1B;
        border: 1px solid #FECACA;
      }
      .badge-warning {
        background: #FEF3C7;
        color: #92400E;
        border: 1px solid #FDE68A;
      }
      .report-footer {
        margin-top: 12px;
        padding-top: 8px;
        border-top: 1px solid var(--border);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        font-size: 7pt;
        color: var(--text-muted);
      }
      @media print {
        @page {
          size: A4 ${orientation};
          margin: 9mm 8mm;
        }
        body {
          background: #FFFFFF;
          padding: 0;
        }
        .no-print { display: none !important; }
        .sheet {
          max-width: 100%;
          width: 100%;
          padding: 0;
          border: none;
          border-radius: 0;
          box-shadow: none;
        }
        .table-wrap {
          border-radius: 0;
          overflow: visible;
        }
      }
    </style>
  </head>
  <body>
    <div class="no-print">
      <button type="button" class="action-btn btn-close" onclick="window.close()">Close</button>
      <button type="button" class="action-btn btn-print" onclick="window.print()">Print / Save PDF</button>
    </div>

    <div class="sheet">
      <div class="letterhead">
        <div class="lh-top">
          <div class="lh-brand-left">
            <img src="${escapePrintHtml(primeLogo)}" alt="Prime Wealthcare Solution" class="lh-logo" onerror="this.style.display='none'" />
            <div class="lh-company">
              <div class="lh-company-name">Prime Wealthcare Solution</div>
              <div class="lh-company-sub">IMF Private Limited</div>
              <div class="lh-company-tag">Insurance &amp; Wealth Management Advisory</div>
            </div>
          </div>
          <div class="lh-reg-box">
            <div><strong>IRDAI Reg No:</strong> IMF08261220240740</div>
            <div><strong>Generated:</strong> ${escapePrintHtml(generatedDate)} • ${escapePrintHtml(generatedTime)}</div>
          </div>
        </div>
        <div class="lh-meta">
          <span><strong>Office:</strong> 510/511, Shivalik Satyamev, Nr Vakil Saheb Bridge, Bopal, Ahmedabad</span>
          <span><strong>Support:</strong> info@primewealthcare.com</span>
        </div>
      </div>

      <div class="report-bar">
        <div class="report-title">${escapePrintHtml(cleanHeading || options.heading)}</div>
        <div class="report-sub">${escapePrintHtml(options.subtitle)}</div>
      </div>

      ${summaryHtml}

      <div class="table-wrap">
        <table>
          <thead><tr>${thHtml}</tr></thead>
          <tbody>${options.bodyRowsHtml}</tbody>
        </table>
      </div>

      <div class="report-footer">
        <span>&copy; ${now.getFullYear()} Prime Wealthcare Solution IMF Pvt. Ltd. &bull; IRDAI Reg No: IMF08261220240740</span>
        <span>${escapePrintHtml(footerNote)}</span>
      </div>
    </div>
  </body>
</html>`;

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();

  const imgs = Array.from(printWin.document.images);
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
      new Promise<void>((resolve) => setTimeout(resolve, 2000)),
    ]).then(() => {
      setTimeout(() => {
        printWin.focus();
        printWin.print();
      }, 250);
    });
  };

  printWin.onload = triggerPrint;
  if (printWin.document.readyState === "complete") {
    triggerPrint();
  }
}
