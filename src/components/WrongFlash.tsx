interface WrongFlashProps {
  visible: boolean;
}

export function WrongFlash({ visible }: WrongFlashProps) {
  return (
    <div className="h-8 text-center">
      {visible && (
        <span className="text-lg font-semibold text-red-600">
          Wrong, try again
        </span>
      )}
    </div>
  );
}
