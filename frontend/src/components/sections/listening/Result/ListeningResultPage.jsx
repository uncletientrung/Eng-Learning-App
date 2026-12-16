import ResultHeader from '../../ResultHeader.jsx';
import ScoreCard from "../../../ui/ScoreCard.jsx";
import QuestionTypeTable from "../../QuestionTypeTable.jsx";
import StickyTabs from './StickyTabs';
import ScriptPane from './ScriptPane';
import AnswersPane from './AnswersPane';
import ListeningResultMascot from './ListeningResultMascot';
import {useNavigate, useParams, useSearchParams} from "react-router-dom";
import {useEffect, useState} from "react";
import ResultHero from "../../reading/Result/ResultHero.jsx";
import { getCurrentUser } from "../../../../services/authApi";
import { API_BASE_URL } from "../../../../constant/apiConfig";

const ListeningResultPage = () => {
    const navigate = useNavigate();
    const {submissionid} = useParams();
    const user = getCurrentUser();
    const userid= user.userId;
    const [sp] = useSearchParams();
    const part = sp.get("part");
    const [attempts, setAttempts] = useState(null);
    const [test, setTest] = useState(null);
    const onRetry = () =>{
        navigate(`/listening/exam/${attempts.testId}`)
    }
    const onViewExplanation = () =>{
        navigate(`/listening/exam/${attempts.testId}?mode=review&attemptId=${submissionid}${part != null ? `&part=${part}` : ""}`)
}
    useEffect(() => {
        const fetchdata = async () =>{
            const response = await fetch(`${API_BASE_URL}/api/users/${userid}/listening-attempts/${submissionid}`)
            const data = await response.json();
            setAttempts(data);
        }

        fetchdata();
    },[submissionid])
    useEffect(() => {
        const fetchtest = async () =>{
            const response = await fetch(`${API_BASE_URL}/api/listening-tests/${attempts.testId}`)
            const data = await response.json();
            setTest(data);
        }
        fetchtest();
    }, [attempts]);
    useEffect(()=>{
        console.log(attempts)
    },[])
    const totalQuestions = attempts?.userListeningAnswers.reduce((total, q) => {
        const blanks = q.listeningFillBlankAnswerDtos ?? [];

        return total + (blanks.length || 1);
    }, 0);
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
    const band = calculateReadingBand(attempts?.correctAnswersNum,totalQuestions)

    // if (!attempts) return <div>Đang tải kết quả...</div>;
    const durationSeconds =
        attempts?.startedAt && attempts?.completedAt
            ? Math.max(
                0,
                Math.floor(
                    (new Date(attempts.completedAt) -
                        new Date(attempts.startedAt)) / 1000
                )
            )
            : 0;

    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const timeLabel = `${minutes} phút ${seconds} giây`;
    const breakdown = calculateBreakdown(attempts?.userListeningAnswers ?? [])

    return (
        <div className="min-h-screen flex flex-col font-sans antialiased">
            <main className="flex-1">
                <div className="relative bg-[#6a8042] overflow-hidden">

                    {/* Background Grid */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            backgroundImage: 'linear-gradient(rgba(255,255,255,0.15) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.15) 1px,transparent 1px)',
                            backgroundSize: '32px 32px'
                        }}
                    ></div>

                    <div className="relative z-10 px-6 pt-4 pb-8 md:px-10 max-w-5xl mx-auto">
                        <ResultHeader backHref="/listening/" />

                        {/* Hero Title & Mascot */}
                        <div className="relative mb-4 w-full">
                            <ResultHero
                                timeLabel={timeLabel}
                                tip="Mới khởi động thôi, còn nhiều tiềm năng lắm 👀"
                                type="Listening"
                            />
                        </div>

                        <div className="space-y-10 mt-10">
                            <ScoreCard
                                correct={attempts?.correctAnswersNum}
                                total={totalQuestions}
                                band={band}
                                onViewExplanation={onViewExplanation}
                                onRetry={onRetry}
                            />
                            <QuestionTypeTable rows={breakdown} />
                        </div>

                        {/* Đã xoá khung "Xem lượt này theo dạng câu hỏi" ở đây */}

                    </div>

                    {/* Sticky Tabs */}
                    <StickyTabs />

                    {/* Detailed Solution Area: Bên trái Script, Bên phải Đáp án */}
                    <div className="h-[calc(100vh-72px)] overflow-hidden">
                        <div className="flex flex-col h-full min-h-[600px]">
                            <div className="flex flex-1 min-h-0">
                                <ScriptPane userListeningAnswers={attempts?.userListeningAnswers} listeningExercises = {test?.listeningExercises}/>
                                <AnswersPane userListeningAnswers={attempts?.userListeningAnswers ?? []}/>
                            </div>
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
};

export default ListeningResultPage;