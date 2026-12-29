import { useSyncExternalStore } from "react";
import { registry } from "./registry.ts";
export function useMachines() {
  useSyncExternalStore(
    registry.subscribe,
    registry.getVersion,
    registry.getVersion,
  );
  return registry.list();
}
