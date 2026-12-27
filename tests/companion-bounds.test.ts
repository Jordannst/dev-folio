import test from "node:test";
import assert from "node:assert/strict";
import { clampCompanion, clampDrag, needsJetpack } from "../src/lib/companion-bounds.ts";

test("restored poses fit the rails, floor and visible screen including partial scroll", () => {
  assert.deepEqual(clampCompanion(-50, -40, 688, 168, 80, 64), { x: 0, lift: 0 });
  assert.deepEqual(clampCompanion(900, 900, 688, 168, 80, 64), { x: 608, lift: 104 });
  assert.deepEqual(clampCompanion(400, 900, 359, 88, 60, 48), { x: 299, lift: 40 });
  assert.deepEqual(clampCompanion(100, 900, 688, 100, 80, 64), { x: 100, lift: 36 });
  assert.deepEqual(clampCompanion(100, 30, 688, 168, 80, 64), { x: 100, lift: 30 });
  assert.deepEqual(clampCompanion(100, 30, 40, 20, 60, 48), { x: 0, lift: 0 });
});

test("a grab can leave all four edges of the stage but stays fully on screen", () => {
  const stage = { left: 296, bottom: 148 };
  assert.deepEqual(clampDrag(-600, 250, stage, 1280, 800, 80, 64), { x: -296, lift: 84 });
  assert.deepEqual(clampDrag(950, -800, stage, 1280, 800, 80, 64), { x: 904, lift: -652 });
  assert.deepEqual(clampDrag(780, -240, stage, 1280, 800, 80, 64), { x: 780, lift: -240 });
  const mobile = { left: 19.5, bottom: 65 };
  assert.deepEqual(clampDrag(800, -900, mobile, 390, 844, 60, 48), { x: 310.5, lift: -779 });
  assert.deepEqual(clampDrag(-60, 300, mobile, 390, 844, 60, 48), { x: -19.5, lift: 17 });
});

test("the body centre chooses between a free fall and a jetpack return", () => {
  for (const [x, lift] of [[0, 0], [200, 260], [648, -32], [-40, 54]]) {
    assert.equal(needsJetpack(x, lift, 688, 80, 64), false);
  }
  for (const [x, lift] of [[-41, 0], [649, 0], [300, -33], [-90, -90], [690, 10]]) {
    assert.equal(needsJetpack(x, lift, 688, 80, 64), true);
  }
});
