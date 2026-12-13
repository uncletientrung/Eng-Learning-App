import ReviewLayout from "../../components/sections/reading/Result/Review/ReviewLayout.jsx";
import ReviewHeader from "../../components/sections/reading/Result/Review/ReviewHeader";
import ReviewHero from "../../components/sections/reading/Result/Review/ReviewHero";
import ReviewStatsGrid from "../../components/sections/reading/Result/Review/ReviewStatsGrid";
import ReviewActionButtons from "../../components/sections/reading/Result/Review/ReviewActionButtons";
import ReviewQuestionCard from "../../components/sections/reading/Result/Review/ReviewQuestionCard";
import {useEffect, useRef, useState} from "react";
import {useParams, useSearchParams} from "react-router-dom";
import { getAccessToken } from "../../services/authApi";
import API_URL from "../../constant/apiConfig";

const ReviewPage = ({
                        title = "Reading",
                        tip = "Mới khởi động thôi, còn nhiều tiềm năng lắm 👀",
                    }) => {
    const {submissionid} = useParams()
    const [sp] = useSearchParams();
    const part = sp.get("part")
    const [attempts, setAttempts] = useState(null);
    const calculateReadingBand = (correctAnswers, totalQuestions) => {
        if (totalQuestions <= 0) return 0;

        const score = Math.round(
            (correctAnswers / totalQuestions) * 40
        );
        if (score >= 39) return 9.0;
        if (score >= 37) return 8.5;
        if (score >= 35) return 8.0;
        if (score >= 33) return 7.5;
        if (score >= 30) return 7.0;
        if (score >= 27) return 6.5;
        if (score >= 23) return 6.0;
        if (score >= 19) return 5.5;
        if (score >= 15) return 5.0;
        if (score >= 13) return 4.5;
        if (score >= 10) return 4.0;
        if (score >= 8) return 3.5;
        if (score >= 6) return 3.0;
        if (score >= 4) return 2.5;
        if (score >= 3) return 2.0;
        if (score >= 2) return 1.5;
        if (score >= 1) return 1.0;

        return 0;
    };
    const band = calculateReadingBand(attempts?.correctAnswersNum,attempts?.totalQuestions)
    useEffect(() => {
        const fetchData = async () => {
            const token = getAccessToken();
            const response = await fetch(`${API_URL}/users/1/reading-attempts/${submissionid}`,{
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })
            const data = await response.json();
            setAttempts(data)
        }
        fetchData()
    },[submissionid])
    if (!attempts) return <div>Đang tải kết quả...</div>;
    return (
        <>
            <ReviewLayout>
                <ReviewHeader backHref={`/reading`} />
                <ReviewHero title={title} tip={tip} />
                <ReviewStatsGrid
                    correct={attempts.correctAnswersNum}
                    band={band}
                    total={attempts.totalQuestions}
                />
                <ReviewActionButtons retryHref={`/reading/exam/${attempts.testId}`} sameExamHref={`/reading/exam/${attempts.testId}?mode=review&attemptId=${submissionid}${part != null ? `&part=${part}` : ""}`} />
            </ReviewLayout>

            <div className="bg-slate-50 py-10 px-4">
                <div className="max-w-5xl mx-auto space-y-6">
                    {attempts?.userReadingAnswers?.map((q) => (
                        <ReviewQuestionCard key={q.id} question={q} />
                    ))}
                </div>
            </div>
        </>
    );
};

export default ReviewPage;