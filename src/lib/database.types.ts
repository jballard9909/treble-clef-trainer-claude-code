// Hand-written to match supabase/migrations/20260831120000_init_profiles_scores_leaderboard.sql.
// After `npx supabase db push`, regenerate the canonical version with:
//   npx supabase gen types typescript --linked > src/lib/database.types.ts
// (then re-add the derived aliases at the bottom if the generator drops them).

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      game_scores: {
        Row: {
          id: string;
          user_id: string;
          correct: number;
          total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          correct: number;
          total: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          correct?: number;
          total?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      leaderboard: {
        Row: {
          user_id: string;
          full_name: string | null;
          avatar_url: string | null;
          correct: number;
          total: number;
          accuracy: number | null;
          achieved_at: string;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type GameScore = Database['public']['Tables']['game_scores']['Row'];
export type LeaderboardRow = Database['public']['Views']['leaderboard']['Row'];
