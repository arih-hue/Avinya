import type { EventDay } from "@/types/event";

export interface DayChapter {
  id: "day1" | "day2" | "day3";
  day: EventDay;
  numeral: string;
  title: string;
  tagline: string;
  date: string;
  flavour: string;
  art: string;
  /** CSS object-position of the art, shared by the shader and DOM layers. */
  focus: [number, number];
  accent: string;
}

export const DAYS: DayChapter[] = [
  {
    id: "day1",
    day: 1,
    numeral: "01",
    title: "THE LAST OUTPOST",
    tagline: "THE JOURNEY BEGINS.",
    date: "12 MARCH 2027",
    flavour:
      "A forgotten citadel on the rim of a dead sea of dunes. Where the voyage first makes landfall.",
    art: "/art/day1.webp",
    focus: [0.3, 0.5],
    accent: "#f0a050",
  },
  {
    id: "day2",
    day: 2,
    numeral: "02",
    title: "THE PANDEMONIUM",
    tagline: "ENTER THE CHAOS.",
    date: "13 MARCH 2027",
    flavour:
      "Neon on black water. A skyline that never agreed to sleep, and a sun that refuses to set.",
    art: "/art/day2.webp",
    focus: [0.5, 0.5],
    accent: "#ff3c8e",
  },
  {
    id: "day3",
    day: 3,
    numeral: "03",
    title: "THE CARNIVAL ISLAND",
    tagline: "WHERE EVERYTHING COMES ALIVE.",
    date: "14 MARCH 2027",
    flavour:
      "Lanterns, wheels and fireworks. The last night on the last island of the voyage.",
    art: "/art/day3.webp",
    focus: [0.3, 0.5],
    accent: "#ffb43b",
  },
];

/**
 * Timeline map for the pinned voyage. Units are arbitrary timeline seconds;
 * the pin length is derived from the total.
 */
export const T = {
  cross1: [0, 1.5],
  day1: [1.5, 3.0],
  cross2: [3.0, 4.4],
  day2: [4.4, 5.9],
  cross3: [5.9, 7.3],
  day3: [7.3, 8.8],
  ascent: [8.8, 10.3],
  space: [10.3, 11.8],
} as const;

export const TOTAL = T.space[1];

/** Timeline position (units) the nav jumps to for each stop. */
export const STOPS = {
  day1: T.day1[0] + 0.4,
  day2: T.day2[0] + 0.4,
  day3: T.day3[0] + 0.4,
  space: T.space[0] + 0.5,
} as const;
