import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useSwitchPlayer } from '../auth/useSwitchPlayer';
import { useClasses } from '../classes/ClassContext';
import { joinErrorMessage } from '../lib/classes';

const inputClass =
  'mt-2 min-h-16 w-full rounded-2xl border-4 border-amber-400 bg-white px-4 text-center text-2xl font-bold text-amber-950 placeholder:text-amber-700/60 focus:border-orange-600 focus:outline-none';

export function JoinPage() {
  const { code: codeFromLink = '' } = useParams();
  const navigate = useNavigate();
  const { isAnonymous } = useAuth();
  const { activeClass, loading, joinClass } = useClasses();
  const switchPlayer = useSwitchPlayer();

  const [code, setCode] = useState(codeFromLink.toUpperCase());
  const [nickname, setNickname] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setJoining(true);
    setError(null);
    try {
      await joinClass(code, nickname);
      await navigate('/');
    } catch (err) {
      console.error('Failed to join class', err);
      setError(joinErrorMessage(err));
      setJoining(false);
    }
  }

  return (
    <div className="mx-auto max-w-md p-4">
      <div className="rounded-3xl bg-amber-100 p-6 shadow-lg">
        <h1 className="text-center text-4xl font-black text-amber-950">
          Join your class
        </h1>

        {/* On a shared computer, the next student must not join as the last one. */}
        {isAnonymous && activeClass && !joining && (
          <div className="mt-4 rounded-2xl bg-white p-4 text-center text-lg text-amber-950">
            You're playing as <strong>{activeClass.displayName}</strong> in{' '}
            <strong>{activeClass.className}</strong>.
            <button
              type="button"
              onClick={() => void switchPlayer()}
              className="mt-2 block min-h-12 w-full rounded-xl border-2 border-amber-700 font-bold hover:bg-amber-50"
            >
              Not you? Start fresh
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
          <label className="block text-lg font-bold text-amber-950">
            Class code
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              maxLength={12}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="ABC234"
              className={`${inputClass} tracking-[0.25em]`}
            />
          </label>

          <label className="block text-lg font-bold text-amber-950">
            Nickname
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              maxLength={20}
              autoComplete="off"
              spellCheck={false}
              placeholder="Jazzy Otter"
              aria-describedby="nickname-hint"
              className={inputClass}
            />
          </label>
          <p id="nickname-hint" className="text-center text-base text-amber-950">
            Other classes can see it, so don't use your full name!
          </p>

          {error && (
            <p role="alert" className="rounded-2xl bg-rose-100 p-3 text-center text-lg font-bold text-rose-900">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={joining || loading}
            className="min-h-16 w-full rounded-2xl border-b-4 border-orange-900 bg-orange-700 text-2xl font-black text-white hover:bg-orange-600 active:translate-y-0.5 disabled:opacity-60"
          >
            {joining ? 'Joining…' : "Let's play!"}
          </button>
        </form>
      </div>
    </div>
  );
}
