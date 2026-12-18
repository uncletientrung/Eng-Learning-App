import { Navigate, useLocation, useParams } from 'react-router-dom';

// Link kết quả cũ /reading/result/:id được gộp vào /reading/result/:id/review.
function ReadingResultRedirect() {
  const { submissionid } = useParams();
  const { search, state } = useLocation();
  return <Navigate to={`/reading/result/${submissionid}/review${search}`} state={state} replace />;
}

export default ReadingResultRedirect;
