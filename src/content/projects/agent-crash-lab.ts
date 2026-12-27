import { m } from "../media";
import type { Project } from "../types";

const S = "agent-crash-lab";

export const crashLab: Project = {
  slug: S,
  title: "Agent Crash Lab",
  oneLiner: "Kill an AI agent right after it charges a card, restart it, and count the charges.",
  question: "If an agent dies in the middle of a payment and resumes later, does the payment happen zero, one or two times?",
  year: "2026",
  status: "Working research tool, pinned to pydantic-ai-slim 2.71.0. Independent, not affiliated with Pydantic.",
  stack: ["Python", "Pydantic AI", "SQLite", "pytest", "mypy", "GitHub Actions"],
  repo: "https://github.com/MoallaMelek/agent-crash-lab",
  live: { label: "Open the evidence viewer", url: "https://moallamelek.github.io/agent-crash-lab/" },
  headline: { value: "35 of 92", label: "recorded scenarios repeated a payment or a notification" },
  limits: [
    "The model is scripted and the payment provider is simulated. No real model or provider was used.",
    "It did not find a bug in Pydantic AI. Every duplicate matches documented behaviour; the lab shows which choices lead to one.",
    "Killing a process is not a power failure. Nothing here tests writes lost by the disk.",
  ],
  sections: [
    {
      id: "try",
      title: "Kill it yourself",
      blocks: [
        { type: "prose", body: ["Each button replays one recorded run: the real order of events, taken from the published evidence file."] },
        { type: "exhibit", id: "crash" },
      ],
    },
    {
      id: "findings",
      title: "What holds up in production",
      blocks: [
        {
          type: "notes",
          items: [
            { title: "Name the payment, not the attempt", body: "Run ids change on every run, and call ids change whenever the model is asked again. A key built from the order number survived every path tested, including a model that repeats its own call." },
            { title: "Look before you resume", body: "Read what was in flight, ask the provider whether it went through, and hand that result to the agent. It needs a history that still contains the unfinished call." },
            { title: "Saving after every step is not enough", body: "The result of a tool lives in memory during the next model request. A crash in that window loses it, and the card is charged again." },
          ],
        },
        { type: "media", media: m(S, "matrix", "The evidence viewer: 92 scenarios with their verdicts") },
      ],
    },
    {
      id: "method",
      title: "How it is measured",
      blocks: [
        {
          type: "metrics",
          items: [
            { value: "92", label: "scenarios, each with a claim and an expected verdict" },
            { value: "3", label: "runs of each scenario, with the same result every time" },
            { value: "92 / 92", label: "matched the verdict written down beforehand" },
          ],
        },
        {
          type: "flow",
          flow: {
            stages: [
              { label: "Scenario", lanes: ["how state is saved", "how it resumes", "which payment key"] },
              { label: "First process", note: "Runs the agent, then kills itself with SIGKILL at a chosen point" },
              { label: "Second process", note: "Resumes from whatever was saved" },
              { label: "Ground truth", note: "Rows in the payment provider's own database" },
              { label: "Verdict", lanes: ["one charge", "duplicate", "missing"] },
            ],
          },
        },
        { type: "media", media: m(S, "timeline", "Timeline of one scenario: killed after the charge, then charged again") },
      ],
    },
  ],
};
