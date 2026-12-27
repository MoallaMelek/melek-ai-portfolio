import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GESTURES, Decision, features, infer, MODEL } from "../src/lib/hand/model.ts";
import { POSES, extension, landmarks, project, toHandFrame } from "../src/lib/hand/pose.ts";

const ref = JSON.parse(readFileSync(new URL("./fixtures/gestbot-parity.json", import.meta.url)));

test("the browser port matches GestBot's integer reference on every sample", () => {
  assert.equal(ref.x.length, 420);
  ref.x.forEach((x, i) => {
    const r = infer(x);
    assert.deepEqual(r.logits, ref.logits[i], `logits of sample ${i}`);
    assert.equal(r.cls, ref.cls[i]);
    assert.equal(r.conf, ref.conf[i]);
  });
});

test("the model really has 407 parameters", () => {
  assert.equal(MODEL.layers.reduce((n, L) => n + L.w.length + L.b.length, 0), 407);
});

test("every pose shown on the page is read as the gesture it stands for", () => {
  POSES.forEach((p, i) => {
    for (const [yaw, pitch] of [[0, 0], [8, 6], [-8, -6]]) {
      const r = infer(features(project(landmarks({ ...p, yaw: p.yaw + yaw, pitch: p.pitch + pitch })), 2));
      assert.equal(GESTURES[r.cls], GESTURES[i], `confidence ${r.conf}`);
      assert.ok(r.conf >= MODEL.threshold);
    }
  });
});

test("letters follow the fingers", () => {
  assert.ok(extension(landmarks(POSES[0])).every((e) => e > 0.95));
  assert.ok(extension(landmarks(POSES[1])).every((e) => e < 0.1));
});

test("lamps need two identical confident predictions", () => {
  const d = new Decision(0);
  assert.equal(d.feed(0, 250), false);
  assert.equal(d.feed(0, 100), false);
  assert.equal(d.feed(0, 250), false);
  assert.equal(d.feed(0, 250), true);
  assert.equal(d.lamps, 7);
});

test("a webcam hand is read like the drawn one, left and right included", () => {
  POSES.forEach((pose, i) => {
    const p = landmarks(pose);
    // An unmirrored 640x480 camera image: the user's right is on the left of the picture.
    const seen = Array.from({ length: 21 }, (_, k) => ({ x: 0.5 - (p[k * 3] * 110) / 640, y: 0.7 - (p[k * 3 + 1] * 110) / 480, z: (-p[k * 3 + 2] * 110) / 640 }));
    const r = infer(features(toHandFrame(seen, 640, 480)));
    assert.equal(GESTURES[r.cls], GESTURES[i]);
  });
});
