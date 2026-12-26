"use client";
import { useState } from "react";
import { jpegsToPdf } from "@/lib/pdf";

const SCALE = 2.5; // 240 dpi on A4: sharp in print, about 0.3 MB a page

/** The sheets on this page as one PDF file. */
async function makePdf(name: string, onPage: (n: number, total: number) => void) {
  const { default: html2canvas } = await import("html2canvas-pro");
  await document.fonts.ready;
  const sheets = [...document.querySelectorAll<HTMLElement>(".print-page")];
  const pages = [];
  for (const [i, sheet] of sheets.entries()) {
    onPage(i + 1, sheets.length);
    const canvas = await html2canvas(sheet, {
      scale: SCALE,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: 1200, // the full-size sheet, also from a phone (which shows it scaled down)
      ignoreElements: (el) => el.classList.contains("print-hide") || (el !== sheet && el.classList.contains("print-page")),
      onclone: (_, el) => {
        el.style.boxShadow = "none";
      },
    });
    drawColumnRules(canvas, sheet);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    if (!blob) throw new Error("Gambar halaman gagal dibuat");
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
    canvas.width = canvas.height = 0; // phones have little canvas memory: free it before the next page
  }
  return new File([jpegsToPdf(pages)], `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "Setlist"}.pdf`, { type: "application/pdf" });
}

/** html2canvas does not draw the line between text columns. */
function drawColumnRules(canvas: HTMLCanvasElement, sheet: HTMLElement) {
  const body = sheet.querySelector<HTMLElement>(".print-body");
  const cols = Number(body?.style.columnCount || 1), ctx = canvas.getContext("2d");
  if (!body || !ctx || cols < 2) return;
  const gap = parseFloat(getComputedStyle(body).columnGap), width = (body.clientWidth - gap * (cols - 1)) / cols;
  const k = canvas.width / sheet.offsetWidth, left = body.offsetLeft, top = body.offsetTop; // the sheet is positioned, so both count from its corner
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#ddd";
  for (let c = 1; c < cols; c++) ctx.fillRect((left + c * width + (c - 0.5) * gap) * k, top * k, k, body.clientHeight * k);
}

/**
 * Phones: the PDF file itself goes to the share sheet (WhatsApp and others). Computers: WhatsApp Web
 * cannot be handed a file by a link, so the PDF is downloaded, ready to drop into a chat.
 * stamp: changes whenever the sheets do, so a finished file is never an old one.
 */
export function SendPdf({ name, stamp }: { name: string; stamp: string }) {
  const [step, setStep] = useState<string | null>(null);
  const [ready, setReady] = useState<{ stamp: string; file: File; saved?: boolean } | null>(null);
  const [error, setError] = useState("");
  const done = ready?.stamp === stamp ? ready : null;

  const send = async (file: File) => {
    try {
      await navigator.share({ files: [file] });
      setReady(null);
    } catch (e) {
      // too long after the tap (many songs): the browser wants a fresh tap, so the button offers the finished file
      if ((e as Error).name !== "AbortError") setReady({ stamp, file });
    }
  };
  const start = async () => {
    setError("");
    if (done && !done.saved) return send(done.file);
    setStep("Menyiapkan…");
    try {
      const file = done?.file ?? (await makePdf(name, (n, total) => setStep(`Halaman ${n}/${total}…`)));
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await send(file);
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
        setReady({ stamp, file, saved: true });
      }
    } catch {
      setError("PDF gagal dibuat. Coba lagi, atau pakai Cetak lalu Simpan sebagai PDF.");
    }
    setStep(null);
  };

  return (
    <>
      <button type="button" onClick={start} disabled={!!step} className="btn btn-primary h-10 tabular-nums max-sm:px-4" aria-live="polite">
        {step ?? (done && !done.saved ? "PDF siap, kirim" : "Kirim PDF")}
      </button>
      {(error || done?.saved) && (
        <p className={`order-2 w-full text-sm ${error ? "text-hot" : "text-muted"}`} role="status">
          {error || (
            <>
              <b className="text-ink">{done!.file.name}</b> sudah diunduh. Buka <a href="https://web.whatsapp.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-accent hover:underline">WhatsApp Web</a>, lalu seret filenya ke chat.
            </>
          )}
        </p>
      )}
    </>
  );
}
