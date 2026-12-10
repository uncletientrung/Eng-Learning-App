import ResultHeader from '../../ResultHeader.jsx';
import ScoreCard from "../../../ui/ScoreCard.jsx";
import QuestionTypeTable from "../../QuestionTypeTable.jsx";
import StickyTabs from './StickyTabs';
import ScriptPane from './ScriptPane';
import AnswersPane from './AnswersPane';
import ListeningResultMascot from './ListeningResultMascot';
import {useNavigate, useParams} from "react-router-dom";
import {useEffect, useState} from "react";
import ResultHero from "../../reading/Result/ResultHero.jsx";

const ListeningResultPage = () => {
    const navigate = useNavigate();
    const {submissionid} = useParams();
    const user = JSON.parse(sessionStorage.getItem('authUser'));
    const userid= user.userId;
    const [attempts, setAttempts] = useState(null);
    const onRetry = () =>{
        navigate(`/listening/exam/${attempts.testId}`)
    }
    const onViewExplanation = () =>{
        navigate(`/listening/result/${submissionid}/review`)
    }

    useEffect(() => {
        const fetchdata = async () =>{
            const response = await fetch(`http://localhost:5167/api/users/${userid}/listening-attempts/${submissionid}`)
            const data = await response.json();
            setAttempts(data);
        }
        fetchdata();
    },[submissionid])
    useEffect(()=>{
        console.log(attempts)
    },[])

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
                        <ResultHeader backHref="http://localhost:5173/listening/" />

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
                                total={attempts?.totalQuestions}
                                band={0}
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
                                <ScriptPane />
                                <AnswersPane />
                            </div>
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
};

export default ListeningResultPage;