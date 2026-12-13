import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createDatabase } from '../../src/db/database';

export interface TestDbContext {
  db: DatabaseSync;
  cleanup: () => void;
}

/**
 * Creates an isolated file-backed SQLite database in the OS temp directory.
 * Avoids in-memory DBs as required by the kata specification.
 */
export function createTestDb(prefix = 'ticketvault-test-'): TestDbContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dbPath = path.join(dir, 'test.db');
  const db = createDatabase(dbPath);

  return {
    db,
    cleanup: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
