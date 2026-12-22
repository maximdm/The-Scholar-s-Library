"use client";

/** Triggers the browser print flow for the worksheet (screen chrome hides in print CSS). */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary no-print">
      Print worksheet
    </button>
  );
}
