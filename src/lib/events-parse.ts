import Papa from "papaparse";
import { z } from "zod";
import type { EventDay, FestEvent } from "@/types/event";

/**
 * The sheet's real column names are unknown until it is shared, so headers are
 * matched by normalised synonyms. Unmatched columns are ignored, never guessed.
 */
const SYNONYMS: Record<keyof Omit<FestEvent, "id" | "placeholder">, string[]> = {
  name: ["name", "event", "eventname", "title", "eventtitle"],
  description: ["description", "about", "details", "desc", "summary"],
  day: ["day", "festday", "eventday"],
  date: ["date", "eventdate"],
  time: ["time", "timing", "starttime", "slot"],
  category: ["category", "type", "domain", "genre", "eventtype", "track"],
  venue: ["venue", "location", "place", "hall"],
  registrationUrl: [
    "registration",
    "registrationlink",
    "registrationurl",
    "register",
    "registerlink",
    "link",
    "url",
    "formlink",
  ],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function pick(row: Record<string, string>, keys: string[]): string | undefined {
  for (const [header, value] of Object.entries(row)) {
    if (keys.includes(norm(header)) && value?.trim()) return value.trim();
  }
  return undefined;
}

/** Day from an explicit "Day 2"/"2" cell, else from a 12/13/14 March date. */
function resolveDay(dayCell?: string, dateCell?: string): EventDay | null {
  const fromDay = dayCell?.match(/[123]/)?.[0];
  if (fromDay) return Number(fromDay) as EventDay;
  const dd = dateCell?.match(/\b(12|13|14)\b/)?.[1];
  if (dd) return (Number(dd) - 11) as EventDay;
  return null;
}

const urlSchema = z.url();

export function parseEventsCsv(csv: string): FestEvent[] {
  const { data } = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
  });

  const events: FestEvent[] = [];
  data.forEach((row, i) => {
    const name = pick(row, SYNONYMS.name);
    const date = pick(row, SYNONYMS.date);
    const day = resolveDay(pick(row, SYNONYMS.day), date);
    if (!name || !day) return; // never fabricate: rows without a name or day are skipped

    const link = pick(row, SYNONYMS.registrationUrl);
    events.push({
      id: `${day}-${i}-${norm(name).slice(0, 24)}`,
      name,
      day,
      description: pick(row, SYNONYMS.description),
      date,
      time: pick(row, SYNONYMS.time),
      category: pick(row, SYNONYMS.category),
      venue: pick(row, SYNONYMS.venue),
      registrationUrl: link && urlSchema.safeParse(link).success ? link : undefined,
    });
  });
  return events;
}
