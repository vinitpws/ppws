import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface CompetitionEmployee {
  uuid: string;
  rank: number;
  name: string;
  policies: number;
  target?: number;
  eligible: number;
  achieved: number;
  tickets: number;
  status: "qualified" | "progress";
}

export interface CompetitionData {
  id: string | number;
  name: string;
  code?: string;
  period: string;
  logos: string[];
  theme: "blue" | "teal";
  defaultExpanded?: boolean;
  targetPremium: number;
  qualifyThreshold: number;
  isLoading?: boolean;
  employees: CompetitionEmployee[];
}

interface LoadedPdfImage {
  dataUrl: string;
  format: "PNG" | "JPEG";
  width: number;
  height: number;
}

const PWS_COMPANY = {
  title: "PRIME WEALTHCARE SOLUTION",
  subtitle: "IMF PRIVATE LIMITED",
  addressLine:
    "510/511, Shivalik Satyamev, Nr Vakil Saheb Bridge, Bopal  •  Support: info@primewealthcare.com",
  regNo: "IRDAI Reg No: IMF08261220240740",
} as const;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image blob"));
      }
    };
    reader.onerror = () => reject(new Error("FileReader error"));
    reader.readAsDataURL(blob);
  });
}

function measureDataUrl(dataUrl: string): Promise<LoadedPdfImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width || 120;
        canvas.height = img.naturalHeight || img.height || 120;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const pngDataUrl = canvas.toDataURL("image/png");
        resolve({
          dataUrl: pngDataUrl,
          format: "PNG",
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function loadImageForPdf(url: string): Promise<LoadedPdfImage | null> {
  if (!url) return null;

  if (url.startsWith("data:image/")) {
    return measureDataUrl(url);
  }

  try {
    const response = await fetch(url, { mode: "cors", credentials: "omit" });
    if (response.ok) {
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      const measured = await measureDataUrl(dataUrl);
      if (measured) return measured;
    }
  } catch {
    // Fall back to Image crossOrigin load below
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    const timeout = window.setTimeout(() => resolve(null), 3500);

    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width || 120;
        canvas.height = img.naturalHeight || img.height || 120;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        resolve({
          dataUrl,
          format: "PNG",
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };

    img.src = url;
  });
}

function fitAspectRatio(
  srcW: number,
  srcH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  if (!srcW || !srcH) return { width: maxW, height: maxH };
  const ratio = Math.min(maxW / srcW, maxH / srcH);
  return {
    width: Math.max(1, srcW * ratio),
    height: Math.max(1, srcH * ratio),
  };
}

/**
 * Draws a balanced vector Bajaj General logo inside the right white logo box
 * when S3 CORS prevents direct canvas export of the remote company_logo image.
 */
function drawFallbackBajajBadge(
  doc: jsPDF,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  // Centered Bajaj General blue emblem + crisp dark-blue wordmark on white slot
  const emblemSize = 11.5;
  const groupW = 31;
  const startX = boxX + (boxW - groupW) / 2;
  const emblemY = boxY + (boxH - emblemSize) / 2;

  // Blue rounded emblem square
  doc.setFillColor(0, 87, 168);
  doc.roundedRect(startX, emblemY, emblemSize, emblemSize, 1.8, 1.8, "F");

  // Inner white stylized 'B' ring
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.45);
  doc.roundedRect(startX + 2.2, emblemY + 1.6, 7.1, 5.4, 1.1, 1.1, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(255, 255, 255);
  doc.text("B", startX + emblemSize / 2, emblemY + 5.7, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(3.1);
  doc.setTextColor(224, 242, 254);
  doc.text("GENERAL", startX + emblemSize / 2, emblemY + 9.8, {
    align: "center",
  });

  // Clean wordmark beside emblem
  const textX = startX + emblemSize + 2.6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 51, 141);
  doc.text("BAJAJ", textX, emblemY + 5.3);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.5);
  doc.setTextColor(0, 102, 178);
  doc.text("GENERAL", textX, emblemY + 9.3);
}

function formatInrPdf(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-IN")}`;
}

export async function exportCompetitionToPdf(
  competition: CompetitionData,
  filteredEmployees: CompetitionEmployee[]
): Promise<void> {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // 273mm
  const isBlue = competition.theme === "blue";
  const accentRgb: [number, number, number] = isBlue
    ? [0, 51, 141]
    : [13, 148, 136];
  const softHeaderRgb: [number, number, number] = isBlue
    ? [240, 246, 255]
    : [240, 253, 250];
  const borderBlueRgb: [number, number, number] = isBlue
    ? [191, 219, 254]
    : [153, 246, 228];

  const today = new Date();
  const dateStr = today
    .toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(",", "");

  const leftLogoUrl = competition.logos?.[0] || "/icons/prime_logo.png";
  const rightLogoUrl = competition.logos?.[1] || "/icons/BAJAJ.jpeg";

  const [leftLogo, initialRightLogo] = await Promise.all([
    loadImageForPdf(leftLogoUrl),
    loadImageForPdf(rightLogoUrl),
  ]);
  const rightLogo =
    initialRightLogo ||
    (rightLogoUrl !== "/icons/BAJAJ.jpeg"
      ? await loadImageForPdf("/icons/BAJAJ.jpeg")
      : null);

  const drawPageFrame = () => {
    // Crisp rectangular executive letterpad border + flush top accent band
    doc.setDrawColor(196, 216, 242);
    doc.setLineWidth(0.5);
    doc.rect(6, 5, pageWidth - 12, pageHeight - 10, "S");

    doc.setFillColor(...accentRgb);
    doc.rect(6, 5, pageWidth - 12, 2.2, "F");
  };

  drawPageFrame();

  // Letterpad Header Box
  const headerY = 10;
  const headerH = 26;
  doc.setFillColor(...softHeaderRgb);
  doc.setDrawColor(...borderBlueRgb);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, headerY, contentWidth, headerH, 2.2, 2.2, "FD");

  // Left Logo Slot (Prime Wealthcare)
  const logoSlotW = 38;
  const logoSlotH = 18.5;
  const leftSlotX = marginX + 4.5;
  const slotY = headerY + (headerH - logoSlotH) / 2;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(213, 227, 245);
  doc.setLineWidth(0.3);
  doc.roundedRect(leftSlotX, slotY, logoSlotW, logoSlotH, 1.8, 1.8, "FD");

  if (leftLogo) {
    const fitted = fitAspectRatio(
      leftLogo.width,
      leftLogo.height,
      logoSlotW - 7,
      logoSlotH - 4.5
    );
    doc.addImage(
      leftLogo.dataUrl,
      leftLogo.format,
      leftSlotX + (logoSlotW - fitted.width) / 2,
      slotY + (logoSlotH - fitted.height) / 2,
      fitted.width,
      fitted.height
    );
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(23, 63, 95);
    doc.text("PWS", leftSlotX + logoSlotW / 2, slotY + 11.2, {
      align: "center",
    });
  }

  // Right Logo Slot (Bajaj General Insurance)
  const isSquareRightLogo =
    Boolean(rightLogo) &&
    (rightLogo?.width || 1) / (rightLogo?.height || 1) < 1.3;
  const rightSlotW = isSquareRightLogo ? 22 : 38;
  const rightSlotX = marginX + contentWidth - rightSlotW - 4.5;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(213, 227, 245);
  doc.setLineWidth(0.3);
  doc.roundedRect(rightSlotX, slotY, rightSlotW, logoSlotH, 1.8, 1.8, "FD");

  if (rightLogo) {
    const fitted = fitAspectRatio(
      rightLogo.width,
      rightLogo.height,
      rightSlotW - (isSquareRightLogo ? 3.5 : 7),
      logoSlotH - (isSquareRightLogo ? 2.5 : 4.5)
    );
    doc.addImage(
      rightLogo.dataUrl,
      rightLogo.format,
      rightSlotX + (rightSlotW - fitted.width) / 2,
      slotY + (logoSlotH - fitted.height) / 2,
      fitted.width,
      fitted.height
    );
  } else {
    drawFallbackBajajBadge(doc, rightSlotX, slotY, rightSlotW, logoSlotH);
  }

  // Centered Prime Wealthcare Letterpad Identity
  const centerX = pageWidth / 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(23, 63, 95);
  doc.text(PWS_COMPANY.title, centerX, headerY + 7.2, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...accentRgb);
  doc.text(PWS_COMPANY.subtitle, centerX, headerY + 12.1, { align: "center" });

  // Hairline divider beneath company name
  doc.setDrawColor(...borderBlueRgb);
  doc.setLineWidth(0.25);
  doc.line(centerX - 58, headerY + 13.8, centerX + 58, headerY + 13.8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.3);
  doc.setTextColor(71, 85, 105);
  doc.text(PWS_COMPANY.addressLine, centerX, headerY + 18.2, {
    align: "center",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(30, 64, 175);
  doc.text(PWS_COMPANY.regNo, centerX, headerY + 22.6, { align: "center" });

  // Solid Branded Competition Title Bar
  const barY = headerY + headerH + 3.2;
  const barH = 10;
  doc.setFillColor(...accentRgb);
  doc.roundedRect(marginX, barY, contentWidth, barH, 1.8, 1.8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.8);
  doc.setTextColor(255, 255, 255);
  const barTitle = competition.code
    ? `${competition.name.toUpperCase()} (${competition.code})`
    : competition.name.toUpperCase();
  doc.text(barTitle, marginX + 5, barY + 6.4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(226, 238, 255);
  doc.text(
    `Tenure: ${competition.period}   |   Generated: ${dateStr}`,
    marginX + contentWidth - 5,
    barY + 6.4,
    { align: "right" }
  );

  // Executive KPI Summary Strip
  const allEmployees = competition.employees || [];
  const totalCount = allEmployees.length;
  const qualifiedCount = allEmployees.filter(
    (e) => e.status === "qualified"
  ).length;
  const totalPremium = allEmployees.reduce(
    (acc, e) => acc + (e.achieved || 0),
    0
  );
  const totalTickets = allEmployees.reduce(
    (acc, e) => acc + (e.tickets || 0),
    0
  );
  const progressTarget =
    competition.targetPremium || competition.qualifyThreshold || 1250000;
  const avgProgress =
    totalCount > 0
      ? Math.round(
          allEmployees.reduce(
            (acc, e) =>
              acc +
              Math.min(
                100,
                (e.achieved / (e.eligible || progressTarget || 1)) * 100
              ),
            0
          ) / totalCount
        )
      : 0;

  const kpiY = barY + barH + 3.2;
  const kpiH = 14.5;
  const kpiGap = 4;
  const kpiW = (contentWidth - kpiGap * 3) / 4;

  const kpis: Array<{
    label: string;
    value: string;
    sub: string;
    valueColor: [number, number, number];
    topBar: [number, number, number];
  }> = [
    {
      label: "QUALIFIED",
      value: `${qualifiedCount} / ${totalCount}`,
      sub: "Risk Managers Qualified",
      valueColor: [4, 120, 87],
      topBar: [16, 185, 129],
    },
    {
      label: "AVG. PROGRESS",
      value: `${avgProgress}%`,
      sub: "Average Milestone Progress",
      valueColor: [15, 23, 42],
      topBar: [2, 132, 199],
    },
    {
      label: "TOTAL PREMIUM",
      value: formatInrPdf(totalPremium),
      sub: `Rs. ${(totalPremium / 10000000).toFixed(2)} Cr Achieved`,
      valueColor: accentRgb,
      topBar: accentRgb,
    },
    {
      label: "TOTAL TICKETS",
      value: `${totalTickets}`,
      sub: "Earned Across Team",
      valueColor: [109, 40, 217],
      topBar: [124, 58, 237],
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(218, 227, 238);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, kpiY, kpiW, kpiH, 1.5, 1.5, "FD");

    // Clean inset horizontal accent bar near top
    doc.setFillColor(...kpi.topBar);
    doc.roundedRect(x + 3.5, kpiY + 2, 14, 1, 0.5, 0.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3.5, kpiY + 5.6);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.8);
    doc.setTextColor(...kpi.valueColor);
    doc.text(kpi.value, x + 3.5, kpiY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.1);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 3.5, kpiY + 13.1);
  });

  // Leaderboard Table — columns sum to exact contentWidth (273mm)
  const tableRows = filteredEmployees.map((emp) => {
    const targetAmt = emp.eligible || progressTarget || 1;
    const progress = Math.min(100, Math.round((emp.achieved / targetAmt) * 100));
    return [
      `${emp.rank}`,
      `${emp.name}`,
      `Rs. ${(targetAmt / 100000).toFixed(1)}L`,
      formatInrPdf(emp.achieved),
      `${progress}%`,
      `${emp.tickets}`,
      emp.status === "qualified" ? "Qualified" : "In Progress",
    ];
  });

  autoTable(doc, {
    startY: kpiY + kpiH + 4,
    tableWidth: contentWidth,
    margin: { top: 14, right: marginX, bottom: 16, left: marginX },
    head: [
      [
        "Rank",
        "Risk Manager Name",
        "Target",
        "Achieved",
        "Progress",
        "Tickets",
        "Status",
      ],
    ],
    body: tableRows,
    theme: "grid",
    headStyles: {
      fillColor: accentRgb,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      halign: "center",
      valign: "middle",
      cellPadding: { top: 3.2, right: 3, bottom: 3.2, left: 3 },
      lineColor: accentRgb,
    },
    bodyStyles: {
      fontSize: 8.2,
      textColor: [30, 41, 59],
      valign: "middle",
      minCellHeight: 11.5,
      cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 18 },
      1: { halign: "left", cellWidth: 86 },
      2: { halign: "center", cellWidth: 32 },
      3: { halign: "right", cellWidth: 42, fontStyle: "bold" },
      4: { halign: "center", cellWidth: 41 },
      5: { halign: "center", cellWidth: 22 },
      6: { halign: "center", cellWidth: 32 },
    },
    didParseCell(data) {
      if (data.section === "body") {
        const emp = filteredEmployees[data.row.index];
        if (!emp) return;

        if (emp.status === "qualified") {
          data.cell.styles.fillColor = [236, 253, 245];
        }

        // Custom-drawn columns get white/invisible default text so didDrawCell paints clean badges
        if (
          data.column.index === 0 ||
          data.column.index === 1 ||
          data.column.index === 4 ||
          data.column.index === 5 ||
          data.column.index === 6
        ) {
          data.cell.text = [""];
        }

        if (data.column.index === 3) {
          data.cell.styles.textColor = [15, 23, 42];
        }
      }
    },
    didDrawCell(data) {
      if (data.section !== "body") return;
      const emp = filteredEmployees[data.row.index];
      if (!emp) return;

      const { x, y, width, height } = data.cell;
      const midY = y + height / 2;

      // Col 0: Circular Rank Badge
      if (data.column.index === 0) {
        const cx = x + width / 2;
        const r = 3.6;
        let fill: [number, number, number] = [241, 245, 249];
        let text: [number, number, number] = [71, 85, 105];
        if (emp.rank === 1) {
          fill = [245, 158, 11];
          text = [255, 255, 255];
        } else if (emp.rank === 2) {
          fill = [148, 163, 184];
          text = [255, 255, 255];
        } else if (emp.rank === 3) {
          fill = [217, 119, 6];
          text = [255, 255, 255];
        }
        doc.setFillColor(...fill);
        doc.circle(cx, midY, r, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(...text);
        doc.text(`${emp.rank}`, cx, midY + 1, { align: "center" });
      }

      // Col 1: Risk Manager Name + Policies subtitle
      if (data.column.index === 1) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.4);
        doc.setTextColor(15, 23, 42);
        doc.text(emp.name, x + 3.5, midY - 0.8);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `${emp.policies} ${emp.policies === 1 ? "Policy" : "Policies"}`,
          x + 3.5,
          midY + 3.2
        );
      }

      // Col 4: Inline Progress Bar + %
      if (data.column.index === 4) {
        const targetAmt = emp.eligible || progressTarget || 1;
        const pct = Math.min(100, Math.round((emp.achieved / targetAmt) * 100));
        const barW = width - 16;
        const barX = x + 3.5;
        const barYCell = midY - 1.1;

        doc.setFillColor(226, 232, 240);
        doc.roundedRect(barX, barYCell, barW, 2.2, 1.1, 1.1, "F");

        const fillW = pct > 0 ? Math.max(2.2, (barW * pct) / 100) : 0;
        if (fillW > 0) {
          const barColor: [number, number, number] =
            pct >= 100
              ? [16, 185, 129]
              : pct >= 75
                ? [2, 132, 199]
                : pct >= 50
                  ? [217, 119, 6]
                  : [225, 29, 72];
          doc.setFillColor(...barColor);
          doc.roundedRect(barX, barYCell, fillW, 2.2, 1.1, 1.1, "F");
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.6);
        doc.setTextColor(51, 65, 85);
        doc.text(`${pct}%`, x + width - 3.5, midY + 1, { align: "right" });
      }

      // Col 5: Tickets Pill
      if (data.column.index === 5) {
        const pillW = 11;
        const pillH = 5.4;
        const pillX = x + (width - pillW) / 2;
        const pillY = midY - pillH / 2;
        const hasTickets = emp.tickets > 0;
        doc.setFillColor(
          ...(hasTickets
            ? ([243, 232, 255] as [number, number, number])
            : ([241, 245, 249] as [number, number, number]))
        );
        doc.roundedRect(pillX, pillY, pillW, pillH, 2.2, 2.2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(
          ...(hasTickets
            ? ([109, 40, 217] as [number, number, number])
            : ([100, 116, 139] as [number, number, number]))
        );
        doc.text(`${emp.tickets}`, x + width / 2, midY + 0.9, {
          align: "center",
        });
      }

      // Col 6: Status Pill
      if (data.column.index === 6) {
        const isQual = emp.status === "qualified";
        const pillW = 24;
        const pillH = 5.8;
        const pillX = x + (width - pillW) / 2;
        const pillY = midY - pillH / 2;

        doc.setFillColor(
          ...(isQual
            ? ([209, 250, 229] as [number, number, number])
            : ([254, 243, 199] as [number, number, number]))
        );
        doc.roundedRect(pillX, pillY, pillW, pillH, 2.5, 2.5, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(
          ...(isQual
            ? ([4, 120, 87] as [number, number, number])
            : ([180, 83, 9] as [number, number, number]))
        );
        doc.text(isQual ? "Qualified" : "In Progress", x + width / 2, midY + 0.9, {
          align: "center",
        });
      }
    },
  });

  // Page Footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    if (i > 1) {
      drawPageFrame();
    }
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 12.5, pageWidth - marginX, pageHeight - 12.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Prime Wealthcare Solution IMF Pvt. Ltd.  •  ${PWS_COMPANY.regNo}  •  ${competition.name.toUpperCase()}`,
      marginX,
      pageHeight - 8.2
    );
    doc.text(
      `Official Competition Dossier  •  Page ${i} of ${pageCount}`,
      pageWidth - marginX,
      pageHeight - 8.2,
      { align: "right" }
    );
  }

  const safeName = competition.name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_");
  const fileDate = today.toLocaleDateString("en-GB").replace(/\//g, "-");
  doc.save(`${safeName}_${fileDate}.pdf`);
}
