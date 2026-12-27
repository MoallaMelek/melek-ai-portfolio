import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Tone } from "@/content";

export const ogSize = { width: 1200, height: 630 };

const BG: Record<Tone, string> = { white: "#f1f3f6", red: "#ff4b33", green: "#1fbd70", yellow: "#ffc21a", navy: "#141b4d", orange: "#ff8b1f", blue: "#93a3ff" };
const font = (pkg: string, file: string) => readFile(join(process.cwd(), "node_modules", "@fontsource", pkg, "files", file));

/** Social card: one flat room, one very large title. */
export async function ogCard({ title, text, tone }: { title: string; text: string; tone: Tone }) {
  const [display, body] = await Promise.all([font("anybody", "anybody-latin-900-normal.woff"), font("schibsted-grotesk", "schibsted-grotesk-latin-500-normal.woff")]);
  const size = title.length > 16 ? 112 : title.includes(" ") ? 170 : Math.min(240, Math.floor(1720 / title.length));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: BG[tone], color: tone === "navy" ? "#fff" : "#000", padding: "52px 60px", fontFamily: "Schibsted" }}>
        <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Anybody", fontSize: size, lineHeight: 0.95 }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 60, fontSize: 34, lineHeight: 1.3 }}>
          <span style={{ maxWidth: 780 }}>{text}</span>
          <span style={{ whiteSpace: "nowrap" }}>by Melek Moalla</span>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Anybody", data: display, weight: 900, style: "normal" },
        { name: "Schibsted", data: body, weight: 500, style: "normal" },
      ],
    },
  );
}
