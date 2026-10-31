import type { FestEvent } from "@/types/event";

/**
 * AVINYA 2027 events, as supplied by the organisers. This is the source of
 * truth; the Google Sheet adapter in `src/lib/events.ts` only runs when
 * EVENTS_SHEET_CSV_URL is set explicitly.
 *
 * Wording is kept as supplied. Only layout was normalised: times use an en
 * dash, and the Mega Rush venue list (which arrived on several lines) is
 * joined into one comma-separated line.
 */
export const events: FestEvent[] = [
  {
    id: "code-royale",
    name: "Code Royale",
    clubs: ["Return 0", "OS Code", "MSA"],
    description:
      "A fast-paced 3v3 competitive programming showdown featuring a standard qualification round followed by a relay-style knockout where every accepted submission forces a coder switch. Solve fast, strategize smart, and outlast the competition.",
    venue: "260 seater",
    day: 1,
    time: "10 AM – 2 PM",
  },
  {
    id: "ai-arcade",
    name: "AI Arcade",
    clubs: ["AccelAIrate", "IEEE"],
    description:
      "A two-stage (2 people in one team) competitive AI challenge where participants compete in teams of two. Stage 1 features Visual Reverse-Prompting and Logical Constraint Bypass, testing creativity, prompt engineering, and problem-solving. The top-performing teams advance to a time-bound RAG Treasure Hunt, where they explore a document collection and use effective queries to find information and solve challenges. The format combines fast thinking, teamwork, experimentation, and practical AI skills.",
    venue: "260 seater",
    day: 1,
    time: "11 AM – 5 PM",
  },
  {
    id: "monopoly",
    name: "Monopoly",
    clubs: ["Inquizitive", "ECell", "QFis"],
    description: [
      "A stock-market simulation where 30 teams of 3–4 members compete to grow ₹1,00,000 virtual capital.",
      "Invest in 8 companies through 12 market rounds.",
      "Each round provides news, followed by market-price updates.",
      "Teams can Buy, Sell, or Hold based on their analysis.",
      "4 quiz rounds provide additional capital.",
      "News is interconnected, rewarding strategic thinking and risk management.",
      "The team with the highest final portfolio value wins.",
      "Read. Predict. Invest. Win.",
    ].join("\n"),
    venue: "Incubation Hall",
    day: 1,
    time: "2 PM – 6 PM",
  },
  {
    id: "yukti-2",
    name: "Yukti 2.0",
    clubs: ["GND_0", "IRIS", "QC"],
    description:
      "Participants will design a hardware module to generate QFT gate sequences, connect it with Qiskit, and execute the resulting circuits on real IBM Quantum hardware. This hands-on challenge brings together FPGA design, quantum algorithms, and real-world quantum computing in an exciting 6-hour hackathon.",
    venue: "260 seater / Incubation Hall",
    day: 2,
    time: "9 AM – 5 PM",
  },
  {
    id: "mega-rush-2",
    name: "Mega Rush 2.0",
    clubs: ["Techniosys"],
    description:
      'The event brings together gamers from across the campus and beyond hence the title "Mega RUSH" to compete in popular titles, fostering teamwork, strategic thinking, and competitive spirit. Through this high-energy gaming competition, Techniosys aims to promote the growing e-sports culture within the institute while providing a platform for students to showcase their skills and enthusiasm for gaming in a professional tournament setting.',
    venue: "2×120 seater, 240 seater, 260 seater, Labs L405, L406, L407, C404",
    day: 2,
    time: "10 AM – 6 PM",
  },
  {
    id: "build-with-gemma",
    name: "Build with Gemma: Agentic Edition",
    clubs: ["GDG", "Velocity", "DSAI Soc"],
    description:
      "A 6-hour agentic AI competition powered by Google Gemma, where teams build autonomous AI agents capable of reasoning, using tools, and completing a set of evolving real-world challenges. Participants will be evaluated on task completion, agent intelligence, reliability, and user experience, with a special award for the best agent interface built using Google Stitch.",
    venue: "Both 260 seaters",
    day: 2,
    time: "10 AM – 5 PM",
  },
  {
    id: "kernel-panic",
    name: "Kernel Panic",
    clubs: ["OS Code", "Velocity"],
    description:
      "Grand Linux Festival. It consists of linux users meetup, rice showcase, a mini hackathon where there will be a lot of small problem statements related to solving various issues/adding features of linux work land",
    venue: "120 seater",
    day: 3,
    time: "10 AM – 5 PM",
  },
];
