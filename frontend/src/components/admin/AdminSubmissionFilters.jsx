import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

export function SearchFilter({ value, onSearch, label = "Tìm học viên hoặc đề", placeholder = "Tên, email học viên hoặc tên đề..." }) {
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

  return <label>
    <Search size={20} />
    <input aria-label={label} placeholder={placeholder} value={draft} onChange={(event) => {
      const next = event.target.value;
      setDraft(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => onSearch(next.trim()), 300);
    }} />
  </label>;
}

export function ScoreDateFilters({ filters, changeFilters, maxScore = 9, scoreStep = 0.5 }) {
  const inputClass = "w-full min-w-0 border-0! bg-transparent! px-3";
  return <>
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 text-[15px]! font-bold text-[#6b7080]">Khoảng điểm</legend>
      <div className="admin-field flex items-center rounded-[13px] bg-white px-0! py-0! text-[#6b7080]">
        <input className={inputClass} aria-label="Điểm tối thiểu" type="number" min="0" max={maxScore} step={scoreStep} placeholder="0" value={filters.minimumScore} onChange={(event) => changeFilters({ minimumScore: event.target.value })} />
        <span aria-hidden="true">–</span>
        <input className={inputClass} aria-label="Điểm tối đa" type="number" min="0" max={maxScore} step={scoreStep} placeholder={maxScore} value={filters.maximumScore} onChange={(event) => changeFilters({ maximumScore: event.target.value })} />
      </div>
    </fieldset>
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 text-[15px]! font-bold text-[#6b7080]">Khoảng ngày</legend>
      <div className="admin-field flex items-center rounded-[13px] bg-white px-0! py-0! text-[#6b7080]">
        <input className={inputClass} aria-label="Từ ngày" type="date" value={filters.from} onChange={(event) => changeFilters({ from: event.target.value })} />
        <span aria-hidden="true">–</span>
        <input className={inputClass} aria-label="Đến ngày" type="date" value={filters.to} onChange={(event) => changeFilters({ to: event.target.value })} />
      </div>
    </fieldset>
  </>;
}
