import type { jsPDF } from "jspdf";
import type { Quotation } from "@/quotation/buildQuotation";
import { buildPdfModel } from "@/quotation/buildPdf";

type Rgb = [number, number, number];

// The app's blue and white palette
const PRIMARY: Rgb = [37, 99, 235]; // #2563eb
const DARK: Rgb = [15, 23, 42]; // #0f172a
const MUTED: Rgb = [100, 116, 139]; // #64748b
const LINE: Rgb = [219, 234, 254]; // #dbeafe
const HEAD_BG: Rgb = [239, 246, 255]; // #eff6ff

const MARGIN = 18; // mm
const PAGE_WIDTH = 210; // A4, mm

export async function createQuotationPdf(
  quotation: Quotation,
): Promise<{ doc: jsPDF; filename: string }> {
  const [{ jsPDF: JsPdf }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const model = buildPdfModel(quotation);
  const doc = new JsPdf({ unit: "mm", format: "a4" });
  const right = PAGE_WIDTH - MARGIN;

  doc.setProperties({
    title: `PCraft Quotation ${model.reference}`,
    subject: "PC build quotation",
    creator: "PCraft",
  });

  // Header: wordmark on the left, reference and date on the right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...PRIMARY);
  doc.text("PCraft", MARGIN, 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text("PC build quotation", MARGIN, 30);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text(`Ref ${model.reference}`, right, 22, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(model.dateLabel, right, 28, { align: "right" });

  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, 36, right, 36);

  // Itemized table
  autoTable(doc, {
    startY: 44,
    margin: { left: MARGIN, right: MARGIN },
    theme: "plain",
    head: [model.head],
    body: model.body,
    foot: [
      [
        { content: "Total", colSpan: 3, styles: { halign: "right" } },
        { content: model.totalValue, styles: { halign: "right" } },
      ],
    ],
    showFoot: "lastPage",
    styles: {
      font: "helvetica",
      fontSize: 9,
      textColor: DARK,
      cellPadding: { top: 3.4, bottom: 3.4, left: 2.5, right: 2.5 },
      valign: "middle",
    },
    headStyles: {
      fillColor: HEAD_BG,
      textColor: PRIMARY,
      fontStyle: "bold",
      fontSize: 8,
    },
    footStyles: {
      fillColor: [255, 255, 255],
      textColor: DARK,
      fontStyle: "bold",
      fontSize: 12,
    },
    columnStyles: {
      0: { cellWidth: 28, textColor: MUTED, fontSize: 8 },
      1: { cellWidth: 66, fontStyle: "bold" },
      2: { textColor: MUTED },
      3: { cellWidth: 30, halign: "right", fontStyle: "bold" },
    },
    // The Price column is right-aligned, so its header should be too
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 3) {
        data.cell.styles.halign = "right";
      }
    },
    // Thin rule under each body row, a stronger rule above the total
    didDrawCell: (data) => {
      const { cell, section } = data;
      if (section === "body") {
        doc.setDrawColor(...LINE);
        doc.setLineWidth(0.25);
        doc.line(
          cell.x,
          cell.y + cell.height,
          cell.x + cell.width,
          cell.y + cell.height,
        );
      } else if (section === "foot") {
        doc.setDrawColor(...PRIMARY);
        doc.setLineWidth(0.5);
        doc.line(cell.x, cell.y, cell.x + cell.width, cell.y);
      }
    },
  });

  const tableEnd = (doc as jsPDF & { lastAutoTable: { finalY: number } })
    .lastAutoTable.finalY;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...DARK);
  doc.text(model.powerLine, MARGIN, tableEnd + 10);

  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(model.disclaimer, MARGIN, tableEnd + 16);

  return { doc, filename: model.filename };
}

/** Builds the PDF and starts the browser download. */
export async function downloadQuotationPdf(
  quotation: Quotation,
): Promise<void> {
  const { doc, filename } = await createQuotationPdf(quotation);
  doc.save(filename);
}
