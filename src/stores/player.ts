import {prepareOffline,adminReserve,publishOffline,type OfflineConfig} from "../v51/config.ts";
import { create } from "zustand";
import { createV4Profile, migrateV4 } from "../v4/state.ts";
import { migrateV3 } from "../core/migrate-v3.ts";
import { storage,adminStorage } from "../database/storage";
import {
  assertProfile,transaction,
  createProfile,
  duplicate,
  type Profile,
} from "../core/profile.ts";
import { uniqueId } from "../services/random.ts";
interface State {
  profile: Profile | null;
  admin:boolean;
  switchAdmin:(enable:boolean)=>Promise<void>;
  applyToPlayer:(draft:OfflineConfig)=>Promise<void>;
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
function fillReserve(p:Profile){const reserve=adminReserve(p);const balance=BigInt(p.balance);if(balance<reserve)transaction(p,"progress",reserve-balance,Date.now(),uniqueId(),undefined,"admin-local-reserve");}
export const usePlayer = create<State>((set, get) => ({
  profile: null,
  admin:false,
  revision: 0,
  loading: true,
  busy: false,
  error: "",
  async load() {
    set({ loading: true, error: "" });
    try {
      const s = await (get().admin?adminStorage:storage).read();
      set({ profile: s ? prepareOffline(migrateV4(migrateV3(s.profile))) : null, revision: s?.revision ?? 0 });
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
        prepareOffline(createV4Profile(name, uniqueId())),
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
      const q=duplicate(profile);if(get().admin)fillReserve(q);
      const r = fn(q);if(get().admin)fillReserve(r.profile);
      if (r.profile.v4 && profile.v4) r.profile.v4.profileRevision = Math.max(r.profile.v4.profileRevision,profile.v4.profileRevision+1);
      const s = await (get().admin?adminStorage:storage).write(r.profile, revision);
      set(s);
      return r.value;
    } finally {
      set({ busy: false });
    }
  },
  async switchAdmin(enable) {
    if(get().busy||get().admin===enable)return;
    const current=get().profile;if(!current)throw Error("Profil absent");
    set({busy:true});
    try{
      const target=enable?adminStorage:storage;
      const snap=await target.read();
      if(!snap&&!enable)throw Error("Profil personnel absent");
      let p=snap?prepareOffline(migrateV4(migrateV3(snap.profile))):prepareOffline(createV4Profile("Administrateur local","admin-local-"+uniqueId()));
      if(enable){if(!snap&&current.offline)publishOffline(p,current.offline);fillReserve(p);}
      const saved=await target.write(p,snap?.revision??0);
      set({...saved,admin:enable,error:""});
    }finally{set({busy:false});}
  },
  async applyToPlayer(draft){
    if(get().busy||!get().admin)throw Error("Administration locale requise");
    set({busy:true});
    try{const s=await storage.read();if(!s)throw Error("Profil personnel absent");const p=publishOffline(prepareOffline(migrateV4(migrateV3(s.profile))),draft);await storage.write(p,s.revision);}finally{set({busy:false});}
  },
  async importSave(json) {
    if (get().busy) throw Error("Veuillez patienter");
    set({ busy: true });
    try {
      const p = prepareOffline(migrateV4(migrateV3(assertProfile(JSON.parse(json)))));
      if(get().admin)fillReserve(p);
      // Sandbox exports cannot replace the personal wallet.
      if(!get().admin&&p.id.startsWith("admin-local-"))throw Error("Une sauvegarde administrateur ne peut pas remplacer le profil personnel.");
      if(get().admin&&!p.id.startsWith("admin-local-"))throw Error("Importez uniquement une sauvegarde administrateur dans cette zone de test.");
      const s = await (get().admin?adminStorage:storage).write(p,get().revision);
      set(s);
    } finally {
      set({ busy: false });
    }
  },
}));
