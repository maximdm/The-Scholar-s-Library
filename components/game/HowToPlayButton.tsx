"use client";

import { useState } from "react";
import { TutorialDialog } from "./TutorialDialog";

/** Reopens the onboarding dialog after the first run. */
export function HowToPlayButton({ className = "btn-secondary" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        How to play
      </button>
      {open && <TutorialDialog onClose={() => setOpen(false)} />}
    </>
  );
}
