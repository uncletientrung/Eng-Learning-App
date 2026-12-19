import AttemptReport from '../../components/sections/shared/review/AttemptReport';

const getAnswers = (attempt) => attempt.userReadingAnswers ?? [];

function ReviewPage() {
  return (
    <AttemptReport
      skill="reading"
      title="Reading"
      examMinutes={60}
      getAnswers={getAnswers}
    />
  );
}

export default ReviewPage;
