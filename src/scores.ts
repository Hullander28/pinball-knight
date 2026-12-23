export type RankGrade = "S" | "A" | "B" | "C";

export interface ScoreEntry {
  initials: string;
  score: number;
  world: number;
  rank: RankGrade;
  date: string;
}

export interface RankInput {
  score: number;
  secrets: number;
  bosses: number;
  lives: number;
  victory: boolean;
}

const STORAGE_KEY = "pinball-knight-highscores-v1";
const MAX_SCORES = 10;

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeEntry)
      .filter((entry): entry is ScoreEntry => entry !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_SCORES);
  } catch {
    return [];
  }
}

export function saveScores(entries: ScoreEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_SCORES)));
}

export function qualifies(score: number, board = loadScores()): boolean {
  if (score <= 0) return false;
  if (board.length < MAX_SCORES) return true;
  return score > board[board.length - 1].score;
}

export function insertScore(entry: ScoreEntry): ScoreEntry[] {
  const next = [...loadScores(), normalizeEntry(entry)].filter((item): item is ScoreEntry => item !== null);
  next.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  const trimmed = next.slice(0, MAX_SCORES);
  saveScores(trimmed);
  return trimmed;
}

export function gradeRun(input: RankInput): RankGrade {
  let points = 0;
  if (input.score >= 36000) points += 4;
  else if (input.score >= 22000) points += 3;
  else if (input.score >= 12000) points += 2;
  else if (input.score >= 5000) points += 1;
  points += Math.min(3, input.secrets);
  points += Math.min(3, input.bosses);
  points += Math.min(3, input.lives);
  if (input.victory) points += 2;
  if (points >= 11) return "S";
  if (points >= 8) return "A";
  if (points >= 5) return "B";
  return "C";
}

export function cleanInitials(value: string): string {
  const chars = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  return (chars + "AAA").slice(0, 3);
}

function normalizeEntry(value: unknown): ScoreEntry | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<ScoreEntry>;
  const score = Math.max(0, Math.floor(Number(row.score) || 0));
  const world = Math.max(1, Math.min(3, Math.floor(Number(row.world) || 1)));
  const rank = row.rank === "S" || row.rank === "A" || row.rank === "B" || row.rank === "C" ? row.rank : "C";
  return {
    initials: cleanInitials(String(row.initials ?? "AAA")),
    score,
    world,
    rank,
    date: typeof row.date === "string" ? row.date : new Date().toISOString(),
  };
}
