import assert from "node:assert/strict";
import test from "node:test";
import { geometry, streetNetwork } from "../public/demos/siaga/roads.js";
import { streets } from "../public/demos/siaga/streets.js";

const network = streetNetwork(streets.roads);

test("the SIAGA demo starts at the Airmadidi report and follows a connected route", () => {
  assert.equal(geometry.coords(network.home), "1.42912° N, 124.98275° E");
  const route = network.route(network.home);
  assert.equal(route.steps[0], network.post);
  assert.equal(route.steps.at(-1), network.home);
  assert.equal((route.meters / 1000).toFixed(1), "2.0");
  for (let i = 1; i < route.steps.length; i++) {
    const from = route.steps[i - 1], to = route.steps[i];
    assert.ok(from.to.includes(to));
    assert.ok(to.cost > from.cost);
  }
});

test("moving the pin reroutes from the post, including at map edges", () => {
  const distances = new Set<number>();
  for (const point of [{x: 0, y: 0}, {x: 1800, y: 1200}, {x: 3600, y: 2400}, network.post]) {
    const pin = network.snap(point);
    assert.ok(pin);
    const trip = network.route(pin);
    assert.ok(geometry.length(trip.at(0), network.post) < .01);
    assert.ok(geometry.length(trip.at(1), pin) < .01);
    assert.ok(Number.isFinite(trip.at(.5).x));
    assert.ok(trip.meters > 0);
    distances.add(trip.meters);
  }
  assert.ok(distances.size > 1);
});
