import type { FestEvent } from "@/types/event";

/**
 * STAND-IN DATA. The events spreadsheet is not publicly readable (HTTP 401),
 * so no real event information is available yet. These rows carry no invented
 * names, descriptions, venues or categories; they only exercise the layout.
 *
 * To replace them: set the sheet to "Anyone with the link → Viewer" (or set
 * EVENTS_SHEET_CSV_URL to a published-CSV URL). `getEvents()` then switches to
 * the live sheet automatically and this file is no longer used.
 */
export const placeholderEvents: FestEvent[] = ([1, 2, 3] as const).flatMap((day) =>
  [1, 2, 3].map((n) => ({
    id: `placeholder-${day}-${n}`,
    name: `Event slot ${String(n).padStart(2, "0")}`,
    day,
    category: "TBA",
    description: "Details will appear once the schedule is connected.",
    placeholder: true,
  })),
);
