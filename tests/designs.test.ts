import assert from "node:assert/strict";
import test from "node:test";
import { defaultDesign, designs, resolveDesign } from "../src/designs/registry.ts";
import { decideRoute } from "../src/designs/routing.ts";
import { edgeConfigConnection, edgeConfigId } from "../src/designs/edge-config.ts";

const base = { activeDesign: "dot-matrix", previewDesign: undefined, hasAdminSession: false, dev: false };

test("registry lists classic first, defaults to it, and never uses reserved ids", () => {
  assert.deepEqual(designs.map(d => d.id), ["classic", "dot-matrix"]);
  assert.equal(defaultDesign, "classic");
  assert.ok(!designs.some(d => (d.id as string) === "exit"));
});

test("resolveDesign keeps known ids and falls back for anything else", () => {
  assert.equal(resolveDesign("dot-matrix"), "dot-matrix");
  for (const value of [undefined, null, "", "Dot-Matrix", " dot-matrix", "unknown", 42, { id: "dot-matrix" }]) assert.equal(resolveDesign(value), "classic");
});

test("public paths rewrite to the active design or the default", () => {
  assert.deepEqual(decideRoute({ ...base, pathname: "/" }), { kind: "rewrite", pathname: "/designs/dot-matrix", clearPreview: false });
  assert.deepEqual(decideRoute({ ...base, pathname: "/projects" }), { kind: "rewrite", pathname: "/designs/dot-matrix/projects", clearPreview: false });
  assert.deepEqual(decideRoute({ ...base, pathname: "/", activeDesign: "nope" }), { kind: "rewrite", pathname: "/designs/classic", clearPreview: false });
});

test("case studies follow the active or preview design, including direct links", () => {
  const pathname = "/projects/siaga";
  assert.deepEqual(decideRoute({ ...base, pathname, activeDesign: "classic" }), { kind: "rewrite", pathname: "/designs/classic/projects/siaga", clearPreview: false });
  assert.deepEqual(decideRoute({ ...base, pathname, previewDesign: "classic", hasAdminSession: true }), { kind: "rewrite", pathname: "/designs/classic/projects/siaga", clearPreview: false });
  assert.deepEqual(decideRoute({ ...base, pathname, previewDesign: "classic" }), { kind: "redirect", pathname: "/projects", clearPreview: true });
  assert.deepEqual(decideRoute({ ...base, pathname: "/designs/classic/projects/siaga" }), { kind: "not-found" });
  assert.deepEqual(decideRoute({ ...base, pathname: "/projects/unknown" }), { kind: "next" });
  assert.deepEqual(decideRoute({ ...base, pathname: "/projects/siaga/extra" }), { kind: "next" });
});

test("preview needs an admin session and a known id, otherwise it is cleared", () => {
  assert.deepEqual(decideRoute({ ...base, pathname: "/", previewDesign: "classic", hasAdminSession: true }), { kind: "rewrite", pathname: "/designs/classic", clearPreview: false });
  assert.deepEqual(decideRoute({ ...base, pathname: "/", previewDesign: "classic" }), { kind: "rewrite", pathname: "/designs/dot-matrix", clearPreview: true });
  assert.deepEqual(decideRoute({ ...base, pathname: "/projects", previewDesign: "ghost", hasAdminSession: true }), { kind: "rewrite", pathname: "/designs/dot-matrix/projects", clearPreview: true });
});

test("internal design paths open only in development", () => {
  assert.deepEqual(decideRoute({ ...base, pathname: "/designs/dot-matrix", dev: true }), { kind: "next" });
  assert.deepEqual(decideRoute({ ...base, pathname: "/designs/dot-matrix/projects" }), { kind: "not-found" });
  assert.deepEqual(decideRoute({ ...base, pathname: "/designs/classic", hasAdminSession: true }), { kind: "not-found" });
  assert.deepEqual(decideRoute({ ...base, pathname: "/admin" }), { kind: "next" });
});

test("reads the store id from the EDGE_CONFIG connection string", () => {
  assert.equal(edgeConfigId("https://edge-config.vercel.com/ecfg_abc123?token=t"), "ecfg_abc123");
  assert.equal(edgeConfigId("https://global-config.vercel.com/ecfg_abc123?token=t"), "ecfg_abc123");
  for (const value of [undefined, "", "not a url", "https://example.com/"]) assert.equal(edgeConfigId(value), null);
});

test("reads the store from GLOBAL_CONFIG, falling back to EDGE_CONFIG", () => {
  assert.equal(edgeConfigConnection({ GLOBAL_CONFIG: "g", EDGE_CONFIG: "e" }), "g");
  assert.equal(edgeConfigConnection({ EDGE_CONFIG: "e" }), "e");
  assert.equal(edgeConfigConnection({}), undefined);
});
