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

/**
 * Opens a printable report window styled in the Prime Wealth Care theme.
 */
export function openPrintReportWindow(options: {
  title: string;
  heading: string;
  subtitle: string;
  headers: string[];
  bodyRowsHtml: string;
  hasRows: boolean;
}): void {
  if (!options.hasRows) {
    toast.info("No records available to export.");
    return;
  }

  const printWin = window.open("", "_blank", "width=1100,height=780");
  if (!printWin) {
    toast.error("Please allow pop-ups to export PDF.");
    return;
  }

  const thHtml = options.headers.map((h) => `<th>${h}</th>`).join("");

  printWin.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${options.title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #173F5F; }
          h1 { margin: 0 0 6px; font-size: 20px; color: #176B64; }
          p { margin: 0 0 16px; font-size: 12px; color: #64748B; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #EAF3FA; color: #173F5F; text-align: left; padding: 8px; border: 1px solid #CBD5E1; }
          td { padding: 8px; border: 1px solid #E2E8F0; vertical-align: top; }
        </style>
      </head>
      <body>
        <h1>${options.heading}</h1>
        <p>${options.subtitle}</p>
        <table>
          <thead><tr>${thHtml}</tr></thead>
          <tbody>${options.bodyRowsHtml}</tbody>
        </table>
      </body>
    </html>
  `);
  printWin.document.close();
  printWin.focus();
  printWin.print();
}
