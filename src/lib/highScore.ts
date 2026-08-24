const STORAGE_KEY = 'trebleClefTrainer.highScore';

export interface HighScore {
  correct: number;
  total: number;
  achievedAt: string;
}

export function getHighScore(): HighScore | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HighScore) : null;
  } catch {
    return null;
  }
}

export function saveHighScoreIfBetter(candidate: {
  correct: number;
  total: number;
}): { isNewHighScore: boolean; highScore: HighScore } {
  const existing = getHighScore();
  const isNewHighScore = !existing || candidate.correct > existing.correct;
  const highScore: HighScore = isNewHighScore
    ? { ...candidate, achievedAt: new Date().toISOString() }
    : existing;
  if (isNewHighScore) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(highScore));
    } catch {
      // storage unavailable/full — fail soft, score just won't persist
    }
  }
  return { isNewHighScore, highScore };
}
