import test from "node:test";
import assert from "node:assert/strict";
import { registry } from "../src/machines/registry.ts";
import { validateConfig } from "../src/engine/validate.ts";
test("nebula-forge config", () =>
  assert.equal(
    validateConfig(registry.get("nebula-forge")).id,
    "nebula-forge",
  ));
