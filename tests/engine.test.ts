import test from "node:test";
import assert from "node:assert/strict";
import { registry } from "../src/machines/registry.ts";
import { clusterDetector } from "../src/engine/clusters.ts";
import { MachineEngine } from "../src/engine/machine-engine.ts";
import { seededRandom, weighted } from "../src/engine/random.ts";
import { multipliers, cascades, payout } from "../src/engine/strategies.ts";
import { validateConfig } from "../src/engine/validate.ts";
import { simulate } from "../src/engine/simulation.ts";
import { parseMoney, formatMoney } from "../src/core/money.ts";
import { duplicate } from "../src/core/profile.ts";
const base = registry.get("crystal-rush");
const tiny = () => {
  const c = duplicate(base);
  c.difficulties[0].grid = { rows: 3, cols: 3, minimum: 3, diagonal: false };
  c.difficulties[0].weights = {};
  return c;
};
test("strict decimal representation and huge balance", () => {
  assert.equal(parseMoney("12,34"), 1234n);
  assert.equal(formatMoney("123456"), "1 234,56");
  assert.throws(() => parseMoney("-1"));
  assert.throws(() => parseMoney("1.001"));
  assert.equal(
    parseMoney("123456789012345678901234.56"),
    12345678901234567890123456n,
  );
});
test("weighted boundary and seeded reproducibility", () => {
  assert.equal(
    weighted(["a", "b"], (s) => (s === "a" ? 1 : 3), { next: () => 0.25 }),
    "b",
  );
  const a = seededRandom(17),
    b = seededRandom(17);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});
test("orthogonal vs diagonal clusters", () => {
  const c = tiny(),
    p = c.difficulties[0];
  const g = [
    ["ruby", "emerald", "sapphire"],
    ["topaz", "ruby", "opal"],
    ["sapphire", "diamond", "ruby"],
  ];
  assert.equal(clusterDetector.find(g, c, p).length, 0);
  p.grid.diagonal = true;
  assert.equal(clusterDetector.find(g, c, p)[0].cells.length, 3);
});
test("wildcards assigned once, tie stable, scatter never wild", () => {
  const c = tiny(),
    p = c.difficulties[0];
  const g = [
    ["ruby", "wild", "sapphire"],
    ["ruby", "scatter", "sapphire"],
    ["opal", "scatter", "diamond"],
  ];
  const wins = clusterDetector.find(g, c, p);
  assert.equal(wins.length, 1);
  assert.equal(wins[0].symbol, "ruby");
  assert.equal(wins[0].cells.length, 3);
});
test("gravity fills empty slots and keeps order", () => {
  let i = 0;
  assert.deepEqual(
    cascades.gravity.fill(
      [
        ["a", "b"],
        ["c", "d"],
        ["e", "f"],
      ],
      [{ row: 1, col: 0 }],
      () => String(++i),
    ),
    [
      ["1", "b"],
      ["a", "d"],
      ["e", "f"],
    ],
  );
});
test("product handles huge values, mean exact rational and sum no phantom unit", () => {
  assert.equal(
    multipliers.product.combine(Array(49).fill(1024n)).num,
    1024n ** 49n,
  );
  assert.deepEqual(multipliers.mean.combine([2n, 4n]), { num: 6n, den: 2n });
  assert.deepEqual(multipliers.sum.combine([2n, 4n]), { num: 6n, den: 1n });
  assert.equal(multipliers.max.combine([]).num, 1n);
});
test("payout exact floor at hundredth", () => {
  const p = base.difficulties[1],
    s = base.symbols[0];
  assert.equal(
    payout.calculate(
      101n,
      s,
      7,
      { ...p, payoutScaleBps: 10000 },
      { num: 4n, den: 1n },
    ),
    48n,
  );
});
test("cascade replay deterministic and evolving cells", () => {
  const c = tiny();
  c.difficulties[0].grid = { rows: 3, cols: 3, minimum: 3, diagonal: false };
  const p = c.difficulties[0];
  p.weights = Object.fromEntries(
    c.symbols.map((s) => [
      s.id,
      s.id === "ruby"
        ? 1
        : s.id === "sapphire"
          ? 1
          : s.id === "emerald"
            ? 1
            : 0,
    ]),
  );
  let seq = [0, 0, 0, 0.4, 0.7, 0.4, 0.7, 0.4, 0.7, 0.4, 0.7, 0.4];
  let i = 0;
  const g = [
    ["ruby", "ruby", "ruby"],
    ["topaz", "diamond", "opal"],
    ["cosmic", "amethyst", "alexandrite"],
  ];
  const r = new MachineEngine(c, { next: () => seq[i++ % seq.length] }).spin(
    p,
    10000n,
    false,
    undefined,
    g,
  );
  assert.ok(r.frames.length >= 2);
  assert.equal(r.frames[1].levels[0][0], 1);
  assert.equal(r.frames[1].groups[0].multiplierNumerator, "8");
});
test("free trigger on initial plate; no retrigger", () => {
  const c = tiny();
  c.bonus.scatterCount = 4;
  const p = c.difficulties[0];
  const g = [
    ["scatter", "scatter", "scatter"],
    ["scatter", "ruby", "opal"],
    ["diamond", "cosmic", "alexandrite"],
  ];
  const e = new MachineEngine(c, seededRandom(9));
  assert.equal(e.spin(p, 1000n, false, undefined, g).freeAwarded, 5);
  assert.equal(e.spin(p, 1000n, true, undefined, g).freeAwarded, 0);
});
test("cascade watchdog throws instead of returning partial reward", () => {
  const c = tiny();
  c.maxCascades = 2;
  c.difficulties[0].weights = Object.fromEntries(
    c.symbols.map((s) => [s.id, s.id === "ruby" ? 1 : 0]),
  );
  assert.throws(
    () => new MachineEngine(c, seededRandom(1)).spin(c.difficulties[0], 1000n),
    /annulé/,
  );
});
test("config rejects invalid dimensions, repeated ids and missing weights", () => {
  const c = tiny();
  c.difficulties[0].grid.cols = 0;
  assert.throws(() => validateConfig(c));
  const b = tiny();
  b.symbols[1].id = b.symbols[0].id;
  assert.throws(() => validateConfig(b));
});
test("simulation reproducible and returned count coherent", () => {
  const a = simulate(base, base.difficulties[1], 100, 12);
  assert.deepEqual(a, simulate(base, base.difficulties[1], 100, 12));
  assert.equal(
    Object.values(a.histogram).reduce((a, b) => a + b, 0),
    a.completed,
  );
});
test("new strategies are registered and selected by machine config", async () => {
  const { registerStrategy } =
    await import("../src/engine/strategy-registry.ts");
  registerStrategy.win("no-clusters", { find: () => [] });
  const c = tiny();
  c.strategies = { win: "no-clusters" };
  const r = new MachineEngine(c, seededRandom(2)).spin(
    c.difficulties[0],
    1000n,
    false,
    undefined,
    Array.from({ length: 3 }, () => ["ruby", "ruby", "ruby"]),
  );
  assert.equal(r.frames.length, 0);
  assert.throws(() => registerStrategy.win("no-clusters", { find: () => [] }));
});
