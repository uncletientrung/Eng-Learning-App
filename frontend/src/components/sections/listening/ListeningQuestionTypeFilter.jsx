import {useEffect, useState} from "react";
import {getTopics} from "../../../services/topicAPI.js";

const QUESTION_TYPES = [
    'Multiple-Choice', 'Note-Completion', 'Note-Completion-Part-4'
];

const ListeningQuestionTypeFilter = ({selectedTypes,
                                setSelectedTypes,selectedTopic,setSelectedTopic}) => {
    const [TopicTypeFilter, setTopicTypeFilter] = useState([]);
    const handleSelect = (type) => {
        setSelectedTypes(prev =>
            prev.includes(type)
                ? prev.filter(t => t !== type)
                : [...prev, type]
        );
    };
useEffect(() => {
    const fetchTopic = async () =>{
        const response = await getTopics();
        setTopicTypeFilter(response);
    }
    fetchTopic();
},[])
    return (
        <div id="listening-qtype-filter" className="bg-white border border-slate-100 rounded-2xl p-5 mb-6 scroll-mt-24 ">
            <div className="w-full flex items-center justify-between text-xs font-black text-slate-500 uppercase tracking-widest">
        <span className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-funnel w-3.5 h-3.5" aria-hidden="true">
            <path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z" />
          </svg>
          Lọc theo tiêu chí
        </span>

            </div>
            <div className="overflow-hidden space-y-4 pt-4" style={{ height: 'auto', opacity: 1 }}>
                <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            Dạng câu hỏi <span className="normal-case tracking-normal font-bold text-slate-300">— chọn nhiều dạng cùng lúc</span>
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <div className="flex flex-wrap gap-2">
                            {QUESTION_TYPES.map((type) => (
                                <button key={type} onClick={() => handleSelect(type)}    className={`px-3 py-1.5 rounded-full text-xs font-black border transition-all
                                ${selectedTypes.includes(type) ? "bg-[#5a6d38] text-white border-[#5a6d38]" : "bg-white text-slate-600 border-slate-200"}`}>
                                    {type}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <select className="w-full min-h-9 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 outline-none cursor-pointer focus:border-[#5a6d38] transition-colors" value={selectedTopic} onChange={(e) =>{setSelectedTopic(e.target.value)}}>
                                <option value="">
                                    Tất cả chủ đề
                                </option>
                                {TopicTypeFilter.map(topic => (
                                        <option value={topic.name} key={topic.id}>
                                            {topic.name}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ListeningQuestionTypeFilter;