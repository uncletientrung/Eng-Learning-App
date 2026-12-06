import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { submissionControlClass } from "./adminSubmissionStyles";

export function SearchFilter({ value, onSearch }) {
  const [draft, setDraft] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const timer = useRef(null);
  if (value !== previousValue) {
    setPreviousValue(value);
    setDraft(value);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    window.clearTimeout(timer.current);
  }, [value]);

  return <label className="relative min-w-0 flex-1 [&_input]:pl-[37px]">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={16} />
    <input className={submissionControlClass} aria-label="Tìm học viên hoặc đề" placeholder="Tên, email học viên hoặc tên đề..." value={draft} onChange={(event) => {
      const next = event.target.value;
      setDraft(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => onSearch(next.trim()), 300);
    }} />
  </label>;
}

export function ScoreDateFilters({ filters, changeFilters }) {
  const inputClass = "h-full min-w-0 w-full bg-transparent px-2 text-xs! text-[#1b1d22] focus-visible:outline-2 focus-visible:outline-[#4f7cf7]";
  return <>
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 text-xs! font-bold text-[#6b7080]">Khoảng điểm</legend>
      <div className="flex h-10 items-center rounded-[10px] border border-[#d2d7e0] bg-white text-[#6b7080]">
        <input className={inputClass} aria-label="Điểm tối thiểu" type="number" min="0" max="9" step="0.5" placeholder="0" value={filters.minimumScore} onChange={(event) => changeFilters({ minimumScore: event.target.value })} />
        <span aria-hidden="true">–</span>
        <input className={inputClass} aria-label="Điểm tối đa" type="number" min="0" max="9" step="0.5" placeholder="9" value={filters.maximumScore} onChange={(event) => changeFilters({ maximumScore: event.target.value })} />
      </div>
    </fieldset>
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 text-xs! font-bold text-[#6b7080]">Khoảng ngày</legend>
      <div className="flex h-10 items-center rounded-[10px] border border-[#d2d7e0] bg-white text-[#6b7080]">
        <input className={inputClass} aria-label="Từ ngày" type="date" value={filters.from} onChange={(event) => changeFilters({ from: event.target.value })} />
        <span aria-hidden="true">–</span>
        <input className={inputClass} aria-label="Đến ngày" type="date" value={filters.to} onChange={(event) => changeFilters({ to: event.target.value })} />
      </div>
    </fieldset>
  </>;
}
