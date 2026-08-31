import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? 'font-semibold text-slate-900'
    : 'text-slate-500 hover:text-slate-800';

function AuthControl() {
  const { user, profile, loading, signIn, signOut } = useAuth();

  if (loading) {
    return <div className="h-8 w-24" aria-hidden />;
  }

  if (user) {
    return (
      <div className="flex items-center gap-2">
        {profile?.avatar_url && (
          <img
            src={profile.avatar_url}
            alt=""
            className="h-8 w-8 rounded-full"
            referrerPolicy="no-referrer"
          />
        )}
        <span className="text-sm text-slate-700">
          {profile?.full_name ?? 'Signed in'}
        </span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void signIn()}
      className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700"
    >
      Sign in with Google
    </button>
  );
}

export function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <nav className="flex items-center gap-4">
          <span className="font-bold text-slate-800">Treble Clef Trainer</span>
          <NavLink to="/" end className={navLinkClass}>
            Play
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            Leaderboard
          </NavLink>
        </nav>
        <AuthControl />
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
