import { Headphones } from 'lucide-react';
import ExamLibrary from '../../components/sections/shared/library/ExamLibrary';

const QUESTION_TYPES = ['Multiple-Choice', 'Note-Completion', 'Note-Completion-Part-4'];

function ListeningLibrary() {
  return (
    <ExamLibrary
      skill="listening"
      skillName="Listening"
      partLabel="phần nghe"
      questionTypes={QUESTION_TYPES}
      icon={Headphones}
    />
  );
}

export default ListeningLibrary;
