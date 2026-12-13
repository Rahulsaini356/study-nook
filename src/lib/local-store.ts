import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { StudyAction } from '@/types/actions';
import type { StudyNookDatabase } from '@/types/study-nook';
import {
  createDefaultDatabase,
  DEFAULT_NOTIFICATION_SETTINGS,
} from './default-data';
import { applyStudyAction } from './mutations';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'study-nook-db.json');

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureDbFile(): Promise<StudyNookDatabase> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StudyNookDatabase;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.subjects)) {
      throw new Error('Invalid local database structure');
    }
    parsed.settings.notifications = {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(parsed.settings.notifications ?? {}),
      dismissed_keys: parsed.settings.notifications?.dismissed_keys ?? [],
    };
    return parsed;
  } catch {
    const initial = createDefaultDatabase();
    await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

export async function readExistingLocalDatabaseIfPresent(): Promise<StudyNookDatabase | null> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StudyNookDatabase;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.subjects)) {
      return null;
    }
    parsed.settings.notifications = {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(parsed.settings.notifications ?? {}),
      dismissed_keys: parsed.settings.notifications?.dismissed_keys ?? [],
    };
    return parsed;
  } catch {
    return null;
  }
}

export async function readLocalDatabase(): Promise<StudyNookDatabase> {
  return ensureDbFile();
}

export async function mutateLocalDatabase(action: StudyAction): Promise<StudyNookDatabase> {
  const run = writeQueue.then(async () => {
    const current = await ensureDbFile();
    const next = applyStudyAction(current, action);
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(next, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
    return next;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function getLocalDbPath(): string {
  return DB_FILE;
}
