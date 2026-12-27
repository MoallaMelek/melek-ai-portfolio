import { m, v } from "../media";
import type { Project } from "../types";

const S = "gestbot";

export const gestbot: Project = {
  slug: S,
  title: "GestBot",
  oneLiner: "Three lamps controlled by hand gestures, with the neural network running on an 8-bit Arduino Uno.",
  question: "How small can a gesture recogniser get before it stops being useful?",
  year: "2026",
  status: "Software pipeline complete and tested in simulation. Measurements on the physical board and with participants are still to do.",
  stack: ["Python", "TensorFlow", "MediaPipe", "C (AVR)", "simavr", "Flask", "Docker"],
  repo: "https://github.com/MoallaMelek/GestBot",
  headline: { value: "407", label: "parameters in the whole network, small enough for a chip with 2 KB of memory" },
  cover: v(S, "studio", "GestBot Studio: a tracked hand, the virtual Arduino board and its lamps switching on"),
  limits: [
    "No data has been collected yet from the project's own participants. The deployed model was trained on synthetic hands.",
    "The target of at most 2 false commands per 10 minutes is not met: 9.8 in simulation, 7.7 with a stricter threshold.",
    "Speed and memory were measured on a simulated ATmega328P, not on a physical board.",
  ],
  sections: [
    {
      id: "live",
      title: "The network, live",
      blocks: [
        {
          type: "prose",
          body: [
            "A camera finds 21 points on the hand. They are centred on the wrist, scaled by the size of the palm and rounded to 42 whole numbers between −127 and 127. The network turns those into one of seven gestures, and the gesture sets three lamps.",
            "The drawing below runs the deployed weights in your browser. Red lines push a unit up, blue lines push it down.",
          ],
        },
        { type: "exhibit", id: "network" },
      ],
    },
    {
      id: "results",
      title: "What was measured",
      blocks: [
        {
          type: "table",
          caption: "Accuracy of the integer model. The public set, HaGRIDv2, only covers five of the seven gestures.",
          head: ["Model", "20 new synthetic people", "929 real people, 5 gestures"],
          numeric: [1, 2],
          rows: [
            ["Deployed, trained on synthetic hands", "94.2%", "83.2%"],
            ["Candidate, synthetic plus real photos", "93.6%", "98.1%"],
          ],
        },
        {
          type: "metrics",
          items: [
            { value: "2.08 ms", label: "per decision on a simulated ATmega328P" },
            { value: "7,432 bytes", label: "of program memory, 23% of an Arduino Uno" },
            { value: "0", label: "differences between the Python, C and AVR versions over 1,005 examples" },
          ],
        },
        {
          type: "prose",
          body: ["A lamp only changes after two identical predictions in a row above a confidence threshold, so a hand passing through a pose does not trigger anything on its own."],
        },
      ],
    },
    {
      id: "studio",
      title: "A studio to see and retrain it",
      blocks: [
        {
          type: "gallery",
          items: [
            m(S, "live", "GestBot Studio live view with the hand, the Arduino board and the six gestures", "Live view: the hand, the decision and the reason a lamp did or did not change."),
            m(S, "learn", "GestBot Studio training page asking for seven gestures of five seconds each", "Record seven gestures of five seconds each and retrain the model on your own hand."),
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
              { label: "Webcam", note: "PC" },
              { label: "Hand landmarks", note: "MediaPipe on a Raspberry Pi 4, 21 points" },
              { label: "42 int8 features", note: "Sent over a framed serial protocol with a checksum" },
              { label: "Classifier", lanes: ["42 to 8, ReLU", "8 to 7"], note: "Integer arithmetic only" },
              { label: "Decision", lanes: ["confidence threshold", "two confirmations"] },
              { label: "Three lamps" },
            ],
          },
        },
        {
          type: "spec",
          items: [
            ["Quantisation", "int8 weights per output neuron, int32 biases, integer softmax from a lookup table"],
            ["Parity", "The same inputs give the same bits in Python, C and simulated AVR"],
            ["Pipeline", "Data, training, model selection, quantisation, C export, firmware budget and report from one command"],
            ["This website", "A TypeScript port checked against the Python reference on 420 samples in the test suite"],
          ],
        },
      ],
    },
  ],
};
