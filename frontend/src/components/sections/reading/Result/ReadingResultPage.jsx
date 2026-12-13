import ResultLayout from "./ResultLayout";
import ResultHeader from "../../ResultHeader.jsx";
import ResultHero from "./ResultHero";
import ScoreCard from "../../../ui/ScoreCard.jsx";
import QuestionTypeTable from "../../QuestionTypeTable.jsx";
import {useNavigate, useParams, useSearchParams} from "react-router-dom";
import {useEffect, useState} from "react";
import { getAccessToken } from "../../../../services/authApi";
import API_URL from "../../../../constant/apiConfig";

const ReadingResultPage = ({
                               score = { correct: 0, wrong: 3, skipped: 37, total: 40, band: 1.0 },


                           }) => {
    const {submissionid} = useParams();
    const [sp] = useSearchParams();
    const part = sp.get("part")
    const [attempt, setAttempt] = useState(null);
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
    const navigate = useNavigate();
    const onRetry = () =>{
        navigate(`/reading/exam/${attempt.testId}`)
    }
    const onViewExplanation = () =>{
        navigate(`/reading/result/${submissionid}/review${part != null ? `?part=${part}` : ""}`);
    }

    const calculateBreakdown = (answers) => {
        const grouped = answers.reduce((acc, answer) => {
            const type = answer.questionType;

            // Nếu chưa có nhóm này thì tạo nhóm mới
            if (!acc[type]) {
                acc[type] = {
                    type: type,
                    total: 0,
                    correct: 0,
                    wrong: 0
                };
            }

            // Mỗi answer được tính là một câu
            acc[type].total++;

            if (answer.isCorrect) {
                acc[type].correct++;
            } else {
                acc[type].wrong++;
            }

            return acc;
        }, {});

        return Object.values(grouped);
    };

    useEffect(() => {
        const token = getAccessToken();
        const fetchdata = async () => {
            const response = await fetch(`${API_URL}/users/1/reading-attempts/${submissionid}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                })
            const data = await response.json();
            setAttempt(data)
        }
        fetchdata();

    }, [submissionid]);
    const band = calculateReadingBand(attempt?.correctAnswersNum,attempt?.totalQuestions)

    if (!attempt) return <div>Đang tải kết quả...</div>;
    const durationSeconds =
        attempt.startedAt && attempt.completedAt
            ? Math.max(
                0,
                Math.floor(
                    (new Date(attempt.completedAt) -
                        new Date(attempt.startedAt)) / 1000
                )
            )
            : 0;

    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const timeLabel = `${minutes} phút ${seconds} giây`;
    const breakdown = calculateBreakdown(attempt.userReadingAnswers ?? [])
    return (
        <ResultLayout>
            <ResultHeader backHref="/reading/" />
            <ResultHero timeLabel={timeLabel} tip={"Mới khởi động thôi, còn nhiều tiềm năng lắm 👀"} />
            <div className="space-y-10 mt-10">
                <ScoreCard
                    correct={attempt.correctAnswersNum}
                    total={attempt.totalQuestions}
                    band={band}
                    onViewExplanation={onViewExplanation}
                    onRetry={onRetry}
                />
                <QuestionTypeTable rows={breakdown} />
            </div>
        </ResultLayout>
    );
};

export default ReadingResultPage;