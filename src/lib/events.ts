import { cacheLife } from "next/cache";
import { events as localEvents } from "@/data/events";
import { placeholderEvents } from "@/data/events.placeholder";
import { parseEventsCsv } from "@/lib/events-parse";
import type { EventsPayload } from "@/types/event";

/**
 * The organiser-supplied list in `src/data/events.ts` is the source of truth.
 * Setting EVENTS_SHEET_CSV_URL (a CSV export of a shared sheet) overrides it;
 * if that fetch fails the local list is used, never invented data.
 */
export async function getEvents(): Promise<EventsPayload> {
  "use cache";
  cacheLife("minutes");

  const url = process.env.EVENTS_SHEET_CSV_URL;
  if (!url) return { events: localEvents, source: "local" };

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`sheet responded ${res.status}`);
    const text = await res.text();
    if (text.trimStart().startsWith("<")) throw new Error("sheet returned HTML, not CSV");
    const events = parseEventsCsv(text);
    if (events.length === 0) throw new Error("no usable rows");
    return { events, source: "sheet" };
  } catch (err) {
    console.warn(`[events] sheet unavailable, using local list: ${(err as Error).message}`);
    return localEvents.length ? { events: localEvents, source: "local" } : { events: placeholderEvents, source: "placeholder" };
  }
}
