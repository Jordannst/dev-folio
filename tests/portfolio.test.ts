import assert from "node:assert/strict";
import test from "node:test";
import { filterProjects } from "../src/data/portfolio.ts";
import { searchCommands } from "../src/lib/commands.ts";
import { commands } from "../src/designs/classic/commands.ts";

test("filters include overlapping projects once and preserve source order", () => {
  assert.deepEqual(filterProjects("all").map(p => p.slug), ["siaga", "contextual-rag-chat", "sorea-umkm-agent", "kassentix-pos", "klk-invoice-system"]);
  assert.deepEqual(filterProjects("ai").map(p => p.slug), ["siaga", "contextual-rag-chat", "sorea-umkm-agent", "kassentix-pos"]);
  assert.deepEqual(filterProjects("business").map(p => p.slug), ["sorea-umkm-agent", "kassentix-pos", "klk-invoice-system"]);
});

test("command search normalizes whitespace/case and handles empty or unmatched input", () => {
  assert.deepEqual(searchCommands(commands, "  sKiLlS "), [{ label: "Skills", href: "/#skills" }]);
  assert.equal(searchCommands(commands, "").length, 6);
  assert.deepEqual(searchCommands(commands, "does not exist"), []);
  assert.deepEqual(searchCommands(commands, "Projects"), [{ label: "Selected Projects", href: "/#projects" }]);
});
