import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface TeacherClass {
  id: string;
  name: string;
  joinCode: string;
  memberCount: number;
}

export interface RosterEntry {
  memberId: string;
  userId: string;
  nickname: string;
  hidden: boolean;
  roundsPlayed: number;
  bestCorrect: number | null;
}

function check(error: PostgrestError | null) {
  if (error) throw error;
}

/** RLS turns a forbidden or stale change into "0 rows", not an error. */
function checkChanged(rows: unknown[] | null) {
  if (!rows?.length) throw new Error('not_found');
}

export async function fetchMyClasses(): Promise<TeacherClass[]> {
  const { data, error } = await supabase.rpc('get_my_classes');
  if (error) throw error;
  return data.map((c) => ({
    id: c.id,
    name: c.name,
    joinCode: c.join_code,
    memberCount: c.member_count,
  }));
}

export async function createClass(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_class', { p_name: name });
  if (error) throw error;
  return data;
}

export async function deleteClass(classId: string): Promise<void> {
  const { data, error } = await supabase
    .from('classes')
    .delete()
    .eq('id', classId)
    .select('id');
  check(error);
  checkChanged(data);
}

export async function regenerateJoinCode(classId: string): Promise<void> {
  const { error } = await supabase.rpc('regenerate_join_code', {
    p_class_id: classId,
  });
  check(error);
}

export async function fetchRoster(classId: string): Promise<RosterEntry[]> {
  const { data, error } = await supabase.rpc('get_class_roster', {
    p_class_id: classId,
  });
  if (error) throw error;
  return data.map((m) => ({
    memberId: m.member_id,
    userId: m.user_id,
    nickname: m.nickname,
    hidden: m.nickname_hidden,
    roundsPlayed: m.rounds_played,
    // null until they finish a round (the generated types miss this)
    bestCorrect: m.best_correct as number | null,
  }));
}

export async function updateMember(
  memberId: string,
  change: { nickname?: string; nickname_hidden?: boolean },
): Promise<void> {
  const { data, error } = await supabase
    .from('class_members')
    .update(change)
    .eq('id', memberId)
    .select('id');
  check(error);
  checkChanged(data);
}

/** Also deletes the student's scores for this class (database cascade). */
export async function removeMember(memberId: string): Promise<void> {
  const { data, error } = await supabase
    .from('class_members')
    .delete()
    .eq('id', memberId)
    .select('id');
  check(error);
  checkChanged(data);
}

export async function deleteMemberScores(
  classId: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase
    .from('game_scores')
    .delete()
    .eq('class_id', classId)
    .eq('user_id', userId);
  check(error);
}

export function teacherErrorMessage(err: unknown): string {
  const { code, message } = (err ?? {}) as { code?: string; message?: string };
  if (code === '23505') return 'Another student in this class already has that nickname.';
  if (code === '23514') return 'That name is blank or too long.';
  if (message === 'not_found') return 'That no longer exists. Refresh to see the latest.';
  return "That didn't work. Check your internet and try again.";
}
