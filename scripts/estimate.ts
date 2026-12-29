import fs from "node:fs";
import { registry } from "../src/machines/registry.ts";
import { simulate } from "../src/engine/simulation.ts";
const n = Number(process.argv[2] ?? 10000),
  seed = Number(process.argv[3] ?? 42),
  m = registry.get("crystal-rush");
const results: Record<string, ReturnType<typeof simulate>> = {};
for (const p of m.difficulties) {
  const r = simulate(m, p, n, seed);
  results[p.id] = r;
  console.log(p.id, r.returnEstimate, r.winFrequency, r.volatility, r.aborted);
}
fs.writeFileSync(
  "docs/simulation-" + n + "-seed" + seed + ".json",
  JSON.stringify(results, null, 2),
);
fs.writeFileSync(
  "src/machines/estimates.ts",
  "export const estimates:Record<string,Record<string,{returnEstimate:number;winFrequency:number;completed:number;volatility:number}>>=" +
    JSON.stringify(
      {
        [m.id]: Object.fromEntries(
          Object.entries(results).map(([k, v]) => [
            k,
            {
              returnEstimate: v.returnEstimate,
              winFrequency: v.winFrequency,
              completed: v.completed,
              volatility: v.volatility,
            },
          ]),
        ),
      },
      null,
      2,
    ) +
    ";\n",
);
