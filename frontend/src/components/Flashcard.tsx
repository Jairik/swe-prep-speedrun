import { useState } from "react";
import { GlassCard } from "./GlassCard";
import { PrimaryButton } from "./PrimaryButton";

interface FlashcardProps {
  question: string;
  answer: string;
  explanation?: string;
}

/** Flip animation flashcard for conceptual questions */
export function Flashcard({ question, answer, explanation }: FlashcardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="perspective-[1000px] w-full max-w-2xl mx-auto">
      <div
        className={`flashcard-inner relative min-h-[240px] ${flipped ? "flipped" : ""}`}
      >
        {/* Front: question */}
        <GlassCard className="flashcard-front absolute inset-0 flex flex-col justify-between">
          <p className="text-label-caps text-[var(--color-on-surface-variant)] mb-4">
            Question
          </p>
          <h2 className="text-headline-md flex-1">{question}</h2>
          <PrimaryButton onClick={() => setFlipped(true)} className="self-start">
            Reveal Answer
          </PrimaryButton>
        </GlassCard>

        {/* Back: answer */}
        <GlassCard className="flashcard-back absolute inset-0 flex flex-col justify-between">
          <p className="text-label-caps text-[var(--color-tertiary)] mb-4">
            Answer
          </p>
          <p className="text-body-md flex-1">{answer}</p>
          {explanation && (
            <p className="text-sm text-[var(--color-on-surface-variant)] mt-4">
              {explanation}
            </p>
          )}
          <PrimaryButton
            variant="ghost"
            onClick={() => setFlipped(false)}
            className="self-start mt-4"
          >
            Back to Question
          </PrimaryButton>
        </GlassCard>
      </div>
    </div>
  );
}
