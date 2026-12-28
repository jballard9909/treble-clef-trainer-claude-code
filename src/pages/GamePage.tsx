import { AnswerButtons } from '../components/AnswerButtons';
import { ClassBar } from '../components/ClassBar';
import { ResultModal } from '../components/ResultModal';
import { ScoreHud } from '../components/ScoreHud';
import { Staff } from '../components/Staff';
import { StartScreen } from '../components/StartScreen';
import { WrongFlash } from '../components/WrongFlash';
import { useAnswerKeys } from '../game/useAnswerKeys';
import { useGameRound } from '../game/useGameRound';

export function GamePage() {
  const {
    phase,
    currentNote,
    score,
    timeRemaining,
    isWrongFlash,
    roundResult,
    startRound,
    returnToIdle,
    handleAnswer,
  } = useGameRound();

  useAnswerKeys(handleAnswer, phase === 'playing');

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <ClassBar disabled={phase !== 'idle'} />
      <div className="relative w-full max-w-md space-y-4">
        <ScoreHud correct={score.correct} total={score.total} timeRemaining={timeRemaining} />
        <Staff note={currentNote} />
        <WrongFlash visible={isWrongFlash} />
        <AnswerButtons onAnswer={handleAnswer} disabled={phase !== 'playing'} />

        {phase === 'idle' && <StartScreen onStart={startRound} />}

        <ResultModal
          open={phase === 'roundOver'}
          correct={score.correct}
          total={score.total}
          bestScore={roundResult?.bestCorrect ?? 0}
          isNewHighScore={roundResult?.isNewHighScore ?? false}
          pending={phase === 'roundOver' && roundResult == null}
          saveFailed={roundResult?.saveFailed ?? false}
          onPlayAgain={returnToIdle}
        />
      </div>
    </div>
  );
}
