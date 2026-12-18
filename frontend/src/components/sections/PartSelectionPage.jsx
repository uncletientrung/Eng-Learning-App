import { ArrowLeft, ArrowRight, BookOpen, Headphones } from 'lucide-react';
import { Link } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import LinkButton from '../ui/LinkButton';
import { normalizeTest } from '../../utils/examTests';

const cardClass = `
  group flex items-center gap-4 rounded-xl border-[3px] border-[#111] p-4
  shadow-[5px_5px_0_#111] transition-all duration-150
  hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#111]
  active:translate-x-[5px] active:translate-y-[5px] active:shadow-none
  focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-[#ffc926] focus-visible:ring-offset-2
  sm:gap-5 sm:p-5
`;

const LABELS = {
  reading: { part: 'bài đọc', icon: BookOpen },
  listening: { part: 'phần nghe', icon: Headphones },
};

function getQuestionLabel({ questionNumbers }) {
  if (questionNumbers.length === 0) return '';
  return `Câu ${Math.min(...questionNumbers)} - ${Math.max(...questionNumbers)}`;
}

// Trang chọn phần của một đề Reading hoặc Listening.
const PartSelectionPage = ({ examid, type, test }) => {
  const { part: partLabel, icon: FullTestIcon } = LABELS[type];
  const exercises = test ? normalizeTest(test, type).exercises : [];
  const totalQuestions = exercises.reduce((total, exercise) => total + exercise.questionNumbers.length, 0);
  const examPath = `/${type}/exam/${examid}`;

  return (
    <MainLayout>
      <section className="relative flex min-h-[101vh] w-full flex-col overflow-hidden bg-brand">
        <div
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'linear-gradient(rgb(255,255,255) 1px, transparent 1px), linear-gradient(90deg, rgb(255,255,255) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <main className="relative z-10 mx-auto mb-10 mt-32 w-[calc(100%-2rem)] max-w-[960px] rounded-[24px] border-4 border-[#111] bg-white px-6 pb-12 pt-8 shadow-[0_18px_50px_rgba(31,41,55,0.10)] md:w-[calc(100%-3rem)] md:px-10 lg:px-12">
          <LinkButton
            to={`/${type}`}
            backgroundColor="bg-white"
            textColor="text-black"
            className="gap-1.5 px-6 py-2"
          >
            <ArrowLeft size={16} />
            Danh sách đề
          </LinkButton>

          {!test ? (
            <p role="status" className="py-10 text-slate-600">Đang tải dữ liệu bài kiểm tra...</p>
          ) : (
            <>
              <header className="mb-8 mt-6">
                <h1
                  className="text-3xl font-black leading-tight tracking-tight text-[#1e3006] md:text-4xl"
                  style={{ fontFamily: '"Segoe UI Black", "Segoe UI", sans-serif' }}
                >
                  {test.title}
                </h1>
                <p
                  className="mt-3 text-lg font-medium text-slate-600"
                  style={{ fontFamily: '"Segoe UI Semibold", "Segoe UI", sans-serif' }}
                >
                  Luyện từng {partLabel} hoặc cả đề, không giới hạn thời gian.
                </p>
              </header>

              {exercises.length === 0 ? (
                <p className="rounded-xl border-[3px] border-[#111] bg-[#fffdf5] p-8 text-center font-bold text-slate-600">
                  Đề này chưa có {partLabel} nào.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {exercises.map((exercise) => {
                    const details = [exercise.topicName, getQuestionLabel(exercise)].filter(Boolean);
                    return (
                      <Link
                        key={exercise.id}
                        to={`${examPath}?mode=practice&part=${encodeURIComponent(exercise.part)}`}
                        className={`${cardClass} bg-white hover:bg-[#fffdf5]`}
                      >
                        <span className="flex h-12 min-w-12 shrink-0 items-center justify-center rounded-md border-2 border-[#111] bg-[#ffc926] px-2 text-xl font-black text-[#111]">
                          {exercise.part}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black leading-snug text-[#111] sm:text-lg">
                            {exercise.title}
                          </span>
                          {details.length > 0 && (
                            <span className="mt-1 block text-[13px] font-semibold text-slate-600">
                              {details.join(' · ')}
                            </span>
                          )}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-sm font-extrabold text-brand-dark">
                          <span className="hidden sm:inline">Luyện tập</span>
                          <ArrowRight
                            size={18}
                            strokeWidth={2.5}
                            aria-hidden="true"
                            className="transition-transform group-hover:translate-x-1"
                          />
                        </span>
                      </Link>
                    );
                  })}

                  <Link
                    to={`${examPath}?mode=full_practice`}
                    className={`${cardClass} mt-3 bg-brand-dark text-white hover:bg-[#3f5025]`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border-2 border-[#111] bg-white text-[#111]">
                      <FullTestIcon size={24} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-black leading-snug sm:text-lg">Luyện cả đề</span>
                      <span className="mt-1 block text-[13px] font-semibold text-white/90">
                        {exercises.length} {partLabel}
                        {totalQuestions > 0 && ` · ${totalQuestions} câu`}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-sm font-extrabold">
                      <span className="hidden sm:inline">Luyện tập</span>
                      <ArrowRight
                        size={18}
                        strokeWidth={2.5}
                        aria-hidden="true"
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </span>
                  </Link>
                </div>
              )}
            </>
          )}
        </main>
      </section>
    </MainLayout>
  );
};

export default PartSelectionPage;
