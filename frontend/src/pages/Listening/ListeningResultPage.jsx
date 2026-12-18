import AttemptReport from '../../components/sections/shared/review/AttemptReport';
import ListeningTranscripts from '../../components/sections/listening/Result/ListeningTranscripts';
import { calculateListeningBand, getListeningReviewItems } from '../../utils/listeningGrader';

const getAnswers = (attempt) => getListeningReviewItems(attempt.userListeningAnswers ?? []);

function ListeningResultPage() {
  return (
    <AttemptReport
      skill="listening"
      title="Listening"
      examMinutes={45}
      getAnswers={getAnswers}
      calculateBand={calculateListeningBand}
      renderExtra={(attempt) => <ListeningTranscripts attempt={attempt} />}
    />
  );
}

export default ListeningResultPage;
