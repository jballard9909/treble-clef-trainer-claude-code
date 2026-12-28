import { Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useClasses } from '../classes/ClassContext';
import { cardClass, primaryButtonClass } from './styles';

/** Shows the teacher pages to Google users, and a sign-in prompt to anyone else. */
export function TeacherGate() {
  const { user, isAnonymous, loading, signIn } = useAuth();
  const { activeClass } = useClasses();

  if (loading) return <p className="p-6 text-center text-lg text-amber-950">Loading…</p>;
  // Keyed so one teacher's data is never left on screen for the next.
  if (user && !isAnonymous) return <Outlet key={user.id} />;

  return (
    <div className="mx-auto max-w-md p-4">
      <div className={`${cardClass} text-center text-lg text-amber-950`}>
        <h1 className="text-3xl font-black">For teachers</h1>
        <p className="mt-3">Sign in to create a class and get a code to share.</p>
        {isAnonymous && activeClass && (
          <p className="mt-3 rounded-2xl bg-white p-3">
            This computer is playing as <strong>{activeClass.displayName}</strong>.
            Signing in replaces that player, and they can't get back to their scores.
          </p>
        )}
        <button
          type="button"
          onClick={() => void signIn()}
          className={`${primaryButtonClass} mt-5 w-full`}
        >
          Teacher sign in
        </button>
      </div>
    </div>
  );
}
