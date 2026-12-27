import test from "node:test";
import assert from "node:assert/strict";
import { createLandingSequence, launchJetpack, pickLandingX, sampleJetpack } from "../src/lib/companion-jetpack.ts";

test("one wobble per three completed jetpack landings, never back to back across groups", () => {
  const rolls = [.99, 0, .1, .5, .8, .99, 0];
  const sequence = createLandingSequence(() => rolls.shift()!);
  let previous = false;
  const slots = new Set<number>();
  for (let group = 0; group < 6; group++) {
    let wobbles = 0;
    for (let i = 0; i < 3; i++) {
      const wobble = sequence.wobble;
      assert.equal(sequence.wobble, wobble); // A catch before landing keeps the current turn.
      assert.ok(!(previous && wobble));
      if (wobble) { wobbles++; slots.add(i); }
      previous = wobble;
      sequence.landed();
    }
    assert.equal(wobbles, 1);
  }
  assert.equal(slots.size, 3);
});

test("only the approach changes: Pogo rocks both ways, recovers, and lands on target", () => {
  for (const [x, floor] of [[-220, 148], [320, 72], [850, 148], [96, 64]]) {
    const normal = launchJetpack(x, -360, 320, floor, 800, 64);
    const shaky = launchJetpack(x, -360, 320, floor, 800, 64, true);
    const approach = 300 + normal.duration * .8;
    assert.deepEqual(sampleJetpack(shaky, approach - 1), sampleJetpack(normal, approach - 1));
    const angles: number[] = [];
    let last;
    for (let ms = approach; ms < 300 + normal.duration + 900; ms += 5) {
      const frame = sampleJetpack(shaky, ms);
      if (!frame) break;
      if (frame.phase === "wobble") {
        angles.push(frame.tilt);
        assert.ok(frame.flame > 0 && !frame.mirror);
        assert.ok(frame.lift >= 0 && frame.lift <= floor - 64);
      }
      last = frame;
    }
    assert.ok(Math.max(...angles) > 7 && Math.min(...angles) < -7);
    assert.equal(last?.phase, "brake");
    assert.equal(last?.x, 320);
    assert.equal(Math.abs(last!.tilt), 0);
    assert.ok(last!.lift < 3);
  }
});

test("each launch can land across the rail, with room between consecutive landings", () => {
  for (const [width, petWidth] of [[688, 80], [188, 60], [116, 80]]) {
    const span = width - petWidth;
    for (const start of [0, span / 2, span, span + 15]) {
      const spots = new Set<number>();
      for (let i = 0; i < 100; i++) {
        const x = pickLandingX(width, petWidth, start, i / 100);
        assert.ok(x >= 0 && x <= span);
        assert.ok(Math.abs(x - start) >= Math.min(petWidth, span / 4));
        spots.add(x);
      }
      assert.ok(spots.size > 10);
      if (start === span / 2) {
        assert.ok(Math.min(...spots) < span / 4);
        assert.ok(Math.max(...spots) > span * .75);
      }
    }
  }
  assert.equal(pickLandingX(56, 60, 0, .5), 0);
});

test("a vertical launch dips, ignites, pulses both engines and brakes over the chosen spot", () => {
  const trip = launchJetpack(180, -400, 180, 148, 800, 64);
  const at = (elapsed: number) => sampleJetpack({ ...trip, elapsed });
  assert.equal(at(0)?.phase, "panic");
  assert.equal(at(0)?.lift, -400);
  assert.ok(at(180)!.lift < -400);
  assert.equal(at(230)?.cell, 1);
  assert.equal(at(285)?.cell, 2);
  assert.equal(at(300)?.cell, 3);
  assert.ok([400, 460, 520, 580].some(ms => at(ms)?.cell === 2));
  const cruise = at(300 + trip.duration / 2)!;
  assert.equal(cruise.x, 180);
  assert.equal(cruise.tilt, 0);
  assert.ok(cruise.lift > -400 && cruise.lift < 0);
  const brake = at(300 + trip.duration * .95)!;
  assert.equal(brake.phase, "brake");
  assert.equal(brake.cell, 1);
  assert.ok(brake.lift > 0 && brake.lift < trip.height);
  assert.equal(at(300 + trip.duration), null);
});

test("left, right and diagonal flights bank toward home and straighten before touchdown", () => {
  for (const [x, lift] of [[-280, 0], [900, 30], [-210, -460], [850, -580]]) {
    const trip = launchJetpack(x, lift, 320, 148, 800, 64);
    const mid = sampleJetpack({ ...trip, elapsed: 300 + trip.duration * .5 })!;
    assert.ok(mid.cell === 5 || mid.cell === 6);
    assert.equal(mid.mirror, x > 320);
    assert.equal(Math.sign(mid.tilt), Math.sign(320 - x));
    assert.ok(Math.abs(320 - mid.x) < Math.abs(320 - x));
    const brake = sampleJetpack({ ...trip, elapsed: 300 + trip.duration * .76 })!;
    assert.equal(Math.sign(brake.tilt), -Math.sign(mid.tilt));
    const end = sampleJetpack({ ...trip, elapsed: 300 + trip.duration - 1 })!;
    assert.equal(end.x, 320);
    assert.equal(Math.abs(end.tilt), 0);
    assert.ok(end.lift >= 0 && end.lift < 1);
  }
});

test("a bottom-edge release never falls off screen and a low ceiling limits the final approach", () => {
  const trip = launchJetpack(310, -780, 0, 64, 844, 48);
  for (let elapsed = 0; elapsed < 300 + trip.duration; elapsed += 10) {
    const point = sampleJetpack({ ...trip, elapsed })!;
    assert.ok(point.lift >= -780 && point.lift <= 16);
    assert.ok(point.x >= 0 && point.x <= 310);
  }
});
