import { assertProfile, type Profile } from "../core/profile.ts";
import type { Storage, Snapshot } from "./contracts.ts";
const key = "prism-nexus-v1";
async function read(): Promise<Snapshot | null> {
  const s = localStorage.getItem(key);
  if (!s) return null;
  const item = JSON.parse(s);
  if (!Number.isSafeInteger(item.revision) || item.revision < 1)
    throw Error("Révision invalide");
  return { revision: item.revision, profile: assertProfile(item.profile) };
}
export const storage: Storage = {
  read,
  async write(profile: Profile, expected: number) {
    const action = async () => {
      const current = await read();
      if ((current?.revision ?? 0) !== expected)
        throw Error("Sauvegarde modifiée ailleurs : rechargez la page.");
      const next = { revision: expected + 1, profile: assertProfile(profile) };
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    };
    if (typeof navigator !== "undefined" && navigator.locks)
      return navigator.locks.request(key, action);
    return action(); // same-tab lock is provided by Zustand; cross-tab lock requires Web Locks.
  },
};
