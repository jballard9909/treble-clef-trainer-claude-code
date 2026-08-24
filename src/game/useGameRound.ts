import { useEffect, useRef, useState } from 'react';
import { type AnswerPitch, type Note, getRandomNote, isCorrectAnswer } from './notes';
import { saveHighScoreIfBetter, type HighScore } from '../lib/highScore';
import { ROUND_SECONDS } from './constants';

type Phase = 'idle' | 'playing' | 'roundOver';

interface Score {
  correct: number;
  total: number;
}

interface RoundResult {
  bestScore: HighScore;
  isNewHighScore: boolean;
}

export function useGameRound() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [currentNote, setCurrentNote] = useState<Note>(() => getRandomNote());
  const [score, setScore] = useState<Score>({ correct: 0, total: 0 });
  const [timeRemaining, setTimeRemaining] = useState(ROUND_SECONDS);
  const [isWrongFlash, setIsWrongFlash] = useState(false);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);

  const wrongFlashTimeoutRef = useRef<number | null>(null);
  const scoreRef = useRef(score);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (phase !== 'playing') return;

    const start = Date.now();
    const id = window.setInterval(() => {
      const remaining = Math.max(
        0,
        ROUND_SECONDS - Math.floor((Date.now() - start) / 1000),
      );
      setTimeRemaining(remaining);
      if (remaining === 0) {
        setPhase('roundOver');
        const { isNewHighScore, highScore } = saveHighScoreIfBetter(scoreRef.current);
        setRoundResult({ isNewHighScore, bestScore: highScore });
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (wrongFlashTimeoutRef.current !== null) {
        window.clearTimeout(wrongFlashTimeoutRef.current);
      }
    };
  }, []);

  function startRound() {
    setScore({ correct: 0, total: 0 });
    setCurrentNote(getRandomNote());
    setTimeRemaining(ROUND_SECONDS);
    setIsWrongFlash(false);
    setRoundResult(null);
    setPhase('playing');
  }

  function returnToIdle() {
    setScore({ correct: 0, total: 0 });
    setCurrentNote(getRandomNote());
    setTimeRemaining(ROUND_SECONDS);
    setIsWrongFlash(false);
    setRoundResult(null);
    setPhase('idle');
  }

  function handleAnswer(pitch: AnswerPitch) {
    if (phase !== 'playing') return;

    if (isCorrectAnswer(pitch, currentNote)) {
      setScore((s) => ({ correct: s.correct + 1, total: s.total + 1 }));
      setCurrentNote((prev) => getRandomNote(prev));
    } else {
      setScore((s) => ({ ...s, total: s.total + 1 }));

      if (wrongFlashTimeoutRef.current !== null) {
        window.clearTimeout(wrongFlashTimeoutRef.current);
      }
      setIsWrongFlash(true);
      wrongFlashTimeoutRef.current = window.setTimeout(() => {
        setIsWrongFlash(false);
        wrongFlashTimeoutRef.current = null;
      }, 1000);
    }
  }

  return {
    phase,
    currentNote,
    score,
    timeRemaining,
    isWrongFlash,
    roundResult,
    startRound,
    returnToIdle,
    handleAnswer,
  };
}
