import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useSwitchPlayer } from '../auth/useSwitchPlayer';
import { useClasses } from '../classes/ClassContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? 'font-semibold text-slate-900'
    : 'text-slate-500 hover:text-slate-800';

function AuthControl() {
  const { user, profile, loading, isAnonymous, signIn, signOut } = useAuth();
  const { activeClass, loading: classesLoading } = useClasses();
  const switchPlayer = useSwitchPlayer();

  if (loading || (isAnonymous && classesLoading)) {
    return <div className="h-8 w-24" aria-hidden />;
  }

  if (isAnonymous && activeClass) {
    return (
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-amber-200 px-3 py-1 font-bold text-amber-950">
          {activeClass.displayName}
        </span>
        <button
          type="button"
          onClick={() => void switchPlayer()}
          className="min-h-11 px-2 font-semibold text-amber-950 underline"
        >
          Not you?
        </button>
      </div>
    );
  }

  if (user && !isAnonymous) {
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
      Teacher sign in
    </button>
  );
}

export function AppLayout() {
  const { user, isAnonymous } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-bold text-slate-800">Treble Clef Trainer</span>
          <NavLink to="/" end className={navLinkClass}>
            Play
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            Leaderboard
          </NavLink>
          <NavLink to="/join" className={navLinkClass}>
            Join a class
          </NavLink>
          {user && !isAnonymous && (
            <NavLink to="/teach" className={navLinkClass}>
              My classes
            </NavLink>
          )}
        </nav>
        <AuthControl />
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
