import type { LeaderboardRow } from './models';
import { supabase } from './supabase';

const GLOBAL_LIMIT = 100;

/**
 * Best score per player: correct desc, then accuracy desc, then earliest.
 * Pass a class id for that class's board, or null for the global top 100.
 */
export async function fetchLeaderboard(
  classId: string | null,
): Promise<LeaderboardRow[]> {
  const base =
    classId === null
      ? supabase.from('leaderboard').select('*').limit(GLOBAL_LIMIT)
      : supabase.from('class_leaderboard').select('*').eq('class_id', classId);

  const { data, error } = await base
    .order('correct', { ascending: false })
    .order('accuracy', { ascending: false, nullsFirst: false })
    .order('achieved_at', { ascending: true })
    .overrideTypes<LeaderboardRow[], { merge: false }>();
  if (error) throw error;
  return data;
}
