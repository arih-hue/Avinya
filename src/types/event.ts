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
  venue?: string;
  registrationUrl?: string;
  /** True for stand-in rows that exist only until the real sheet is connected. */
  placeholder?: boolean;
}

export type EventsSource = "sheet" | "placeholder";

export interface EventsPayload {
  events: FestEvent[];
  source: EventsSource;
}
