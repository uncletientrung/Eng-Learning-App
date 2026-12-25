import { CircleCheck, CircleHelp, Layers, Lightbulb } from "lucide-react";
import { Link } from "react-router-dom";
import { isReviewDue, useVocabularyProgress } from "../flashcard/flashcardProgress";
import { useNotebookFolders } from "../notebook/notebookStorage";

const badgePath = "M99.00 50.00L98.79 51.28L98.17 52.52L97.21 53.72L95.98 54.83L94.62 55.87L93.23 56.85L91.93 57.77L90.85 58.68L90.06 59.62L89.60 60.61L89.50 61.70L89.72 62.91L90.20 64.24L90.86 65.68L91.57 67.22L92.24 68.81L92.74 70.39L92.98 71.90L92.89 73.29L92.44 74.50L91.61 75.50L90.45 76.27L89.02 76.82L87.41 77.18L85.70 77.39L84.01 77.54L82.43 77.70L81.04 77.95L79.88 78.36L78.99 78.99L78.36 79.88L77.95 81.04L77.70 82.43L77.54 84.01L77.39 85.70L77.18 87.41L76.82 89.02L76.27 90.45L75.50 91.61L74.50 92.44L73.29 92.89L71.90 92.98L70.39 92.74L68.81 92.24L67.22 91.57L65.68 90.86L64.24 90.20L62.91 89.72L61.70 89.50L60.61 89.60L59.62 90.06L58.68 90.85L57.77 91.93L56.85 93.23L55.87 94.62L54.83 95.98L53.72 97.21L52.52 98.17L51.28 98.79L50.00 99.00L48.72 98.79L47.48 98.17L46.28 97.21L45.17 95.98L44.13 94.62L43.15 93.23L42.23 91.93L41.32 90.85L40.38 90.06L39.39 89.60L38.30 89.50L37.09 89.72L35.76 90.20L34.32 90.86L32.78 91.57L31.19 92.24L29.61 92.74L28.10 92.98L26.71 92.89L25.50 92.44L24.50 91.61L23.73 90.45L23.18 89.02L22.82 87.41L22.61 85.70L22.46 84.01L22.30 82.43L22.05 81.04L21.64 79.88L21.01 78.99L20.12 78.36L18.96 77.95L17.57 77.70L15.99 77.54L14.30 77.39L12.59 77.18L10.98 76.82L9.55 76.27L8.39 75.50L7.56 74.50L7.11 73.29L7.02 71.90L7.26 70.39L7.76 68.81L8.43 67.22L9.14 65.68L9.80 64.24L10.28 62.91L10.50 61.70L10.40 60.61L9.94 59.62L9.15 58.68L8.07 57.77L6.77 56.85L5.38 55.87L4.02 54.83L2.79 53.72L1.83 52.52L1.21 51.28L1.00 50.00L1.21 48.72L1.83 47.48L2.79 46.28L4.02 45.17L5.38 44.13L6.77 43.15L8.07 42.23L9.15 41.32L9.94 40.38L10.40 39.39L10.50 38.30L10.28 37.09L9.80 35.76L9.14 34.32L8.43 32.78L7.76 31.19L7.26 29.61L7.02 28.10L7.11 26.71L7.56 25.50L8.39 24.50L9.55 23.73L10.98 23.18L12.59 22.82L14.30 22.61L15.99 22.46L17.57 22.30L18.96 22.05L20.12 21.64L21.01 21.01L21.64 20.12L22.05 18.96L22.30 17.57L22.46 15.99L22.61 14.30L22.82 12.59L23.18 10.98L23.73 9.55L24.50 8.39L25.50 7.56L26.71 7.11L28.10 7.02L29.61 7.26L31.19 7.76L32.78 8.43L34.32 9.14L35.76 9.80L37.09 10.28L38.30 10.50L39.39 10.40L40.38 9.94L41.32 9.15L42.23 8.07L43.15 6.77L44.13 5.38L45.17 4.02L46.28 2.79L47.48 1.83L48.72 1.21L50.00 1.00L51.28 1.21L52.52 1.83L53.72 2.79L54.83 4.02L55.87 5.38L56.85 6.77L57.77 8.07L58.68 9.15L59.62 9.94L60.61 10.40L61.70 10.50L62.91 10.28L64.24 9.80L65.68 9.14L67.22 8.43L68.81 7.76L70.39 7.26L71.90 7.02L73.29 7.11L74.50 7.56L75.50 8.39L76.27 9.55L76.82 10.98L77.18 12.59L77.39 14.30L77.54 15.99L77.70 17.57L77.95 18.96L78.36 20.12L78.99 21.01L79.88 21.64L81.04 22.05L82.43 22.30L84.01 22.46L85.70 22.61L87.41 22.82L89.02 23.18L90.45 23.73L91.61 24.50L92.44 25.50L92.89 26.71L92.98 28.10L92.74 29.61L92.24 31.19L91.57 32.78L90.86 34.32L90.20 35.76L89.72 37.09L89.50 38.30L89.60 39.39L90.06 40.38L90.85 41.32L91.93 42.23L93.23 43.15L94.62 44.13L95.98 45.17L97.21 46.28L98.17 47.48L98.79 48.72L99.00 50.00Z";
const SOLID_DAYS = 21;

