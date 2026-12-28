import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { fetchMemberships, joinClassByCode } from '../lib/classes';
import type { Membership } from '../lib/models';
import { ClassContext, type ClassState } from './ClassContext';

const STORAGE_KEY = 'trebleClefTrainer.activeClassId';
const NO_MEMBERSHIPS: Membership[] = [];

interface Loaded {
  userId: string;
  memberships: Membership[];
  failed: boolean;
}

function readActiveClassId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function ClassProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, ensureStudentSession } = useAuth();
  const userId = user?.id ?? null;

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [activeClassId, setActiveId] = useState(readActiveClassId);

  // Only the most recently started request may write state, so a slow early
  // load can't overwrite the list fetched after joining a class.
  const latestRequest = useRef(0);

  const load = useCallback(async (forUserId: string) => {
    const request = ++latestRequest.current;
    let next: Loaded;
    try {
      const memberships = await fetchMemberships(forUserId);
      next = { userId: forUserId, memberships, failed: false };
    } catch (err) {
      console.error('Failed to load classes', err);
      next = { userId: forUserId, memberships: NO_MEMBERSHIPS, failed: true };
    }
    if (request === latestRequest.current) setLoaded(next);
  }, []);

  useEffect(() => {
    if (userId) void load(userId);
  }, [userId, load]);

  const setActiveClassId = useCallback((classId: string) => {
    setActiveId(classId);
    try {
      localStorage.setItem(STORAGE_KEY, classId);
    } catch {
      // storage unavailable: the choice just won't survive a reload
    }
  }, []);

  const reload = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

  const joinClass = useCallback(
    async (code: string, nickname: string) => {
      const sessionUser = await ensureStudentSession();
      const classId = await joinClassByCode(code, nickname);
      setActiveClassId(classId);
      await load(sessionUser.id);
    },
    [ensureStudentSession, load, setActiveClassId],
  );

  // Ignore a list that belongs to a previous user.
  const current = loaded && loaded.userId === userId ? loaded : null;
  const memberships = current?.memberships ?? NO_MEMBERSHIPS;

  const value = useMemo<ClassState>(
    () => ({
      memberships,
      activeClass:
        memberships.find((m) => m.classId === activeClassId) ??
        memberships[0] ??
        null,
      loading: authLoading || (userId !== null && current === null),
      loadFailed: current?.failed ?? false,
      setActiveClassId,
      joinClass,
      reload,
    }),
    [memberships, activeClassId, authLoading, userId, current, setActiveClassId, joinClass, reload],
  );

  return <ClassContext value={value}>{children}</ClassContext>;
}
