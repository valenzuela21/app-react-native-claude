import type { SQLiteDatabase } from 'expo-sqlite';

import {
  CREATE_LOCATION_RECORDS_TABLE,
  CREATE_RETENTION_INDEX,
  CREATE_SYNC_STATUS_INDEX,
  CREATE_VEHICLE_INDEX,
} from '../schemas/location.schema';

/**
 * Ordered schema migrations, applied with SQLite's `user_version` pragma.
 *
 * Rules:
 *  - never edit a released migration, append a new one;
 *  - migrations must be additive so that queued, unsynchronized records survive
 *    an application update.
 */

export interface Migration {
  readonly version: number;
  readonly up: (db: SQLiteDatabase) => Promise<void>;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    up: async (db) => {
      await db.execAsync(CREATE_LOCATION_RECORDS_TABLE);
      await db.execAsync(CREATE_SYNC_STATUS_INDEX);
      await db.execAsync(CREATE_VEHICLE_INDEX);
      await db.execAsync(CREATE_RETENTION_INDEX);
    },
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS.reduce(
  (highest, migration) => Math.max(highest, migration.version),
  0
);

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion >= LATEST_SCHEMA_VERSION) {
    return;
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) {
      continue;
    }

    await migration.up(db);
    // `PRAGMA user_version` does not accept a bound parameter, and the value is
    // an integer literal from this module rather than user input.
    await db.execAsync(`PRAGMA user_version = ${migration.version}`);
  }
}
