import { cacheLife } from "next/cache";
import { placeholderEvents } from "@/data/events.placeholder";
import { parseEventsCsv } from "@/lib/events-parse";
import type { EventsPayload } from "@/types/event";

const SHEET_ID = "1Ec-Vm9DbWcCjeOmwJKrl1F3z8XUxdcYeP-pJ4pE50fg";
const DEFAULT_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

/**
 * Source of truth is the Google Sheet. Falls back to clearly-flagged
 * placeholders when it cannot be read (private sheet, offline build, empty).
 */
export async function getEvents(): Promise<EventsPayload> {
  "use cache";
  cacheLife("minutes");

  try {
    const res = await fetch(process.env.EVENTS_SHEET_CSV_URL ?? DEFAULT_URL, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`sheet responded ${res.status}`);
    const text = await res.text();
    if (text.trimStart().startsWith("<")) throw new Error("sheet returned HTML, not CSV");
    const events = parseEventsCsv(text);
    if (events.length === 0) throw new Error("no usable rows");
    return { events, source: "sheet" };
  } catch (err) {
    console.warn(`[events] using placeholders: ${(err as Error).message}`);
    return { events: placeholderEvents, source: "placeholder" };
  }
}
