// Friendly aliases over the generated database.types.ts. Kept separate so that file
// can be regenerated: npx supabase gen types typescript --local --schema public
import type { Database } from './database.types';

export type Profile = Database['public']['Tables']['profiles']['Row'];

/** Postgres reports every view column as nullable; only accuracy really is (0/0 rounds). */
export interface LeaderboardRow {
  class_id: string;
  class_name: string;
  user_id: string;
  display_name: string;
  correct: number;
  total: number;
  accuracy: number | null;
  achieved_at: string;
}

export interface Membership {
  classId: string;
  className: string;
  displayName: string;
}
