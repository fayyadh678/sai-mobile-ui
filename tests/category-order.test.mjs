import test from "node:test";
import assert from "node:assert/strict";
import { moveCategory, parseCategoryOrder } from "../src/lib/category-order.ts";

const initial = ["waiting", "tasks", "agents", "email"];

test("category order accepts only a complete permutation of known IDs", () => {
  for (const bad of [null, "broken", "null", "{}", "[]", '["waiting","waiting","agents","email"]', '["waiting","tasks","agents","unknown"]']) {
    assert.deepEqual(parseCategoryOrder(bad, initial), initial);
  }
  const reordered = ["email", "waiting", "tasks", "agents"];
  assert.deepEqual(parseCategoryOrder(JSON.stringify(reordered), initial), reordered);
});

test("moving a category preserves all IDs and leaves the original array unchanged", () => {
  assert.deepEqual(moveCategory(initial, "email", 0), ["email", "waiting", "tasks", "agents"]);
  assert.deepEqual(moveCategory(initial, "waiting", 99), ["tasks", "agents", "email", "waiting"]);
  assert.deepEqual(moveCategory(initial, "tasks", -1), ["tasks", "waiting", "agents", "email"]);
  assert.deepEqual(initial, ["waiting", "tasks", "agents", "email"]);
});
