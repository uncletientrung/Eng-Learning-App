import Toast from "../../components/ui/Toast";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Headphones, Search } from 'lucide-react';
import Navbar from '../../components/layout/Navbar.jsx';
import Pagination from '../../components/layout/Pagination.jsx';
import ListeningQuestionTypeFilter from '../../components/sections/listening/ListeningQuestionTypeFilter.jsx';
import ListeningTestCard from '../../components/sections/listening/ListeningTestCard.jsx';
import { API_BASE_URL } from "../../constant/apiConfig";

const BASE = API_BASE_URL;
const normalizeType = type => {
    const key = String(type ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '-');
    if (key === 'multiple-choice') return 'Multiple-Choice';
    if (key === 'note-completion' || key === 'fill-in-blank') return 'Note-Completion';
    if (key === 'note-completion-part-4' || key === 'note-completion-part4') return 'Note-Completion-Part-4';
    return key;
};

export default function ListeningLibrary() {
    const [listeningTests, setListeningTests] = useState([]);
    const [selectedTypes, setSelectedTypes] = useState([]);
    const [selectivetopic, setselectivetopic] = useState("");
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const pageSize = 6;

    useEffect(() => {
        const controller = new AbortController();
        async function fetchData() {
            try {
                const response = await fetch(`${BASE}/api/listening-tests`, { signal: controller.signal });
                if (!response.ok) throw new Error('Không thể lấy danh sách Listening Test.');
                const data = await response.json();
                if (!controller.signal.aborted) setListeningTests(Array.isArray(data) ? data : data?.items ?? []);
            } catch (err) {
                if (!controller.signal.aborted) setError(err.message);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }
        fetchData();
        return () => controller.abort();
    }, []);

    const changeSelectedTypes = updater => {
        setSelectedTypes(updater);
        setCurrentPage(1);
    };

    const filteredListeningTest = listeningTests.filter(listeningtest=> {
        const matchType = selectedTypes.length === 0 || listeningtest.listeningExercises.some(exercise => exercise.listeningQuestions.some(question => selectedTypes.includes(question.questionType)));

        const matchTopic =
            !selectivetopic ||
            listeningtest.listeningExercises.some(exercise =>
                String(exercise.topicName) === String(selectivetopic)
            );
        const matchSearch =
            !search.trim() ||
            (listeningtest.title ?? "")
                .toLowerCase()
                .includes(search.trim().toLowerCase());
        return matchType && matchTopic && matchSearch

    });
    const paginatedListeningTests = filteredListeningTest.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    return (
        <div className="min-h-screen bg-[#fafbfc] relative flex flex-col font-sans overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-[#6a8042]/5 to-transparent pointer-events-none" />
            <div className="absolute top-[-200px] right-[-200px] w-[600px] h-[600px] bg-[#fffadd]/40 rounded-full blur-[120px] pointer-events-none" />
            <Navbar />
            <main className="flex-grow pt-36 pb-20 px-4 md:px-8 max-w-7xl mx-auto w-full z-10 relative">
                <div className="mb-6">
                    <Link to="/" className="inline-flex items-center text-sm font-bold text-slate-400 hover:text-[#5a6d38] transition-colors group">
                        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                        Quay lại chọn kỹ năng
                    </Link>
                </div>
                <header className="mb-10">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <div className="inline-flex items-center gap-2 bg-[#fffadd] text-[#4a592e] px-3 py-1.5 rounded-xl mb-4 border border-[#fffadd]">
                                <Headphones className="w-3.5 h-3.5" />
                                <span className="font-black text-[9px] uppercase tracking-[0.2em]">IELTS Listening Practice</span>
                            </div>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-3 tracking-tight leading-tight">Luyện Listening</h1>
                            <p className="text-slate-400 font-medium text-lg max-w-lg">Luyện tập kĩ năng Listening thông qua các bộ đề bám sát thực tế</p>
                        </div>
                    </div>
                </header>
                <ListeningQuestionTypeFilter
                    selectedTypes={selectedTypes}
                    setSelectedTypes={changeSelectedTypes}
                    selectedTopic={selectivetopic}
                    setSelectedTopic={setselectivetopic}
                />
                <div className="flex flex-col md:flex-row gap-4 mb-8">
                    <div className="relative w-full md:w-72 shrink-0">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                        <input type="text" aria-label="Tìm bài listening" placeholder="Tìm bài listening..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-100 rounded-xl text-sm font-medium text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-[#d1d590] focus:ring-2 focus:ring-[#fffadd] transition-all" />
                    </div>
                </div>
                {loading ? (
                    <p role="status" className="py-12 text-center text-sm text-slate-400">Đang tải đề Listening...</p>
                ) : error ? (
                    <p role="alert" className="py-12 text-center text-sm text-red-600"><Toast message={error} type="error" />{error}</p>
                ) : filteredListeningTest.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-400">Không tìm thấy đề Listening phù hợp.</p>
                ) : (
                    <>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {paginatedListeningTests.map(test => (
                                <ListeningTestCard
                                    key={test.id}
                                    testId={test.id}
                                    level={test.level}
                                    title={test.title}
                                    topic = {test.topicName}
                                    image_url={test.image_url}
                                    listeningExercise={test.listeningExercises}
                                />
                            ))}
                        </div>
                    </>
                )}
                <Pagination currentPage={currentPage} totalItems={filteredListeningTest.length} pageSize={pageSize} onPageChange={setCurrentPage} />
            </main>
        </div>
    );
}
