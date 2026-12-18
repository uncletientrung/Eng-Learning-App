import { ChevronDown, Search, X } from 'lucide-react';
import TopicDropdown from './TopicDropdown';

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

const STATUS_OPTIONS = [
  { id: 'ALL', label: 'Mọi trạng thái' },
  { id: 'NOT_STARTED', label: 'Chưa làm' },
  { id: 'PRACTICED', label: 'Đã luyện' },
];

// Khung lọc dùng chung cho danh sách đề của 4 kỹ năng.
// types, topics: [{ id, label }] và [{ id, name, count }]. Không truyền onStatusChange thì ẩn ô trạng thái.
function QuestionTypeFilter({
  skillName,
  searchPlaceholder,
  typeLabel = 'Dạng câu hỏi',
  singleType = false,
  types,
  search,
  onSearchChange,
  selectedTypes,
  onTypesChange,
  topics,
  topicNoun,
  selectedTopics,
  onTopicsChange,
  status = 'ALL',
  onStatusChange,
  resultCount,
  resultUnit = 'đề',
}) {
  const hasFilter =
    Boolean(search.trim()) || selectedTypes.length > 0 || selectedTopics.length > 0 || status !== 'ALL';

  const clearAll = () => {
    onSearchChange('');
    onTypesChange([]);
    onTopicsChange([]);
    if (status !== 'ALL') onStatusChange('ALL');
  };

  const toggleType = (id) => {
    if (singleType) onTypesChange(selectedTypes.includes(id) ? [] : [id]);
    else onTypesChange(toggleItem(selectedTypes, id));
  };

  return (
    <section aria-label={`Bộ lọc đề ${skillName}`} className="mb-5">
      <div className="space-y-4 rounded-xl border-[3px] border-[#111] bg-[#fffdf5] p-4 shadow-[2px_2px_0_#111]">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={`Tìm bài ${skillName}`}
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-lg border-2 border-[#111] bg-white py-2.5 pl-11 pr-4 text-sm font-bold text-slate-700 outline-none transition placeholder:font-semibold placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-[#ffc926] focus-visible:ring-offset-2"
            />
          </div>
          {topics.length > 0 && (
            <TopicDropdown
              topics={topics}
              noun={topicNoun}
              selected={selectedTopics}
              onToggle={(id) => onTopicsChange(toggleItem(selectedTopics, id))}
              onClear={() => onTopicsChange([])}
            />
          )}
          {onStatusChange && (
            <div className="relative w-full md:w-48">
              <select
                aria-label="Trạng thái luyện tập"
                value={status}
                onChange={(event) => onStatusChange(event.target.value)}
                className={`w-full cursor-pointer appearance-none rounded-lg border-2 border-[#111] py-2.5 pl-4 pr-10 text-sm font-bold text-[#111] outline-none transition focus-visible:ring-2 focus-visible:ring-[#ffc926] focus-visible:ring-offset-2 ${
                  status === 'ALL' ? 'bg-white hover:bg-[#fff8df]' : 'bg-[#ffc926]'
                }`}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id} className="bg-white">{option.label}</option>
                ))}
              </select>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
              />
            </div>
          )}
        </div>

        <div role="group" aria-label={typeLabel} className="flex flex-wrap items-center gap-2">
          <span className="mr-1 w-full text-sm font-bold text-slate-600 sm:w-auto">{typeLabel}:</span>
          <TypePill active={selectedTypes.length === 0} onClick={() => onTypesChange([])}>
            Tất cả
          </TypePill>
          {types.map(({ id, label }) => (
            <TypePill
              key={id}
              active={selectedTypes.includes(id)}
              onClick={() => toggleType(id)}
            >
              {label}
            </TypePill>
          ))}
          <p role="status" className="ml-auto whitespace-nowrap text-sm font-bold text-slate-600">
            {resultCount !== null && (
              <>
                Tìm thấy <span className="text-base font-black text-brand-dark">{resultCount}</span> {resultUnit}
              </>
            )}
          </p>
        </div>

        {hasFilter && (
          <div className="flex flex-wrap items-center gap-2 border-t-2 border-[#111] pt-3">
            {topics.filter(({ id }) => selectedTopics.includes(id)).map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-label={`Bỏ chọn ${name}`}
                onClick={() => onTopicsChange(toggleItem(selectedTopics, id))}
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
