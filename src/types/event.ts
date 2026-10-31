export type EventDay = 1 | 2 | 3;

export interface FestEvent {
  id: string;
  name: string;
  day: EventDay;
  description?: string;
  /** Human-readable date straight from the source (not reformatted). */
  date?: string;
  time?: string;
  category?: string;
  /** Student clubs organising the event. */
  clubs?: string[];
  venue?: string;
  registrationUrl?: string;
  /** Optional poster image. Events without one get a typographic poster on their island's art. */
  posterUrl?: string;
  /** True for stand-in rows that exist only until the real sheet is connected. */
  placeholder?: boolean;
}

export type EventsSource = "local" | "sheet" | "placeholder";

export interface EventsPayload {
  events: FestEvent[];
  source: EventsSource;
}
