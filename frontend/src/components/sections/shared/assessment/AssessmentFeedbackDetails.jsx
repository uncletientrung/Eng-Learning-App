import { AlertTriangle, ArrowRight, CircleCheck, FileText, Lightbulb, MessageSquareText } from "lucide-react";
import { getIeltsCriterion } from "../../../../constant/ieltsCriteria";
import CriterionIcon from "./CriterionIcon";

const FEEDBACK_PANELS = [
  { key: "strengths", title: "Điểm mạnh", icon: CircleCheck, box: "border-emerald-300 bg-emerald-50", heading: "text-emerald-800", badge: "bg-emerald-600" },
  { key: "weaknesses", title: "Điểm cần cải thiện", icon: AlertTriangle, box: "border-rose-300 bg-rose-50", heading: "text-rose-800", badge: "bg-rose-600" },
  { key: "suggestions", title: "Gợi ý", icon: Lightbulb, box: "border-sky-300 bg-sky-50 xl:col-span-2", heading: "text-sky-800", badge: "bg-sky-600" },
];

const cardClass = "overflow-hidden rounded-3xl border border-[#c9d4b5] bg-white shadow-[0_10px_28px_rgba(35,48,20,0.12)]";

function SectionHeading({ icon: Icon, children }) {
  return (
    <h3 className="flex items-center gap-3 text-xl font-black text-[#1e3006]">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#344b1a] text-lime-200">
        <Icon size={20} />
      </span>
      {children}
    </h3>
  );
}

function IssueCard({ issue, index, originalLabel, correctionLabel }) {
  return (
    <li className="overflow-hidden rounded-2xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
        <span className="text-sm font-black text-slate-800">Lỗi {index + 1}</span>
        {issue.category && (
          <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-bold text-white">{issue.category}</span>
        )}
      </div>
      <div className="space-y-3 p-4 text-[15px] leading-6">
        <div className="grid items-stretch gap-2 xl:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-xl bg-rose-50 p-3">
            <p className="text-xs font-black text-rose-800">{originalLabel}</p>
            <p className="mt-1 text-rose-900 [overflow-wrap:anywhere]">{issue.originalText}</p>
          </div>
          <ArrowRight size={18} aria-hidden="true" className="hidden self-center text-slate-500 xl:block" />
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-xs font-black text-emerald-800">{correctionLabel}</p>
            <p className="mt-1 font-semibold text-emerald-900 [overflow-wrap:anywhere]">{issue.correction}</p>
          </div>
        </div>
        {issue.explanation && (
          <p className="text-slate-700"><strong className="text-slate-900">Giải thích:</strong> {issue.explanation}</p>
        )}
      </div>
    </li>
  );
}

function CriterionCard({ criterion, originalLabel, correctionLabel }) {
  const { name, meaning } = getIeltsCriterion(criterion.criterionCode);

  return (
    <article className={cardClass}>
      <header className="flex items-center gap-3 bg-[#344b1a] px-5 py-4 text-white">
        <CriterionIcon code={criterion.criterionCode} className="bg-white/15 text-lime-200" />
        <h4 className="min-w-0 flex-1 text-lg font-black leading-snug">
          {name}
          {meaning && <span className="block text-[15px] font-semibold text-white/85">({meaning})</span>}
        </h4>
        <p className="shrink-0 rounded-xl bg-lime-200 px-3 py-2 text-[#1e3006]">
          <span className="text-2xl font-black leading-none">{Number(criterion.score).toFixed(1)}</span>
          <span className="text-sm font-bold"> / 9</span>
        </p>
      </header>

      <div className="space-y-4 p-5">
        {criterion.feedback && <p className="text-base font-medium leading-7 text-slate-800">{criterion.feedback}</p>}

        <div className="grid gap-3 xl:grid-cols-2">
          {FEEDBACK_PANELS.filter(({ key }) => criterion[key]).map(({ key, title, icon: Icon, box, heading, badge }) => (
            <section key={key} className={`rounded-2xl border p-4 ${box}`}>
              <h5 className={`flex items-center gap-2.5 text-base font-black ${heading}`}>
                <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-lg text-white ${badge}`}>
                  <Icon size={16} />
                </span>
                {title}
              </h5>
              <p className="mt-2 text-[15px] leading-6 text-slate-800">{criterion[key]}</p>
            </section>
          ))}
        </div>

        {criterion.issues?.length > 0 && (
          <section className="pt-1">
            <h5 className="mb-3 text-base font-black text-slate-900">Lỗi chi tiết ({criterion.issues.length})</h5>
            <ul className="space-y-3">
              {criterion.issues.map((issue, index) => <IssueCard key={index} issue={issue} index={index} originalLabel={originalLabel} correctionLabel={correctionLabel} />)}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}

export default function AssessmentFeedbackDetails({ result, originalLabel = "Bản gốc", correctionLabel = "Sửa thành" }) {
  return (
    <>
      {result.overallFeedback && (
        <section className={`${cardClass} p-5 sm:p-6`}>
          <SectionHeading icon={MessageSquareText}>Nhận xét tổng quan</SectionHeading>
          <p className="mt-4 text-base leading-7 text-slate-800">{result.overallFeedback}</p>
        </section>
      )}

      {result.criteria?.length > 0 && (
        <>
          <h3 className="pt-2 text-xl font-black text-[#1e3006]">Phân tích chi tiết từng tiêu chí</h3>
          {result.criteria.map((criterion) => <CriterionCard key={criterion.criterionCode} criterion={criterion} originalLabel={originalLabel} correctionLabel={correctionLabel} />)}
        </>
      )}

      {result.improvedVersion && (
        <section className={`${cardClass} p-5 sm:p-6`}>
          <SectionHeading icon={FileText}>Bài viết tham khảo đã cải thiện</SectionHeading>
          <div className="mt-4 whitespace-pre-wrap rounded-2xl border border-[#dcc98f] bg-[#fffaeb] p-5 text-base leading-8 text-slate-900">
            {result.improvedVersion}
          </div>
        </section>
      )}

      <p className="text-sm font-medium text-slate-600">
        Đây là điểm đánh giá tham khảo từ AI, không phải điểm IELTS chính thức.
      </p>
    </>
  );
}
