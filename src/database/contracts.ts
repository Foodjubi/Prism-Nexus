import type { Profile } from "../core/profile.ts";
export interface Snapshot {
  revision: number;
  profile: Profile;
}
export interface Storage {
  read(): Promise<Snapshot | null>;
  write(profile: Profile, expected: number): Promise<Snapshot>;
}
