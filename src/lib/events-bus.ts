import type { EventDay } from "@/types/event";
import { scrollToDestination } from "@/lib/scroll";

export const FILTER_EVENT = "avinya:filter";

/** Island teasers ask the Events section to open on a given day, then scroll there. */
export function requestEventFilter(day: EventDay) {
  window.dispatchEvent(new CustomEvent<{ day: EventDay }>(FILTER_EVENT, { detail: { day } }));
  scrollToDestination("events");
}
