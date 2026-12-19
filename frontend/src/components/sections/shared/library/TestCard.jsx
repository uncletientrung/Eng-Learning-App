import { BookOpen, Clock, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const actionClass = `
  flex items-center justify-center gap-2 rounded-lg
  border-2 border-[#111] shadow-[3px_3px_0_#111]
  whitespace-nowrap px-3 py-2.5 text-sm font-extrabold
  transition-all duration-100
  hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_#111]
  active:translate-x-[3px] active:translate-y-[3px] active:shadow-none
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-[#ffc926] focus-visible:ring-offset-2
`;

// Band gợi ý theo độ khó của app, không phải phân loại chính thức của IELTS.
const SUGGESTED_BANDS = {
  EASY: 'Band gợi ý 3.0 - 4.5',
  MEDIUM: 'Band gợi ý 5.0 - 6.5',
  HARD: 'Band gợi ý 7.0 - 9.0',
};

const FULL_TEST_PARTS = { reading: 3, listening: 4 };

// Đề Cambridge đủ phần đo được toàn thang điểm nên không gắn band gợi ý.
// Listening dùng chung cho Academic và General Training nên chỉ ghi "Full test".
function getTestLabel(skill, title, partCount) {
  const isFullCambridge = /^cambridge\b/i.test(title?.trim() ?? '') && partCount === FULL_TEST_PARTS[skill];
  if (!isFullCambridge) return undefined;
  return skill === 'reading' ? 'Academic · Full test' : 'Full test';
}

function TestCard({ skill, partLabel, icon: CoverIcon = BookOpen, testId, title, level, imageUrl, exercises = [] }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const label = getTestLabel(skill, title, exercises.length) ?? SUGGESTED_BANDS[level?.trim().toUpperCase()];
  const examPath = `/${skill}/exam/${testId}`;

  return (
    <article className="flex flex-col gap-5 rounded-xl border-[3px] border-[#111] bg-white p-4 shadow-[2px_2px_0_#111] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#fffdf5] hover:shadow-[7px_7px_0_#111] lg:flex-row lg:items-center lg:gap-6 lg:p-5">
      {/* Ảnh bìa + thông tin đề */}
      <div className="flex min-w-0 items-center gap-4 sm:gap-5 lg:flex-1">
        <Link
          to={examPath}
          tabIndex={-1}
          aria-hidden="true"
          className="flex h-32 w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-md border-2 border-[#111] bg-[#ffd6e0] shadow-[3px_3px_0_#111]"
        >
          {imageUrl && !coverFailed ? (
            <img
              src={imageUrl}
              alt=""
              decoding="async"
              onError={() => setCoverFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <CoverIcon size={30} className="text-[#111]" />
          )}
        </Link>

        <div className="min-w-0">
          {label && (
            <span className="inline-block whitespace-nowrap rounded-md border-2 border-[#111] bg-[#ffd6e0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111]">
              {label}
            </span>
          )}
          <h3 className="mt-2.5 text-lg font-black leading-snug text-[#111] sm:text-xl">
            <Link to={examPath} className="transition-colors hover:text-brand-dark">
              {title}
            </Link>
          </h3>
          <p className="mt-1.5 text-[13px] font-semibold text-slate-600">
            {exercises.length} {partLabel} · Giao diện chuẩn thi thật
          </p>
        </div>
      </div>

      {/* Danh sách phần */}
      <ol className="min-w-0 space-y-3 border-t-2 border-[#111] pt-4 lg:flex-1 lg:border-l-2 lg:border-t-0 lg:py-1 lg:pl-6">
        {exercises.map((exercise) => (
          <li key={exercise.id} className="flex items-start gap-3">
            <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md border-2 border-[#111] bg-[#ffc926] px-1 text-xs font-black text-[#111]">
              {exercise.part}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug text-[#111]">{exercise.title}</p>
              {exercise.topicName && (
                <p className="mt-0.5 text-xs font-semibold text-slate-600">{exercise.topicName}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-40 lg:grid-cols-1">
        <Link to={examPath} className={`${actionClass} bg-[#ffc926] text-[#111] hover:bg-[#ffd84d]`}>
          <Play size={14} className="fill-current" aria-hidden="true" />
          Luyện tập
        </Link>
        <Link
          to={`${examPath}?mode=full_test`}
          className={`${actionClass} bg-brand-dark text-white hover:bg-[#3f5025]`}
        >
          <Clock size={15} aria-hidden="true" />
          Đi thi
        </Link>
      </div>
    </article>
  );
}

export default TestCard;
