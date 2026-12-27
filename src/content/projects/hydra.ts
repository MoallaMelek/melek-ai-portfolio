import { m, v } from "../media";
import type { Project } from "../types";

const S = "hydra";

export const hydra: Project = {
  slug: S,
  title: "Hydra",
  oneLiner: "A desktop app that runs coding agents as a team: one plans, one builds, another reviews, and nothing ships without proof.",
  question: "How do you let several coding agents work on your project without taking their word for anything?",
  year: "2026",
  status: "Supervised developer preview. No public release yet.",
  stack: ["TypeScript", "Electron", "React", "Node.js", "SQLite", "WebSocket", "Zod"],
  repo: "https://github.com/MoallaMelek/Hydra-Agent-Orchestrator",
  headline: { value: "0", label: "lines reached the project when its own test run caught a regression the agents had introduced" },
  cover: v(S, "replay", "Replay of a real Hydra mission on its map: plan, build, review and checks in recorded order"),
  limits: [
    "A developer preview: signing, updates and wider hardware testing are still to do, and nothing has been released.",
    "Project checks run as your own user, so it should only be used on repositories you trust.",
    "Part of the usage of Codex is reported without a price, so the costs shown are incomplete.",
  ],
  sections: [
    {
      id: "missions",
      title: "Two real missions",
      blocks: [
        {
          type: "prose",
          body: [
            "Both ran on the same night in October 2026 from open-ended prompts giving the agents full autonomy. Claude Code planned and reviewed, Codex wrote the code.",
          ],
        },
        {
          type: "table",
          head: ["", "Telekinesis", "Vector"],
          rows: [
            ["Work", "5 agent runs, 3 revisions", "7 agent runs, 4 revisions"],
            ["Review by a second agent", "Approved", "Changes requested"],
            ["Tests run by Hydra", "Failing, then passing", "Passing, then failing"],
            ["Outcome", "Branch kept", "Nothing applied to the project"],
          ],
        },
        { type: "media", media: m(S, "mission", "The Vector mission: three agents around a clock of stages, with revisions and their checks") },
      ],
    },
    {
      id: "rules",
      title: "Evidence before trust",
      blocks: [
        {
          type: "notes",
          items: [
            { title: "Every change is isolated", body: "Agents work in their own Git worktree and branch. Your files stay untouched until you accept." },
            { title: "Hydra runs the tests itself", body: "It records exit codes against the exact commit, before and after. An agent saying that tests pass is never evidence." },
            { title: "A second agent reviews", body: "It reads the change together with the real test results. Rounds of fixes are bounded." },
            { title: "Budgets", body: "Each task has limits on cost, tokens, time and number of runs." },
          ],
        },
        {
          type: "gallery",
          items: [
            m(S, "accept", "A mission waiting for a decision, with Accept, Request changes and Reject", "Waiting for a decision. Recorded test mission."),
            m(S, "blocked", "Hydra refusing a delivery because a required check failed", "A required check failed, so delivery is refused. Recorded test mission."),
            m(S, "check", "A failed test explained in plain language", "A failed test, explained."),
            m(S, "home", "Hydra home screen with a map of the project", "Describe a change, see the project."),
          ],
        },
      ],
    },
    {
      id: "system",
      title: "How it is built",
      blocks: [
        {
          type: "flow",
          flow: {
            stages: [
              { label: "Desktop app", lanes: ["Electron", "React map and replay"] },
              { label: "Local engine", lanes: ["HTTP and WebSocket API", "validated with Zod"] },
              { label: "Orchestrator", lanes: ["stages", "budgets", "policy"] },
              { label: "Workers", lanes: ["Claude Code and Codex adapters", "Git worktrees", "check runner"] },
              { label: "SQLite journal", note: "Tasks, runs, evidence and events, kept locally" },
            ],
          },
        },
        {
          type: "spec",
          items: [
            ["Pipeline", "Plan, implement, review, fix, verify, demo, approval"],
            ["Checks", "Node, Python, Go, Rust, Java, C and C++, or your own list"],
            ["Accounts", "Uses the command-line tools you are signed in to and never stores credentials"],
            ["Phone", "Off by default, time-limited, paired over an encrypted channel"],
          ],
        },
      ],
    },
  ],
};
