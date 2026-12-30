import * as SQLite from "expo-sqlite";
import { assertProfile, type Profile } from "../core/profile.ts";
import type { Storage, Snapshot } from "./contracts.ts";
function createStorage(name:string):Storage{
const ready = SQLite.openDatabaseAsync(name).then(async (db) => {
  await db.execAsync("PRAGMA journal_mode = WAL;");
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  if ((row?.user_version ?? 0) > 2)
    throw Error("Sauvegarde créée par une version plus récente");
  if ((row?.user_version ?? 0) === 0)
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(
        "CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL); PRAGMA user_version=1;",
      );
    });
  if ((row?.user_version ?? 0) < 2)
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync("CREATE TABLE IF NOT EXISTS commits (revision INTEGER PRIMARY KEY, committed_at INTEGER NOT NULL); PRAGMA user_version=2;");
    });
  return db;
});
return {
  async read() {
    const db = await ready;
    const row = await db.getFirstAsync<{ revision: number; payload: string }>(
      "SELECT revision,payload FROM snapshot WHERE id=1",
    );
    return row
      ? {
          revision: row.revision,
          profile: assertProfile(JSON.parse(row.payload)),
        }
      : null;
  },
  async write(profile: Profile, expected: number) {
    const db = await ready;
    const payload = JSON.stringify(assertProfile(profile));
    let result: Snapshot | undefined;
    await db.withExclusiveTransactionAsync(async (tx) => {
      const row = await tx.getFirstAsync<{ revision: number }>(
        "SELECT revision FROM snapshot WHERE id=1",
      );
      if ((row?.revision ?? 0) !== expected)
        throw Error("Sauvegarde modifiée ailleurs : rechargez.");
      await tx.runAsync(
        "INSERT INTO snapshot (id,revision,payload) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload",
        expected + 1,
        payload,
      );
      await tx.runAsync("INSERT INTO commits (revision,committed_at) VALUES (?,?)",expected+1,Date.now());
      result = { revision: expected + 1, profile };
    });
    return result!;
  },
};

}
export const storage=createStorage("prism-nexus.db");
export const adminStorage=createStorage("prism-nexus-admin.db");
