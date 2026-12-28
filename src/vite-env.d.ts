/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  // Only set in .env.localdb, for `npm run dev:local`.
  readonly VITE_LOCAL_TEACHER_EMAIL?: string;
  readonly VITE_LOCAL_TEACHER_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
