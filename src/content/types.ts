// Content model. Projects are data; components never hardcode project facts.
// To add a project: create src/content/projects/<slug>.ts, register it in index.ts, and drop its
// media into public/projects/<slug>/ (run `npm run media:dims` afterwards).

export interface Media {
  kind: "image" | "video";
  src: string;
  /** Poster frame for video; required so nothing renders empty before playback. */
  poster?: string;
  alt: string;
  caption?: string;
  /** Intrinsic size, filled from media-dims.json by the m()/v() helpers. */
  width: number;
  height: number;
}

export interface Metric {
  value: string;
  label: string;
  note?: string;
}

export interface Flow {
  /** Ordered stages. A stage may hold parallel lanes. */
  stages: { label: string; lanes?: string[]; note?: string }[];
}

export type Block =
  | { type: "prose"; body: string[] }
  | { type: "media"; media: Media }
  | { type: "gallery"; items: Media[] }
  | { type: "metrics"; items: Metric[] }
  | { type: "table"; caption?: string; head: string[]; rows: string[][]; numeric?: number[] }
  | { type: "flow"; caption?: string; flow: Flow }
  | { type: "spec"; items: [string, string][] }
  | { type: "notes"; items: { title: string; body: string }[] }
  | { type: "quote"; text: string }
  | { type: "exhibit"; id: "goblin" | "dungeon" | "telekinesis" | "desktop" | "crash" | "piano" | "network" };

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

export interface Project {
  slug: string;
  title: string;
  /** Short sentence used as subtitle and meta description. */
  oneLiner: string;
  /** The question or problem, phrased the way the project frames it. */
  question: string;
  year: string;
  status: string;
  stack: string[];
  repo: string;
  /** Public demo, when there is one. */
  live?: { label: string; url: string };
  /** The single measured number that introduces the project. */
  headline: Metric;
  cover?: Media;
  preview?: Media;
  /** Plain-language limits copied from the project's own documentation. */
  limits: string[];
  sections: Section[];
}
