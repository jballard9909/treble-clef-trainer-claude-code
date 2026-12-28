import { useEffect, useEffectEvent } from 'react';
import { type AnswerPitch, toNaturalLetter } from './notes';

/** Lets the A-G keys answer, alongside the on-screen buttons. */
export function useAnswerKeys(
  onAnswer: (pitch: AnswerPitch) => void,
  enabled: boolean,
) {
  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
    // Skip held-down keys, and shortcuts such as Ctrl+C.
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const letter = toNaturalLetter(e.key);
    if (letter) onAnswer(letter);
  });

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
