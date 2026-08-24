import { AnswerButtons } from './components/AnswerButtons';
import { ResultModal } from './components/ResultModal';
import { ScoreHud } from './components/ScoreHud';
import { Staff } from './components/Staff';
import { StartScreen } from './components/StartScreen';
import { WrongFlash } from './components/WrongFlash';
import { useGameRound } from './game/useGameRound';

function App() {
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

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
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
          bestScore={roundResult?.bestScore.correct ?? 0}
          isNewHighScore={roundResult?.isNewHighScore ?? false}
          onPlayAgain={returnToIdle}
        />
      </div>
    </div>
  );
}

export default App;
