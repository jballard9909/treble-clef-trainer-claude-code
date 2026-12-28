import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { getHighScore, saveHighScoreIfBetter } from './highScore';

export interface RoundScore {
  correct: number;
  total: number;
}

export interface SubmitResult {
  isNewHighScore: boolean;
  bestCorrect: number;
  bestTotal: number;
}

/**
 * The signed-in user's best round so far, or null if they have none.
 * Ordered by correct desc, then total asc so ties break toward higher accuracy.
 */
export async function fetchBestScore(
  user: User | null,
): Promise<RoundScore | null> {
  if (!user) {
    const hs = getHighScore();
    return hs ? { correct: hs.correct, total: hs.total } : null;
  }

  const { data, error } = await supabase
    .from('game_scores')
    .select('correct,total')
    .eq('user_id', user.id)
    .order('correct', { ascending: false })
    .order('total', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? { correct: data.correct, total: data.total } : null;
}

/**
 * Record a completed round. Signed in -> insert a game_scores row and compare
 * against the previous best. Signed out -> localStorage via highScore.ts.
 * classId puts the round on that class's leaderboard; null keeps it personal.
 * "New high score" uses the Phase 1 metric: strictly more correct (ties don't win).
 */
export async function submitRoundScore(
  score: RoundScore,
  user: User | null,
  classId: string | null,
): Promise<SubmitResult> {
  if (!user) {
    const { isNewHighScore, highScore } = saveHighScoreIfBetter(score);
    return {
      isNewHighScore,
      bestCorrect: highScore.correct,
      bestTotal: highScore.total,
    };
  }

  const prev = await fetchBestScore(user);

  const { error } = await supabase.from('game_scores').insert({
    user_id: user.id,
    class_id: classId,
    correct: score.correct,
    total: score.total,
  });
  if (error) throw error;

  const isNewHighScore = !prev || score.correct > prev.correct;
  const best = isNewHighScore ? score : prev;

  return {
    isNewHighScore,
    bestCorrect: best.correct,
    bestTotal: best.total,
  };
}
