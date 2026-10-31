import { parseCsv } from "@/lib/csv";
import type { EventDay, FestEvent } from "@/types/event";

/**
 * Optional adapter for a published Google Sheet. Headers are matched by
 * normalised synonyms; unmatched columns are ignored, never guessed.
 */
const SYNONYMS: Record<keyof Omit<FestEvent, "id" | "placeholder">, string[]> = {
  name: ["name", "event", "eventname", "title", "eventtitle"],
  description: ["description", "about", "details", "desc", "summary"],
  day: ["day", "festday", "eventday"],
  date: ["date", "eventdate"],
  time: ["time", "timing", "starttime", "slot"],
  category: ["category", "type", "domain", "genre", "eventtype", "track"],
  venue: ["venue", "location", "place", "hall"],
  clubs: ["club", "clubs", "organiser", "organizer", "organisedby", "organizedby"],
  posterUrl: ["poster", "posterurl", "posterlink", "image", "imageurl", "banner", "flyer", "thumbnail"],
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

const isUrl = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

/** Drive "share" links are web pages, not images; this form loads directly in an <img>. */
function toImageUrl(raw: string): string | undefined {
  if (!isUrl(raw)) return undefined;
  const id = raw.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1] ?? raw.match(/[?&]id=([\w-]+)/)?.[1];
  return id && raw.includes("drive.google.com") ? `https://lh3.googleusercontent.com/d/${id}` : raw;
}

export function parseEventsCsv(csv: string): FestEvent[] {
  const events: FestEvent[] = [];
  parseCsv(csv).forEach((row, i) => {
    const name = pick(row, SYNONYMS.name);
    const date = pick(row, SYNONYMS.date);
    const day = resolveDay(pick(row, SYNONYMS.day), date);
    if (!name || !day) return; // never fabricate: rows without a name or day are skipped

    const link = pick(row, SYNONYMS.registrationUrl);
    const poster = pick(row, SYNONYMS.posterUrl);
    events.push({
      id: `${day}-${i}-${norm(name).slice(0, 24)}`,
      name,
      day,
      description: pick(row, SYNONYMS.description),
      date,
      time: pick(row, SYNONYMS.time),
      category: pick(row, SYNONYMS.category),
      venue: pick(row, SYNONYMS.venue),
      clubs: pick(row, SYNONYMS.clubs)
        ?.split(/[,/]/)
        .map((c) => c.trim())
        .filter(Boolean),
      registrationUrl: link && isUrl(link) ? link : undefined,
      posterUrl: poster ? toImageUrl(poster) : undefined,
    });
  });
  return events;
}
