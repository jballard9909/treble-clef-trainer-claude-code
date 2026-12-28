import { useCallback } from 'react';
import { useAuth } from './AuthContext';

/** Ends a student's session after warning that it can't be recovered. */
export function useSwitchPlayer(): () => Promise<void> {
  const { signOut } = useAuth();
  return useCallback(async () => {
    const ok = window.confirm(
      "Switch player? This computer will forget the current player, and they won't be able to get back to their scores.",
    );
    if (ok) await signOut();
  }, [signOut]);
}
