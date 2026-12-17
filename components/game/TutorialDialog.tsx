"use client";

import { useEffect, useRef, useState } from "react";
import { markTutorialSeen } from "@/lib/onboarding/storage";

const STEPS = [
  {
    title: "A shelf of voices",
    body: "Most rounds show a real line from the library: read it, then choose the thinker who said it. Some rounds ask about the thinkers themselves, such as their school or era.",
  },
  {
    title: "Two kinds of help",
    body: "50/50 removes two wrong answers. Hint reveals one true fact about the answer, such as its era or school. Both spend a hint token.",
  },
  {
    title: "The final trial",
    body: "After the quiz comes a short puzzle. Solve it to earn this scenario's picture card and a title for your cabinet.",
  },
  {
    title: "Every line has a source",
    body: "After you answer, the reveal shows the source and any caveat. The Atlas holds the long-form articles behind the quotes.",
  },
];

/** First-run onboarding. Native <dialog> gives focus trapping and Escape for free. */
export function TutorialDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closed = useRef(false);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
      }
    } else {
      dialog.setAttribute("open", "");
    }
    return () => {
      try {
        if (dialog.open) dialog.close();
      } catch {
        // jsdom without dialog support: the element unmounts anyway.
      }
    };
  }, []);

  function finish() {
    if (closed.current) return;
    closed.current = true;
    markTutorialSeen();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={finish}
      onCancel={finish}
      aria-labelledby="tutorial-title"
      className="m-auto w-[min(92vw,32rem)] rounded-lg bg-desk p-0 text-parchment outline outline-1 outline-outline-quiet backdrop:bg-parchment/50"
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">
            How to play · {step + 1} / {STEPS.length}
          </p>
          <button
            type="button"
            onClick={finish}
            className="font-label text-xs text-outline hover:text-gold"
          >
            Skip
          </button>
        </div>
        <h2 id="tutorial-title" className="font-headline text-2xl">
          {current.title}
        </h2>
        <p className="font-body text-sm leading-relaxed text-faded">{current.body}</p>
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setStep((value) => Math.max(0, value - 1))}
            disabled={step === 0}
            className="btn-secondary px-4 py-2 text-xs disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => (last ? finish() : setStep((value) => value + 1))}
            className="btn-primary px-4 py-2 text-xs"
          >
            {last ? "Start playing" : "Next"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
