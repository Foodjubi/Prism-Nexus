import {prism} from "./prism-v3/config.ts";
import { machine as machine_nebula_forge } from "./nebula-forge/machine.config.ts";
import { machine as crystalRush } from "./crystal-rush/machine.config.ts";
import type { MachineConfig } from "../engine/types.ts";
import { validateConfig } from "../engine/validate.ts";
export class MachineRegistry {
  private items = new Map<string, MachineConfig>();
  private listeners = new Set<() => void>();
  private version = 0;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getVersion = () => this.version;
  register(config: MachineConfig) {
    validateConfig(config);
    if (this.items.has(config.id)) throw Error("Machine déjà enregistrée");
    this.items.set(config.id, config);
    this.version++;
    this.listeners.forEach((listener) => listener());
  }
  list() {
    return [...this.items.values()];
  }
  get(id: string) {
    const c = this.items.get(id);
    if (!c) throw Error("Machine inconnue : " + id);
    return c;
  }
}
export const registry = new MachineRegistry();
registry.register(crystalRush);

registry.register(machine_nebula_forge);

registry.register(prism);
