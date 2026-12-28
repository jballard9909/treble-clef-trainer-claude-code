import { createContext, useContext } from 'react';
import type { Membership } from '../lib/models';

export interface ClassState {
  memberships: Membership[];
  /** The class new scores are saved to, or null when not in one. */
  activeClass: Membership | null;
  loading: boolean;
  loadFailed: boolean;
  setActiveClassId: (classId: string) => void;
  joinClass: (code: string, nickname: string) => Promise<void>;
  reload: () => Promise<void>;
}

export const ClassContext = createContext<ClassState | null>(null);

export function useClasses(): ClassState {
  const ctx = useContext(ClassContext);
  if (!ctx) {
    throw new Error('useClasses must be used within a <ClassProvider>');
  }
  return ctx;
}
