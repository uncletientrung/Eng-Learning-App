import { ChevronDown } from 'lucide-react';

// Toàn bộ script của những phần có trong lượt làm, mỗi phần mở ra khi cần.
function ListeningTranscripts({ attempt }) {
  const shown = (attempt.transcripts ?? [])
    .filter((item) => item.transcript)
    .sort((a, b) => Number(a.part) - Number(b.part));
  if (shown.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-6 text-2xl font-black text-[#1e3006]">Toàn bộ script</h2>
      <div className="space-y-4">
        {shown.map((item) => (
          <details key={item.exerciseId} className="group overflow-hidden rounded-2xl border-2 border-[#1e3006]/30 bg-white shadow-md">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 font-bold text-[#1e3006] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e3006] sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 sm:text-lg">Part {item.part} · {item.title}</span>
              <ChevronDown size={24} strokeWidth={2.5} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="whitespace-pre-line border-t border-slate-200 px-4 py-5 text-[15px] leading-relaxed text-slate-800 sm:px-5">
              {item.transcript}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default ListeningTranscripts;
