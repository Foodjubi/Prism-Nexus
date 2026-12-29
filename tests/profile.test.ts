import test from "node:test";
import assert from "node:assert/strict";
import {
  createProfile,
  playTurn,
  assertProfile,
  spinDaily,
  dailyRemaining,
  DAILY_MS,
  claimReactor,
  buyCosmetic,
  duplicate,
} from "../src/core/profile.ts";
import { registry } from "../src/machines/registry.ts";
import { seededRandom } from "../src/engine/random.ts";
const m = registry.get("crystal-rush"),
  p = m.difficulties[1];
test("initial balance, exact debit and single credit", () => {
  const q = createProfile("Foodjubi", "test", 0);
  const r = playTurn(q, m, p, 12345n, seededRandom(9), "one", 1);
  assert.equal(q.balance, "100000000");
  assert.equal(
    r.profile.transactions.filter((x) => x.kind === "bet").length,
    1,
  );
  assert.equal(
    BigInt(r.profile.balance),
    BigInt(q.balance) - 12345n + BigInt(r.turn.result.reward),
  );
  assertProfile(r.profile);
  assert.throws(() =>
    playTurn(r.profile, m, p, 12345n, seededRandom(9), "one", 2),
  );
});
test("reject negative, insufficient and below minimum bet", () => {
  const q = createProfile("P", "x", 0);
  for (const n of [-1n, 99n, 100000001n])
    assert.throws(() => playTurn(q, m, p, n, seededRandom(2), "r", 1));
  assert.equal(q.balance, "100000000");
});
test("free turn keeps original stake, no debit and persists remaining", () => {
  const q = createProfile("P", "x", 0);
  q.free = {
    remaining: 5,
    stake: "999",
    machine: m.id,
    profile: p.id,
    levels: [],
  };
  const r = playTurn(q, m, p, 1000000000n, seededRandom(5), "free", 1);
  assert.equal(r.turn.debit, "0");
  assert.equal(r.turn.stake, "999");
  assert.equal(r.profile.free?.remaining, 4);
  assertProfile(r.profile);
});
test("wheel exact cooldown, duplicate ID and timestamp rollback", () => {
  const q = createProfile("P", "x", 0),
    r = spinDaily(q, { next: () => 0 }, "d1", 100);
  assert.equal(r.profile.balance, "100500000");
  assert.equal(dailyRemaining(r.profile, 101), DAILY_MS - 1);
  assert.throws(() =>
    spinDaily(r.profile, { next: () => 0 }, "d2", 100 + DAILY_MS - 1),
  );
  assert.throws(() => spinDaily(r.profile, { next: () => 0 }, "d2", 99));
  assert.equal(
    spinDaily(r.profile, { next: () => 0 }, "d2", 100 + DAILY_MS).profile.daily
      .length,
    2,
  );
  assertProfile(r.profile);
});
test("duplicate daily cosmetic pays explicit 5000 tokens", () => {
  const q = createProfile("P", "x", 0),
    r = spinDaily(q, { next: () => 0.999 }, "r1", 0);
  assert.ok(r.profile.inventory.includes("nova"));
  const s = spinDaily(r.profile, { next: () => 0.999 }, "r2", DAILY_MS);
  assert.equal(s.profile.balance, "100500000");
  assertProfile(s.profile);
});
test("cosmetic buy and deterministic reactor reward", () => {
  let q = createProfile("P", "x", 0);
  q = buyCosmetic(q, "ice", "buy", 1);
  assert.ok(q.inventory.includes("ice"));
  assert.throws(() => buyCosmetic(q, "ice", "buy2", 2));
  q.fragments[m.id] = m.bonus.reactor.fragments;
  q = claimReactor(q, m, "reactor", 3);
  assert.equal(q.fragments[m.id], 0);
  assert.throws(() => claimReactor(q, m, "reactor2", 4));
  assertProfile(q);
});
test("invalid imported ledger is rejected", () => {
  const q = createProfile("P", "x", 0);
  const corrupt = duplicate(q);
  corrupt.balance = "1";
  assert.throws(() => assertProfile(corrupt));
});
test("near-continuous randomized property: all balances nonnegative and equal ledger", () => {
  let q = createProfile("P", "x", 0);
  const rng = seededRandom(678);
  for (let i = 0; i < 300; i++) {
    const selected = q.free
      ? m.difficulties.find((x) => x.id === q.free!.profile)!
      : m.difficulties[i % 4];
    const r = playTurn(
      q,
      m,
      selected,
      100n + BigInt(Math.floor(rng.next() * 1000)),
      rng,
      "r" + i,
      i + 1,
    );
    q = r.profile;
    assert.ok(BigInt(q.balance) >= 0n);
    assert.equal(
      BigInt(q.balance),
      q.transactions.reduce((a, t) => a + BigInt(t.amount), 0n),
    );
    assertProfile(q);
  }
});
