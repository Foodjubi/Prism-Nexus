import test from "node:test";
import assert from "node:assert/strict";
import {
  createProfile,
  discoverMachine,
  claimObjective,
  buyCosmetic,
  equipCosmetic,
  unequipCosmetic,
  assertProfile,
  completeReactor,
  reactorPattern,
} from "../src/core/profile.ts";
import { equippedCosmetic } from "../src/core/customization.ts";
import { registry } from "../src/machines/registry.ts";
const m = registry.get("crystal-rush");
test("optional discovery objective rewards only once", () => {
  const p = createProfile("Tester", "t", 1),
    d = discoverMachine(p, m),
    q = claimObjective(d, "discover-arcade", m, "objective", 2);
  assert.equal(BigInt(q.balance) - BigInt(d.balance), 250000n);
  assert.throws(() => claimObjective(q, "discover-arcade", m, "again", 3));
  assertProfile(q);
});
test("machine unlock uses level; second machine has independent configuration", () => {
  const p = createProfile("Tester", "t", 1),
    n = registry.get("nebula-forge");
  assert.throws(() => discoverMachine(p, n));
  p.xp = 200;
  assert.equal(discoverMachine(p, n).discovered?.[0], n.id);
  assert.equal(n.cascade, "gravity");
  assert.equal(n.difficulties[0].grid.rows, 5);
});
test("cosmetics equip by slot without affecting currency or math", () => {
  let p = createProfile("Tester", "t", 1);
  p = buyCosmetic(p, "aura", "a", 2);
  p = buyCosmetic(p, "board-solar", "b", 3);
  const balance = p.balance;
  p = equipCosmetic(p, "aura");
  p = equipCosmetic(p, "board-solar");
  assert.equal(equippedCosmetic(p, "avatar")?.id, "aura");
  assert.equal(equippedCosmetic(p, "board")?.id, "board-solar");
  assert.equal(p.balance, balance);
  p = unequipCosmetic(p, "board");
  assert.equal(equippedCosmetic(p, "board"), undefined);
  assertProfile(p);
});
test("reactor circuit rejects incorrect rotation and duplicate consumption", () => {
  let p = createProfile("Tester", "t", 1);
  p.fragments[m.id] = m.bonus.reactor.fragments;
  const target = reactorPattern(p, m);
  assert.throws(() =>
    completeReactor(
      p,
      m,
      target.map((x) => (x + 1) % 4),
      "bad",
    ),
  );
  const q = completeReactor(p, m, target, "good", 2);
  assert.equal(q.claimedReactors, 1);
  assert.equal(q.fragments[m.id], 0);
  assert.throws(() => completeReactor(q, m, reactorPattern(q, m), "second"));
  assertProfile(q);
});
test("legacy v1 profile remains valid without optional new fields", () => {
  const p = createProfile("Tester", "t", 1);
  delete p.equippedSlots;
  delete p.claimedObjectives;
  delete p.discovered;
  assertProfile(p);
});
