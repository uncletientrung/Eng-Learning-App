import AttemptReport from '../../components/sections/reading/Result/Review/AttemptReport';
import { calculateReadingBand } from '../../utils/readingGrader';

const getAnswers = (attempt) => attempt.userReadingAnswers ?? [];

function ReviewPage() {
  return (
    <AttemptReport
      skill="reading"
      title="Reading"
      examMinutes={60}
      getAnswers={getAnswers}
      calculateBand={calculateReadingBand}
    />
  );
}

export default ReviewPage;
