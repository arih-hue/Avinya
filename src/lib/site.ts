/**
 * Single source for facts the site states. Anything not confirmed by the
 * organisers is `null` and rendered as an honest "coming soon" state.
 */
export const site = {
  name: "AVINYA",
  year: 2027,
  tagline: "THE VOYAGE BEGINS",
  dates: { start: "12", end: "14", month: "MARCH", year: "2027" },
  institute: "IIIT Dharwad",
  /** No registration destination has been supplied yet. */
  registrationUrl: null as string | null,
  hack2future: {
    url: "https://hack2future.iiitdwd.ac.in/",
  },
  /** Fill with real handles when available; null renders as "soon". */
  socials: [
    { label: "Instagram", href: null as string | null },
    { label: "LinkedIn", href: null as string | null },
    { label: "YouTube", href: null as string | null },
  ],
  contact: {
    email: null as string | null,
    phone: null as string | null,
  },
} as const;

export const dateLine = `${site.dates.start} — ${site.dates.end} ${site.dates.month} ${site.dates.year}`;
