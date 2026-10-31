"use client";

import { useEffect, useRef, useState } from "react";
import type { FestEvent } from "@/types/event";
import { DAYS } from "@/lib/chapters";
import { Button } from "@/components/ui/Button";
import { Close } from "@/components/ui/Icons";

/**
 * Details dialog. It stays mounted once used so the close transition can play;
 * `event` being null just flips it to its hidden state.
 */
export function EventModal({ event, onClose }: { event: FestEvent | null; onClose: () => void }) {
  const [last, setLast] = useState<FestEvent | null>(event);
  if (event && event !== last) setLast(event);
  const open = !!event;
  const shown = event ?? last;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!shown) return null;
  const day = DAYS[shown.day - 1];

  const rows: [string, string | undefined][] = [
    ["Date", shown.date ?? day.date],
    ["Time", shown.time],
    ["Venue", shown.venue],
    ["Organised by", shown.clubs?.join(", ")],
    ["Category", shown.category],
  ];

  return (
    <div
      data-open={open}
      aria-hidden={!open}
      onClick={onClose}
      className="modal-backdrop fixed inset-0 z-[70] flex items-end justify-center bg-ink/80 p-0 backdrop-blur-sm sm:items-center sm:p-8"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={shown.name}
        onClick={(e) => e.stopPropagation()}
        className="modal-panel relative max-h-[88svh] w-full max-w-2xl overflow-y-auto overscroll-contain border-t-4 bg-[#0b0810] p-7 sm:border-l-4 sm:border-t-0 sm:p-12"
        style={{ borderColor: day.accent }}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          tabIndex={open ? 0 : -1}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center text-bone/70 transition-colors hover:text-bone"
        >
          <Close width={22} height={22} />
        </button>

        <p className="label" style={{ color: day.accent }}>
          Day {day.numeral} · {day.title}
        </p>
        <h3 className="font-display fr-sharp mt-4 text-[clamp(1.9rem,5vw,3.2rem)] font-semibold leading-[1.02]">
          {shown.name}
        </h3>

        {shown.description && (
          <p className="mt-6 whitespace-pre-line leading-relaxed text-bone/80">{shown.description}</p>
        )}

        <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-t border-bone/15 pt-6 text-sm">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="label text-[0.65rem] text-bone/45">{k}</dt>
                <dd className="text-bone/90">{v}</dd>
              </div>
            ))}
        </dl>

        <div className="mt-9">
          {shown.registrationUrl ? (
            <Button href={shown.registrationUrl} external accent={day.accent}>
              Register for this event
            </Button>
          ) : (
            <p className="label text-[0.68rem] text-bone/50">Registration link not announced yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
