import { Search, X } from 'lucide-react';
import TopicDropdown from './TopicDropdown';

const QUESTION_TYPES = ['True-False', 'Yes-No', 'Multiple-Choice', 'Fill-in-Blank'];

const toggleItem = (list, item) =>
  list.includes(item) ? list.filter((value) => value !== item) : [...list, item];

function TypePill({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-lg border-2 border-[#111] px-3.5 py-1.5 text-[13px] font-bold transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffc926] focus-visible:ring-offset-2 ${
        active
          ? 'translate-x-0.5 translate-y-0.5 bg-brand-dark text-white'
          : 'bg-white text-[#111] shadow-[2px_2px_0_#111] hover:bg-[#fff8df] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none'
      }`}
    >
      {children}
    </button>
  );
}

function QuestionTypeFilter({
  search,
  onSearchChange,
  selectedTypes,
  onTypesChange,
  topics,
  selectedTopics,
  onTopicsChange,
  resultCount,
}) {
  const hasFilter = Boolean(search.trim()) || selectedTypes.length > 0 || selectedTopics.length > 0;

  const clearAll = () => {
    onSearchChange('');
    onTypesChange([]);
    onTopicsChange([]);
  };

  return (
    <section id="reading-qtype-filter" aria-label="Bộ lọc đề Reading" className="mb-6">
      <div className="space-y-4 rounded-xl border-[3px] border-[#111] bg-[#fffdf5] p-4 shadow-[5px_5px_0_#111]">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Tìm bài Reading"
              placeholder="Tìm đề hoặc bài đọc..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-lg border-2 border-[#111] bg-white py-2.5 pl-11 pr-4 text-sm font-bold text-slate-700 outline-none transition placeholder:font-semibold placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#ffc926] focus-visible:ring-offset-2"
            />
          </div>
          {topics.length > 0 && (
            <TopicDropdown
              topics={topics}
              selected={selectedTopics}
              onToggle={(name) => onTopicsChange(toggleItem(selectedTopics, name))}
              onClear={() => onTopicsChange([])}
            />
          )}
        </div>

        <div role="group" aria-label="Dạng câu hỏi" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-full text-sm font-bold text-slate-600 sm:w-auto">Dạng câu hỏi:</span>
          <TypePill active={selectedTypes.length === 0} onClick={() => onTypesChange([])}>
            Tất cả
          </TypePill>
          {QUESTION_TYPES.map((type) => (
            <TypePill
              key={type}
              active={selectedTypes.includes(type)}
              onClick={() => onTypesChange(toggleItem(selectedTypes, type))}
            >
              {type}
            </TypePill>
          ))}
          <p role="status" className="ml-auto whitespace-nowrap text-sm font-bold text-slate-600">
            {resultCount !== null && (
              <>
                Tìm thấy <span className="text-base font-black text-brand-dark">{resultCount}</span> đề
              </>
            )}
          </p>
        </div>

        {hasFilter && (
          <div className="flex flex-wrap items-center gap-2 border-t-2 border-[#111] pt-3">
            {selectedTopics.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={`Bỏ chủ đề ${name}`}
                onClick={() => onTopicsChange(toggleItem(selectedTopics, name))}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#111] bg-[#ffc926] py-0.5 pl-2.5 pr-1.5 text-xs font-bold text-[#111] hover:bg-[#ffd84d]"
              >
                {name}
                <X size={13} strokeWidth={3} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="px-1 text-sm font-bold text-brand-dark underline underline-offset-4 hover:text-[#111]"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default QuestionTypeFilter;
