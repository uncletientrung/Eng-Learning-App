import { BookOpen } from 'lucide-react';
import ExamLibrary from '../../components/sections/shared/library/ExamLibrary';

const QUESTION_TYPES = ['True-False', 'Yes-No', 'Multiple-Choice', 'Fill-in-Blank'];

function ReadingLibrary() {
  return (
    <ExamLibrary
      skill="reading"
      skillName="Reading"
      partLabel="bài đọc"
      questionTypes={QUESTION_TYPES}
      icon={BookOpen}
    />
  );
}

export default ReadingLibrary;