const tiles = [
    { key: "solid", label: "Nhớ chắc", icon: CircleCheck, color: "#20b486", position: { left: "4%", top: "0px", rotate: "-3deg" } },
    { key: "partial", label: "Hơi nhớ", icon: Lightbulb, color: "#ffc02e", position: { left: "51%", top: "8px", rotate: "2deg" } },
    { key: "forgotten", label: "Chưa nhớ", icon: CircleHelp, color: "#f0512d", position: { left: "26%", top: "132px", rotate: "-2deg" } },
];

function memoryLevel({ status, lastReviewedAt, nextReviewAt }) {
    if (status === 1) return "forgotten";
    const days = (Date.parse(nextReviewAt) - Date.parse(lastReviewedAt)) / 86_400_000;
    return status === 3 && days >= SOLID_DAYS ? "solid" : "partial";
}

export default function DashboardVocabulary() {
    const folders = useNotebookFolders();
    const { progress, loaded, error } = useVocabularyProgress();
    const entries = Object.values(progress);
    // Từ trong bộ cá nhân mà chưa ôn lần nào cũng là từ chưa nhớ.
    const newWords = folders.flatMap((folder) => folder.words ?? []).filter((word) => !progress[word.id]).length;
    const counts = { solid: 0, partial: 0, forgotten: newWords };
    entries.forEach((entry) => { counts[memoryLevel(entry)]++; });
    const total = entries.length + newWords;
    const dueCount = entries.filter((entry) => isReviewDue(entry)).length;
    const pendingText = error ? "Chưa tải được tiến độ từ vựng" : "Đang tải tiến độ từ vựng...";

    return (
        <section className="td-pop relative isolate rounded-[30px] overflow-hidden bg-[#9b5de5] text-white min-h-[340px] px-6 pt-6 flex flex-col gap-2" style={{ gridArea: "skills" }}>
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-full" style={{ "width": "200px", "height": "200px", "background": "rgba(255, 255, 255, 0.14)", "right": "-70px", "top": "-70px" }} />
            <span aria-hidden="true" className="absolute pointer-events-none rounded-full td-float " style={{ "width": "16px", "height": "16px", "background": "transparent", "border": "2.85714px solid rgb(255, 192, 46)", "opacity": "0.9", "animationDelay": "0ms", "right": "30px", "top": "30px" }} />
            <span aria-hidden="true" className="absolute pointer-events-none rounded-full td-float " style={{ "width": "7px", "height": "7px", "background": "rgb(255, 255, 255)", "opacity": "0.9", "animationDelay": "-600ms", "right": "64px", "top": "62px" }} />
            <h2 className="relative m-0 text-[clamp(26px,2.2vw,32px)] leading-none font-bold tracking-[-0.03em]">Từ vựng của bạn.</h2>
            <p className="m-0 text-[14.5px] font-semibold leading-normal text-[#f1e7fc]">{!loaded ? pendingText : total ? `${total} từ bạn đang học` : "Chưa có từ nào — chọn một bộ từ để bắt đầu"}</p>
            <div className="flex-1 relative min-h-[266px] -mx-2 mt-1" title={`Nhớ chắc: ôn lại sau ≥ ${SOLID_DAYS} ngày · Hơi nhớ: ôn lại sớm hơn · Chưa nhớ: đã quên hoặc chưa ôn lần nào`}>
                {tiles.map(({ key, label, icon: Icon, color, position }) => (
                    <div key={key} className="absolute w-[47%] h-32 rounded-[22px] bg-d-card text-d-ink shadow-[0_20px_34px_-16px_rgba(60,20,110,.5)] p-3.5 flex flex-col gap-2.5 transition-transform duration-[250ms] hover:!rotate-0 hover:-translate-y-2" style={position}>
                        <div className="flex items-center justify-between gap-1">
                            <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center">
                                <svg viewBox="0 0 100 100" width="40" height="40" className="absolute inset-0" aria-hidden="true">
                                    <path d={badgePath} fill={color} />
                                </svg>
                                <Icon size={18} className="relative text-white" aria-hidden="true" />
                            </span>
                            <span className="text-[30px] font-bold tracking-[-0.03em] leading-none">{loaded ? counts[key] : "—"}</span>
                        </div>
                        <span className="text-[16px] font-extrabold truncate">{label}</span>
                        <div className="h-2 rounded bg-d-surf2 overflow-hidden">
                            <div className="h-full rounded transition-[width] duration-[1200ms] [transition-timing-function:cubic-bezier(.2,.8,.2,1)]" style={{ width: `${loaded && total ? counts[key] / total * 100 : 0}%`, background: color }} />
                        </div>
                    </div>
                ))}
            </div>
            <div className="relative -mx-1 mb-5 bg-white/15 rounded-[22px] p-3 flex flex-col gap-2">
                <span className="text-[12px] font-bold tracking-[0.14em] text-[#f1e7fc]">CẦN ÔN HÔM NAY</span>
                <span className="text-[13.5px] font-semibold text-[#f1e7fc]">{!loaded ? pendingText : dueCount ? `${dueCount} từ đến hạn đang chờ bạn ôn lại` : "Hôm nay không có từ nào đến hạn 🎉"}</span>
                <Link to={dueCount ? "/vocabulary/flashcard" : "/vocabulary/dashboard?tab=botu"} className="self-start flex items-center gap-2 bg-[#1b1d22] text-white text-[14px] font-extrabold px-4 py-2.5 rounded-[14px] transition-transform duration-300 [transition-timing-function:cubic-bezier(.34,1.8,.5,1)] hover:-translate-y-0.5">
                    <Layers size={16} aria-hidden="true" />
                    {dueCount ? "Ôn ngay" : "Chọn bộ từ"}
                </Link>
            </div>
        </section>
    );
}
