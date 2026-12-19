import { useId } from "react";
import { getIeltsCriterion } from "../../../../constant/ieltsCriteria";
import CriterionIcon from "./CriterionIcon";

const SCORE_MILESTONES = [
  { score: 0, label: "0", title: "Mới bắt đầu" },
  { score: 3, label: "3", title: "Cần củng cố" },
  { score: 5, label: "5", title: "Đang tiến bộ" },
  { score: 7, label: "7", title: "Vững vàng" },
  { score: 9, label: "9", title: "Xuất sắc" },
];

function getScoreLevel(score) {
  if (score <= 3) return "Cần củng cố nền tảng";
  if (score <= 5) return "Đang tiến bộ";
  if (score <= 7) return "Vững vàng";
  return "Xuất sắc";
}

function ScoreMeter({ score, light = false }) {
  const percentage = Math.min(100, Math.max(0, (score / 9) * 100));

  return (
    <div
      className={`relative ${light ? "" : "pt-2"}`}
      role="img"
      aria-label={`Điểm ${score} trên 9`}
    >
      <div
        className={`relative overflow-hidden rounded-full ${
          light ? "h-3 bg-[#d5decb]" : "h-3 bg-white/20"
        }`}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ${
            light ? "from-[#6a8042] to-[#344b1a]" : "from-lime-300 via-emerald-300 to-teal-200"
          }`}
          style={{ width: `${percentage}%` }}
        />
        <div className="absolute inset-0 grid grid-cols-9">
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              className="border-r border-white/60 last:border-0"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function AssessmentScoreSummary({ result, skill }) {
  const titleId = useId();
  const score = Number(result.overallScore);
  const markerPosition = Math.min(100, Math.max(0, (score / 9) * 100));

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-3xl border border-[#c9d4b5] bg-white shadow-[0_10px_28px_rgba(35,48,20,0.12)]"
    >
      <div className="bg-gradient-to-br from-[#1e3006] via-[#344b1a] to-[#536b32] p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-200/80">
              {skill} assessment
            </p>
            <h3
              id={titleId}
              className="mt-2 text-2xl font-black tracking-tight sm:text-3xl"
            >
              Kết quả chấm bài
            </h3>
            <p className="mt-2 text-sm text-white/70">
              Điểm IELTS {skill} ước lượng
            </p>
          </div>

          <div className="flex min-w-[120px] items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                Overall band
              </p>
              <p className="text-4xl font-black leading-none text-lime-200">
                {score.toFixed(1)}
              </p>
            </div>
            <span className="text-xs font-semibold text-white/50">/ 9.0</span>
          </div>
        </div>

        <div className="mt-7 rounded-2xl border border-white/10 bg-black/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-white">
                Mốc hiện tại: {getScoreLevel(score)}
              </p>
              <p className="mt-1 text-xs text-white/60">
                Thang điểm IELTS từ 0 đến 9
              </p>
            </div>
          </div>

          <div className="relative mt-8">
            <div
              className="absolute -top-7 transition-[left] duration-700"
              style={{ left: `${markerPosition}%` }}
            >
              <span
                className="block rounded-lg bg-lime-200 px-2 py-1 text-xs font-black text-[#1e3006] shadow-lg"
                style={{
                  transform: `translateX(${
                    score <= 0 ? "0" : score >= 9 ? "-100%" : "-50%"
                  })`,
                }}
              >
                {score.toFixed(1)}
              </span>
            </div>
            <ScoreMeter score={score} />
            <div className="relative mt-3 h-9">
              {SCORE_MILESTONES.map((milestone) => (
                <div
                  key={milestone.score}
                  className="absolute text-center"
                  style={{ left: `${(milestone.score / 9) * 100}%` }}
                >
                  <span
                    className="block text-[13px] font-black text-white"
                    style={{
                      transform: `translateX(${
                        milestone.score === 0
                          ? "0"
                          : milestone.score === 9
                            ? "-100%"
                            : "-50%"
                      })`,
                    }}
                  >
                    {milestone.label}
                  </span>
                  <span
                    className="mt-0.5 hidden whitespace-nowrap text-[11px] sm:block text-white/75"
                    style={{
                      transform: `translateX(${
                        milestone.score === 0
                          ? "0"
                          : milestone.score === 9
                            ? "-100%"
                            : "-50%"
                      })`,
                    }}
                  >
                    {milestone.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7">
        <h4 className="mb-4 text-xl font-black text-[#1e3006]">
          Điểm theo từng tiêu chí
        </h4>

        <div className="grid gap-4 xl:grid-cols-2">
          {result.criteria?.map((criterion) => {
            const { name, meaning } = getIeltsCriterion(criterion.criterionCode);
            const criterionScore = Number(criterion.score);

            return (
              <article
                key={criterion.criterionCode}
                className="flex flex-col rounded-2xl border border-[#b5c39c] bg-[#f3f6ea] p-4"
              >
                <div className="mb-4 flex items-start gap-3">
                  <CriterionIcon
                    code={criterion.criterionCode}
                    className="bg-[#344b1a] text-lime-200"
                  />
                  <h5 className="min-w-0 flex-1 text-base font-black leading-snug text-slate-900">
                    {name}
                    {meaning && (
                      <span className="mt-0.5 block text-sm font-semibold text-slate-600">
                        ({meaning})
                      </span>
                    )}
                  </h5>
                  <span className="text-3xl font-black leading-none text-[#344b1a]">
                    {criterionScore.toFixed(1)}
                  </span>
                </div>

                <div className="mt-auto">
                  <ScoreMeter score={criterionScore} light />
                  <div className="mt-2 flex justify-between text-[13px] font-bold text-slate-600">
                    <span>0</span>
                    <span className="text-[#344b1a]">{getScoreLevel(criterionScore)}</span>
                    <span>9</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AssessmentScoreSummary;
