import type { Membership } from './models';
import { supabase } from './supabase';

export async function fetchMemberships(userId: string): Promise<Membership[]> {
  const { data, error } = await supabase
    .from('class_members')
    .select('class_id, display_name, classes(name)')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false });
  if (error) throw error;

  return data.map((row) => ({
    classId: row.class_id,
    className: row.classes.name,
    displayName: row.display_name,
  }));
}

/** Joins the class and returns its id. Needs a session (see ensureStudentSession). */
export async function joinClassByCode(
  code: string,
  nickname: string,
): Promise<string> {
  const { data, error } = await supabase.rpc('join_class', {
    p_code: code,
    p_nickname: nickname,
  });
  if (error) throw error;
  return data;
}

/** Turns a failed join into something a student can act on. */
export function joinErrorMessage(err: unknown): string {
  const { message, status } = (err ?? {}) as { message?: string; status?: number };
  switch (message) {
    case 'invalid_code':
      return "That code didn't match a class. Check it and try again!";
    case 'nickname_taken':
      return 'Someone in this class already has that nickname. Try another!';
    case 'invalid_nickname':
      return 'Pick a nickname between 1 and 20 characters.';
  }
  if (status === 429) {
    return 'Lots of people are joining right now. Wait a minute, then try again.';
  }
  return "We couldn't join the class. Check your internet and try again.";
}
