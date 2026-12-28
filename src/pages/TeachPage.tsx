import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useClasses } from '../classes/ClassContext';
import {
  cardClass,
  errorClass,
  primaryButtonClass,
  secondaryButtonClass,
  textInputClass,
} from '../components/styles';
import {
  createClass,
  fetchMyClasses,
  teacherErrorMessage,
  type TeacherClass,
} from '../lib/teacherClasses';

export function TeachPage() {
  const navigate = useNavigate();
  const { reload: reloadMemberships } = useClasses();
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    fetchMyClasses().then(setClasses, (err: unknown) => {
      console.error('Failed to load classes', err);
      setError("We couldn't load your classes.");
    });
  }, [attempt]);

  function retryLoad() {
    setError(null);
    setAttempt((n) => n + 1);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const id = await createClass(name);
      void reloadMemberships();
      await navigate(`/teach/${id}`);
    } catch (err) {
      console.error('Failed to create class', err);
      setError(teacherErrorMessage(err));
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 text-amber-950">
      <h1 className="text-4xl font-black">My classes</h1>

      <form onSubmit={(e) => void handleCreate(e)} className={cardClass}>
        <label htmlFor="class-name" className="text-lg font-bold">
          New class name
        </label>
        <div className="mt-2 flex flex-wrap gap-3">
          <input
            id="class-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={40}
            autoComplete="off"
            placeholder="5th Grade Band"
            aria-describedby="class-name-hint"
            className={`${textInputClass} flex-1 basis-56`}
          />
          <button type="submit" disabled={creating} className={primaryButtonClass}>
            {creating ? 'Creating…' : 'Create class'}
          </button>
        </div>
        <p id="class-name-hint" className="mt-2">
          Players in other classes can see this name, so leave out your school's name.
        </p>
      </form>

      {error && (
        <div role="alert" className={errorClass}>
          {error}{' '}
          {classes === null && (
            <button type="button" onClick={retryLoad} className={secondaryButtonClass}>
              Try again
            </button>
          )}
        </div>
      )}

      {classes === null && !error && <p className="text-lg">Loading…</p>}
      {classes?.length === 0 && (
        <p className="text-lg">No classes yet. Create your first one above!</p>
      )}

      <ul className="space-y-3">
        {classes?.map((c) => (
          <li key={c.id}>
            <Link
              to={`/teach/${c.id}`}
              className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 rounded-2xl border-2 border-amber-400 bg-white px-5 py-3 hover:bg-amber-50"
            >
              <span className="min-w-0 break-words text-xl font-black">{c.name}</span>
              <span>
                {c.memberCount} {c.memberCount === 1 ? 'student' : 'students'} · Code{' '}
                <strong>{c.joinCode}</strong>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
