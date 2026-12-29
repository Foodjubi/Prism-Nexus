import fs from "node:fs";
import path from "node:path";
const id = process.argv[process.argv.indexOf("--id") + 1];
if (
  !/^[a-z][a-z0-9-]{0,60}$/.test(id ?? "") ||
  ["template", "crystal-rush"].includes(id)
)
  throw Error("Utilisation : npm run create-machine -- --id cosmic-vault");
const folder = path.join("src/machines", id);
if (fs.existsSync(folder)) throw Error("Machine existante");
const registry = "src/machines/registry.ts",
  old = fs.readFileSync(registry, "utf8"),
  variable = "machine_" + id.replaceAll("-", "_");
if (old.includes(variable)) throw Error("Identifiant déjà présent");
fs.cpSync("src/machines/template", folder, { recursive: true });
const title = id
  .split("-")
  .map((x) => x[0].toUpperCase() + x.slice(1))
  .join(" ");
const config = path.join(folder, "machine.config.ts");
fs.writeFileSync(
  config,
  fs
    .readFileSync(config, "utf8")
    .replace(/id:\s*["']crystal-rush["']/, "id: " + JSON.stringify(id))
    .replace(/name:\s*["']Crystal Rush["']/, "name: " + JSON.stringify(title))
    .replace(/unlockLevel:\s*1\b/, "unlockLevel: 5"),
);
const themeFile = path.join(folder, "theme.config.ts");
fs.writeFileSync(
  themeFile,
  fs
    .readFileSync(themeFile, "utf8")
    .replace(
      /logo:\s*["']CRYSTAL RUSH["']/,
      "logo: " + JSON.stringify(title.toUpperCase()),
    ),
);
if (!fs.readFileSync(config, "utf8").includes(JSON.stringify(id)))
  throw Error("Échec du modèle de configuration");
fs.writeFileSync(
  registry,
  `import {machine as ${variable}} from './${id}/machine.config.ts';\n` +
    old +
    `\nregistry.register(${variable});\n`,
);
fs.writeFileSync(
  "tests/" + id + ".test.ts",
  `import test from 'node:test';import assert from 'node:assert/strict';import {registry} from '../src/machines/registry.ts';import {validateConfig} from '../src/engine/validate.ts';test('${id} config',()=>assert.equal(validateConfig(registry.get('${id}')).id,'${id}'));\n`,
);
console.log(
  "Machine créée : " + folder + " — personnalisez thème, textes et assets.",
);
