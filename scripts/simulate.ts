import { registry } from "../src/machines/registry.ts";
import { simulate } from "../src/engine/simulation.ts";
const [id = "prism-nexus-v3", profile = "standard", count = "10000", seed = "42"] =
  process.argv.slice(2);
const m = registry.get(id),
  p = m.difficulties.find((p) => p.id === profile);
if (!p) throw Error("Profil inconnu");
console.log(
  JSON.stringify(simulate(m, p, Number(count), Number(seed)), null, 2),
);
