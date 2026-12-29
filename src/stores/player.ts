import { create } from "zustand";
import { createV4Profile, migrateV4 } from "../v4/state.ts";
import { migrateV3 } from "../core/migrate-v3.ts";
import { storage } from "../database/storage";
import {
  assertProfile,
  createProfile,
  duplicate,
  type Profile,
} from "../core/profile.ts";
import { uniqueId } from "../services/random.ts";
interface State {
  profile: Profile | null;
  revision: number;
  loading: boolean;
  busy: boolean;
  error: string;
  load: () => Promise<void>;
  create: (name: string) => Promise<void>;
  update: <T>(
    fn: (profile: Profile) => { profile: Profile; value: T },
  ) => Promise<T>;
  importSave: (json: string) => Promise<void>;
}
export const usePlayer = create<State>((set, get) => ({
  profile: null,
  revision: 0,
  loading: true,
  busy: false,
  error: "",
  async load() {
    set({ loading: true, error: "" });
    try {
      const s = await storage.read();
      set({ profile: s ? migrateV4(migrateV3(s.profile)) : null, revision: s?.revision ?? 0 });
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ loading: false });
    }
  },
  async create(name) {
    if (get().busy || get().profile) throw Error("Profil déjà créé");
    set({ busy: true });
    try {
      const s = await storage.write(
        createV4Profile(name, uniqueId()),
        get().revision,
      );
      set(s);
    } finally {
      set({ busy: false });
    }
  },
  async update(fn) {
    const { profile, revision, busy } = get();
    if (busy || !profile) throw Error("Veuillez patienter");
    set({ busy: true });
    try {
      const r = fn(duplicate(profile));
      if (r.profile.v4 && profile.v4) r.profile.v4.profileRevision = Math.max(r.profile.v4.profileRevision,profile.v4.profileRevision+1);
      const s = await storage.write(r.profile, revision);
      set(s);
      return r.value;
    } finally {
      set({ busy: false });
    }
  },
  async importSave(json) {
    if (get().busy) throw Error("Veuillez patienter");
    set({ busy: true });
    try {
      const p = migrateV4(migrateV3(assertProfile(JSON.parse(json))));
      const s = await storage.write(p, get().revision);
      set(s);
    } finally {
      set({ busy: false });
    }
  },
}));
