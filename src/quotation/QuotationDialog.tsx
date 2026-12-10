import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPrice } from "@/formatPrice";
import type { Quotation } from "@/quotation/buildQuotation";
import {
  formatQuotationDate,
  quotationToText,
} from "@/quotation/quotationText";

interface QuotationDialogProps {
  quotation: Quotation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Builds and downloads the PDF. The button is hidden when this is not passed. */
  onDownloadPdf?: () => void | Promise<void>;
}

type CopyState = "idle" | "copied" | "error";
type PdfState = "idle" | "working" | "error";

export function QuotationDialog({
  quotation,
  open,
  onOpenChange,
  onDownloadPdf,
}: QuotationDialogProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [pdfState, setPdfState] = useState<PdfState>("idle");
  const timer = useRef<number | undefined>(undefined);

  // Clear the "Copied" reset timer if the dialog unmounts
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const text = useMemo(
    () => (quotation ? quotationToText(quotation) : ""),
    [quotation],
  );

  if (!quotation) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopyState("idle"), 2000);
  }

  async function downloadPdf() {
    setPdfState("working");
    try {
      await onDownloadPdf?.();
      setPdfState("idle");
    } catch {
      setPdfState("error");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="px-5 pt-5 pr-14 sm:px-8 sm:pt-8">
          <p className="text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
            Quotation
          </p>
          <DialogTitle className="font-display text-2xl font-extrabold tracking-tight">
            Your PC build
          </DialogTitle>
          <DialogDescription>
            Ref {quotation.reference} ·{" "}
            {formatQuotationDate(quotation.issuedAt)}
          </DialogDescription>
        </DialogHeader>

        {/* Scrolls on small screens; the footer below stays in view */}
        <div className="overflow-y-auto px-5 py-4 sm:px-8">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Itemized quotation</caption>
            <thead>
              <tr className="text-[10px] tracking-widest text-muted-foreground uppercase">
                <th scope="col" className="pb-2 font-medium">
                  Part
                </th>
                <th scope="col" className="pb-2 text-right font-medium">
                  Price
                </th>
              </tr>
            </thead>
            <tbody>
              {quotation.lines.map((line) => (
                <tr
                  key={line.category}
                  className="border-t border-border align-top"
                >
                  <td className="py-3 pr-4">
                    <span className="block text-[10px] tracking-widest text-muted-foreground uppercase">
                      {line.label}
                    </span>
                    <span className="block font-medium text-foreground">
                      {line.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {line.specs}
                    </span>
                  </td>
                  <td className="py-3 text-right font-medium whitespace-nowrap tabular-nums">
                    {line.owned ? (
                      <span className="text-xs tracking-widest text-muted-foreground uppercase">
                        Owned
                      </span>
                    ) : (
                      formatPrice(line.price)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border">
                <th
                  scope="row"
                  className="pt-4 text-sm font-semibold text-foreground"
                >
                  Total
                </th>
                <td className="pt-4 text-right font-display text-2xl font-extrabold tracking-tight whitespace-nowrap tabular-nums">
                  {formatPrice(quotation.total)}
                </td>
              </tr>
            </tfoot>
          </table>

          <p className="mt-4 text-xs text-muted-foreground">
            Estimated power {quotation.totalWatts} W · Recommended PSU{" "}
            {quotation.recommendedPsuWatts} W or more
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Prices are estimates for reference only. This is a quotation, not a
            purchase.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-8">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Back to editing
          </Button>
          {onDownloadPdf && (
            <Button
              variant="outline"
              onClick={downloadPdf}
              disabled={pdfState === "working"}
              className="gap-2"
            >
              <Download className="size-4" aria-hidden="true" />
              {pdfState === "working"
                ? "Preparing PDF..."
                : pdfState === "error"
                  ? "Couldn't create PDF, try again"
                  : "Download PDF"}
            </Button>
          )}
          <Button onClick={copy} className="gap-2">
            {copyState === "copied" ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {copyState === "copied"
              ? "Copied"
              : copyState === "error"
                ? "Couldn't copy"
                : "Copy quotation"}
          </Button>
          <span className="sr-only" role="status" aria-live="polite">
            {copyState === "copied" ? "Quotation copied to clipboard" : ""}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
