import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

// topics: [{ id, name, count }], selected: danh sách id, rỗng nghĩa là chọn tất cả.
function TopicDropdown({ topics, noun = 'chủ đề', selected, onToggle, onClear }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const label =
    selected.length === 0
      ? `Tất cả ${noun}`
      : selected.length === 1
        ? topics.find((topic) => topic.id === selected[0])?.name ?? `1 ${noun}`
        : `${selected.length} ${noun}`;

  return (
    <div
      ref={rootRef}
      className="relative w-full md:w-64"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="exam-topic-menu"
        onClick={() => setOpen((previous) => !previous)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border-2 border-[#111] px-4 py-2.5 text-sm font-bold text-[#111] outline-none transition focus-visible:ring-2 focus-visible:ring-[#ffc926] focus-visible:ring-offset-2 ${
          selected.length > 0 ? 'bg-[#ffc926]' : 'bg-white hover:bg-[#fff8df]'
        }`}
      >
        <span className="truncate">{label}</span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id="exam-topic-menu"
          role="group"
          aria-label={`Chọn ${noun}`}
          className="absolute right-0 top-full z-30 mt-2 w-full overflow-hidden rounded-lg border-2 border-[#111] bg-white shadow-[4px_4px_0_#111] md:w-80"
        >
          <div className="max-h-72 overflow-y-auto overscroll-contain p-1.5" data-lenis-prevent>
            {topics.map(({ id, name, count }) => (
              <label
                key={id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-[#fff8df]"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(id)}
                  onChange={() => onToggle(id)}
                  className="h-4 w-4 shrink-0 accent-brand-dark"
                />
                <span className="min-w-0 flex-1">{name}</span>
                <span className="text-xs font-bold text-slate-500">{count} đề</span>
              </label>
            ))}
          </div>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClear();
                triggerRef.current?.focus();
              }}
              className="w-full border-t-2 border-[#111] bg-[#fffdf5] px-4 py-2.5 text-sm font-bold text-[#111] hover:bg-[#fff8df]"
            >
              Bỏ chọn tất cả
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default TopicDropdown;
