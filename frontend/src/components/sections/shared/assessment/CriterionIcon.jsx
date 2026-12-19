import { AudioLines, BookOpenText, Link2, SpellCheck, Target, Volume2 } from "lucide-react";

const ICONS = {
  TASK_ACHIEVEMENT: Target,
  TASK_RESPONSE: Target,
  COHERENCE_COHESION: Link2,
  LEXICAL_RESOURCE: BookOpenText,
  GRAMMAR: SpellCheck,
  GRAMMAR_ACCURACY: SpellCheck,
  FLUENCY_COHERENCE: AudioLines,
  PRONUNCIATION: Volume2,
};

export default function CriterionIcon({ code, className = "" }) {
  const Icon = ICONS[code] ?? Target;
  return (
    <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl ${className}`}>
      <Icon size={21} />
    </span>
  );
}
