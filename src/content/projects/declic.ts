import { m, v } from "../media";
import type { Project } from "../types";

const S = "declic";

export const declic: Project = {
  slug: S,
  title: "DÉCLIC",
  oneLiner: "A music teacher in one app: it listens, watches your hands, corrects you and predicts what you can play next.",
  question: "Can someone learn an instrument alone and still know what went wrong, when, and what to practise next?",
  year: "2026",
  status: "Working local app. It is the end-of-year project of the Déclic team at ESPRIT; I designed and developed the app, which integrates the team's music-analysis models.",
  stack: ["Python", "PyTorch", "FastAPI", "OpenCV", "MediaPipe", "JavaScript", "Web Audio", "SQLite"],
  repo: "https://github.com/MoallaMelek/Declic-AI-Music-Learning",
  headline: { value: "99.7%", label: "of 3,127 notes read exactly from printed four-part scores it had never seen" },
  cover: v(S, "tour", "A tour of the DÉCLIC interface, in French"),
  limits: [
    "Score photos were simulated. No real photo or scan with a verified answer has been measured yet.",
    "Dense published piano scores are much harder: 66.4% of notes exact on six pages.",
    "On the only real learner measured, the combined predictor ties with a simple Elo rating. The effect on learning has not been studied.",
    "The analysis tools need 1.1 GB of model weights that are not in the repository.",
  ],
  sections: [
    {
      id: "try",
      title: "Try one exercise",
      blocks: [
        {
          type: "prose",
          body: ["This is a small rebuild of one exercise for this website. The real app has twelve, with up to six levels each, and picks the next one from your whole history."],
        },
        { type: "exhibit", id: "piano" },
      ],
    },
    {
      id: "workshop",
      title: "It watches and listens",
      blocks: [
        {
          type: "gallery",
          items: [
            m(S, "transcription", "231 notes recognised in a piano recording, drawn on a staff", "231 notes recognised in a piano recording, ready to export."),
            m(S, "score", "A photographed score with its bars recognised", "A photo of a score becomes music you can hear and correct."),
            m(S, "fingering", "Piano fingering feedback with the time of each mistake", "Which finger you used, and which one to use instead."),
            m(S, "guitar", "Guitar chord feedback with finger positions on the fretboard", "Fingers found on the fretboard, compared with the chord."),
          ],
        },
        {
          type: "table",
          caption: "Notes read with the right pitch, start and length, on works kept out of development.",
          head: ["Pages", "Notes", "Exact"],
          numeric: [2],
          rows: [
            ["Printed, four parts", "3,127", "99.7%"],
            ["Printed, one part", "1,574", "98.7%"],
            ["One part, simulated photo", "1,574", "97.5%"],
            ["Four parts, simulated photo", "3,127", "95.0%"],
            ["Published piano, dense", "568", "66.4%"],
          ],
        },
      ],
    },
    {
      id: "together",
      title: "Different advice for each musician",
      blocks: [
        {
          type: "prose",
          body: ["Two to four people record their part. DÉCLIC measures how early or late every note is, then writes separate advice for each person by crossing the recording with their own practice history."],
        },
        { type: "media", media: m(S, "ensemble", "Three musicians, each with their own written advice") },
      ],
    },
    {
      id: "predict",
      title: "It tells you your odds before you answer",
      blocks: [
        { type: "media", media: m(S, "prediction", "A gauge showing a 59 percent chance of success and the reasons behind it") },
        {
          type: "table",
          caption: "Log-loss of the prediction made before each answer. Lower is better.",
          head: ["Evaluation", "Network alone", "Combined models"],
          rows: [
            ["431 real answers", "0.663", "0.548"],
            ["8,920 answers, simulator A", "0.552", "0.522"],
            ["8,038 answers, simulator B", "0.599", "0.564"],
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
              { label: "Browser", lanes: ["HTML, CSS, JavaScript", "Web Audio", "recording"], note: "No framework" },
              { label: "Local server", lanes: ["FastAPI", "teaching engine", "analysis queue"], note: "One isolated process per task" },
              { label: "Models on CPU", lanes: ["audio", "vision", "score reading", "prediction"], note: "Weights checked by SHA-256 before loading" },
              { label: "SQLite", note: "Profiles, answers and takes stay on the machine" },
            ],
          },
        },
        {
          type: "spec",
          items: [
            ["Piano transcription", "Onsets and Frames"],
            ["Violin transcription", "MUSC, adapted"],
            ["Engraving", "MIDI2ScoreTransformer"],
            ["Score reading", "Geometric reader, U-Net and multimodal decoder"],
            ["Guitar chords", "ResNet-34"],
            ["Posture", "MediaPipe Pose and an ensemble of five networks"],
            ["Success prediction", "Two GRU networks, Elo, and a Bayesian combination of them"],
            ["Tests", "About a thousand"],
          ],
        },
      ],
    },
  ],
};
