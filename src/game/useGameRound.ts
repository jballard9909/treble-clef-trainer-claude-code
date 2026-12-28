import { useEffect, useRef, useState } from 'react';
import { type AnswerPitch, type Note, getRandomNote, isCorrectAnswer } from './notes';
import { useAuth } from '../auth/AuthContext';
import { useClasses } from '../classes/ClassContext';
import { submitRoundScore, type SubmitResult } from '../lib/scoreStore';
import { ROUND_SECONDS } from './constants';

type Phase = 'idle' | 'playing' | 'roundOver';

interface Score {
  correct: number;
  total: number;
}

type RoundResult = SubmitResult & { saveFailed?: boolean };

export function useGameRound() {
  const { user } = useAuth();
  const { activeClass } = useClasses();
  const classId = activeClass?.classId ?? null;

  const [phase, setPhase] = useState<Phase>('idle');
  const [currentNote, setCurrentNote] = useState<Note>(() => getRandomNote());
  const [score, setScore] = useState<Score>({ correct: 0, total: 0 });
  const [timeRemaining, setTimeRemaining] = useState(ROUND_SECONDS);
  const [isWrongFlash, setIsWrongFlash] = useState(false);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);

  const wrongFlashTimeoutRef = useRef<number | null>(null);
  const scoreRef = useRef(score);
  const userRef = useRef(user);
  const classIdRef = useRef(classId);
  const submittedRef = useRef(false);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    classIdRef.current = classId;
  }, [classId]);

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
        window.clearInterval(id);
        setPhase('roundOver');
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [phase]);

  // Persist the finished round once. Runs after the timer flips to 'roundOver'
  // so the async save lives outside the interval callback. submittedRef guards
  // against a second submission from a StrictMode re-invoke or re-render.
  useEffect(() => {
    if (phase !== 'roundOver' || submittedRef.current) return;
    submittedRef.current = true;

    let cancelled = false;
    submitRoundScore(scoreRef.current, userRef.current, classIdRef.current)
      .then((result) => {
        if (!cancelled) setRoundResult(result);
      })
      .catch((err) => {
        console.error('Failed to save round score', err);
        if (!cancelled) {
          setRoundResult({
            isNewHighScore: false,
            bestCorrect: scoreRef.current.correct,
            bestTotal: scoreRef.current.total,
            saveFailed: true,
          });
        }
      });

    return () => {
      cancelled = true;
    };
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
    submittedRef.current = false;
    setPhase('playing');
  }

  function returnToIdle() {
    setScore({ correct: 0, total: 0 });
    setCurrentNote(getRandomNote());
    setTimeRemaining(ROUND_SECONDS);
    setIsWrongFlash(false);
    setRoundResult(null);
    submittedRef.current = false;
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
