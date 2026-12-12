import fs from 'node:fs';
import path from 'node:path';
import { CustomWordPack, GameType, LeaderboardEntry } from './types.js';

interface PersistedData {
  leaderboard: Record<string, LeaderboardEntry>;
  customWords: CustomWordPack;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'clubhouse-data.json');

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const CLOUD_KEY = 'grassp_playground_data_v1';

const DEFAULT_DATA: PersistedData = {
  leaderboard: {},
  customWords: {
    sketchWords: [],
    imposterPairs: [],
  },
};

let cache: PersistedData | null = null;
let cloudLoaded = false;

async function syncFromCloud(): Promise<void> {
  if (cloudLoaded || !UPSTASH_URL || !UPSTASH_TOKEN) return;
  cloudLoaded = true;
  try {
    const res = await fetch(`${UPSTASH_URL}/get/${CLOUD_KEY}`, {
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
    });
    if (!res.ok) return;
    const json = (await res.json()) as { result?: string | null };
    if (json.result) {
      const parsed = JSON.parse(json.result) as Partial<PersistedData>;
      cache = {
        leaderboard: parsed.leaderboard ?? {},
        customWords: {
          sketchWords: parsed.customWords?.sketchWords ?? [],
          imposterPairs: parsed.customWords?.imposterPairs ?? [],
        },
      };
    }
  } catch (err) {
    console.error('Failed to sync from cloud store:', err);
  }
}

function syncToCloud(data: PersistedData): void {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return;
  fetch(`${UPSTASH_URL}/set/${CLOUD_KEY}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(JSON.stringify(data)),
  }).catch((err) => {
    console.error('Failed to persist to cloud store:', err);
  });
}

// Kick off cloud hydration at server startup if configured
void syncFromCloud();

function ensureLoaded(): PersistedData {
  if (cache) return cache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      cache = {
        leaderboard: parsed.leaderboard ?? {},
        customWords: {
          sketchWords: parsed.customWords?.sketchWords ?? [],
          imposterPairs: parsed.customWords?.imposterPairs ?? [],
        },
      };
      return cache;
    }
  } catch (err) {
    console.error('Failed to load persisted data, using defaults:', err);
  }
  cache = structuredClone(DEFAULT_DATA);
  return cache;
}

function save(): void {
  if (!cache) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(cache, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save persisted data:', err);
  }
  syncToCloud(cache);
}

export function getLeaderboard(): LeaderboardEntry[] {
  const data = ensureLoaded();
  return Object.values(data.leaderboard)
    .sort((a, b) => b.totalScore - a.totalScore || (b.sketchWins + b.imposterWins + b.unoWins) - (a.sketchWins + a.imposterWins + a.unoWins))
    .slice(0, 30);
}

export function recordGameResult(
  playerScores: { name: string; points: number; isWinner: boolean }[],
  game: Exclude<GameType, 'lobby'>
): void {
  const data = ensureLoaded();
  for (const entry of playerScores) {
    const key = entry.name.trim().toLowerCase();
    if (!key) continue;
    const existing = data.leaderboard[key] ?? {
      name: entry.name.trim(),
      totalScore: 0,
      sketchWins: 0,
      imposterWins: 0,
      unoWins: 0,
      gamesPlayed: 0,
    };
    existing.name = entry.name.trim();
    existing.totalScore += Math.max(0, Math.round(entry.points));
    existing.gamesPlayed += 1;
    if (entry.isWinner) {
      if (game === 'sketch') existing.sketchWins += 1;
      if (game === 'imposter') existing.imposterWins += 1;
      if (game === 'uno') existing.unoWins += 1;
    }
    data.leaderboard[key] = existing;
  }
  save();
}

export function getGlobalCustomWords(): CustomWordPack {
  const data = ensureLoaded();
  return structuredClone(data.customWords);
}

export function saveGlobalCustomWords(pack: CustomWordPack): void {
  const data = ensureLoaded();
  data.customWords = {
    sketchWords: pack.sketchWords.slice(0, 100),
    imposterPairs: pack.imposterPairs.slice(0, 100),
  };
  save();
}
