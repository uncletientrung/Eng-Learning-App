import { ArrowRight, Mic, RotateCcw } from 'lucide-react'

export default function SpeakingReviewActions({
  isLastQuestion,
  skippedQuestions = 0,
  isSubmitting,
  onRerecord,
  onNext,
}) {
  return (
    <footer className="mt-2 flex-none rounded-2xl border-[4px] border-[#111] bg-white px-4 py-3 shadow-[4px_4px_0_rgba(0,0,0,0.15)]">
      {skippedQuestions > 0 && (
        <p role="status" className="mb-3 text-center text-sm font-bold text-[#52633b]">
          Đã hết thời gian của part này. Còn {skippedQuestions} câu chưa trả lời, bạn hãy nộp bài hoặc ghi âm lại câu vừa rồi ngắn hơn.
        </p>
      )}
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRerecord}
          disabled={isSubmitting}
          className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#111] bg-white px-5 py-2.5 text-sm font-extrabold text-[#111] shadow-[3px_3px_0_#111] disabled:opacity-50"
        >
          <Mic size={16} />
          Ghi âm lại
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={isSubmitting}
          className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#111] bg-[#ffc926] px-5 py-2.5 text-sm font-extrabold text-[#111] shadow-[3px_3px_0_#111] disabled:opacity-50"
        >
          {isSubmitting
            ? 'Đang nộp...'
            : isLastQuestion
              ? 'Nộp bài'
              : 'Câu hỏi tiếp theo'}
          {!isSubmitting && <ArrowRight size={16} />}
        </button>
      </div>
    </footer>
  )
}

export function SpeakingCancelRerecordButton({ onCancel, disabled }) {
  return (
    <div className="mt-2 flex justify-center">
      <button
        type="button"
        onClick={onCancel}
        disabled={disabled}
        className="flex items-center gap-2 rounded-lg border-2 border-[#111] bg-white px-4 py-2 text-xs font-bold disabled:opacity-50"
      >
        <RotateCcw size={14} />
        Giữ lại bản ghi trước
      </button>
    </div>
  )
}
