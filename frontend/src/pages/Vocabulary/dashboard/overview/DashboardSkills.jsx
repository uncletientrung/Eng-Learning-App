import { ArrowRight, BookOpenCheck, Headphones, Mic, PenLine } from "lucide-react";
import { Link } from "react-router-dom";

const badgePath = "M99.00 50.00L98.79 51.28L98.17 52.52L97.21 53.72L95.98 54.83L94.62 55.87L93.23 56.85L91.93 57.77L90.85 58.68L90.06 59.62L89.60 60.61L89.50 61.70L89.72 62.91L90.20 64.24L90.86 65.68L91.57 67.22L92.24 68.81L92.74 70.39L92.98 71.90L92.89 73.29L92.44 74.50L91.61 75.50L90.45 76.27L89.02 76.82L87.41 77.18L85.70 77.39L84.01 77.54L82.43 77.70L81.04 77.95L79.88 78.36L78.99 78.99L78.36 79.88L77.95 81.04L77.70 82.43L77.54 84.01L77.39 85.70L77.18 87.41L76.82 89.02L76.27 90.45L75.50 91.61L74.50 92.44L73.29 92.89L71.90 92.98L70.39 92.74L68.81 92.24L67.22 91.57L65.68 90.86L64.24 90.20L62.91 89.72L61.70 89.50L60.61 89.60L59.62 90.06L58.68 90.85L57.77 91.93L56.85 93.23L55.87 94.62L54.83 95.98L53.72 97.21L52.52 98.17L51.28 98.79L50.00 99.00L48.72 98.79L47.48 98.17L46.28 97.21L45.17 95.98L44.13 94.62L43.15 93.23L42.23 91.93L41.32 90.85L40.38 90.06L39.39 89.60L38.30 89.50L37.09 89.72L35.76 90.20L34.32 90.86L32.78 91.57L31.19 92.24L29.61 92.74L28.10 92.98L26.71 92.89L25.50 92.44L24.50 91.61L23.73 90.45L23.18 89.02L22.82 87.41L22.61 85.70L22.46 84.01L22.30 82.43L22.05 81.04L21.64 79.88L21.01 78.99L20.12 78.36L18.96 77.95L17.57 77.70L15.99 77.54L14.30 77.39L12.59 77.18L10.98 76.82L9.55 76.27L8.39 75.50L7.56 74.50L7.11 73.29L7.02 71.90L7.26 70.39L7.76 68.81L8.43 67.22L9.14 65.68L9.80 64.24L10.28 62.91L10.50 61.70L10.40 60.61L9.94 59.62L9.15 58.68L8.07 57.77L6.77 56.85L5.38 55.87L4.02 54.83L2.79 53.72L1.83 52.52L1.21 51.28L1.00 50.00L1.21 48.72L1.83 47.48L2.79 46.28L4.02 45.17L5.38 44.13L6.77 43.15L8.07 42.23L9.15 41.32L9.94 40.38L10.40 39.39L10.50 38.30L10.28 37.09L9.80 35.76L9.14 34.32L8.43 32.78L7.76 31.19L7.26 29.61L7.02 28.10L7.11 26.71L7.56 25.50L8.39 24.50L9.55 23.73L10.98 23.18L12.59 22.82L14.30 22.61L15.99 22.46L17.57 22.30L18.96 22.05L20.12 21.64L21.01 21.01L21.64 20.12L22.05 18.96L22.30 17.57L22.46 15.99L22.61 14.30L22.82 12.59L23.18 10.98L23.73 9.55L24.50 8.39L25.50 7.56L26.71 7.11L28.10 7.02L29.61 7.26L31.19 7.76L32.78 8.43L34.32 9.14L35.76 9.80L37.09 10.28L38.30 10.50L39.39 10.40L40.38 9.94L41.32 9.15L42.23 8.07L43.15 6.77L44.13 5.38L45.17 4.02L46.28 2.79L47.48 1.83L48.72 1.21L50.00 1.00L51.28 1.21L52.52 1.83L53.72 2.79L54.83 4.02L55.87 5.38L56.85 6.77L57.77 8.07L58.68 9.15L59.62 9.94L60.61 10.40L61.70 10.50L62.91 10.28L64.24 9.80L65.68 9.14L67.22 8.43L68.81 7.76L70.39 7.26L71.90 7.02L73.29 7.11L74.50 7.56L75.50 8.39L76.27 9.55L76.82 10.98L77.18 12.59L77.39 14.30L77.54 15.99L77.70 17.57L77.95 18.96L78.36 20.12L78.99 21.01L79.88 21.64L81.04 22.05L82.43 22.30L84.01 22.46L85.70 22.61L87.41 22.82L89.02 23.18L90.45 23.73L91.61 24.50L92.44 25.50L92.89 26.71L92.98 28.10L92.74 29.61L92.24 31.19L91.57 32.78L90.86 34.32L90.20 35.76L89.72 37.09L89.50 38.30L89.60 39.39L90.06 40.38L90.85 41.32L91.93 42.23L93.23 43.15L94.62 44.13L95.98 45.17L97.21 46.28L98.17 47.48L98.79 48.72L99.00 50.00Z";
const historyUrl = "/vocabulary/dashboard?tab=history";

const skills = [
    { key: "listening", label: "NGHE · LISTENING", title: "Lịch sử bài nghe", icon: Headphones, color: "#f08c00" },
    { key: "speaking", label: "NÓI · SPEAKING", title: "Lịch sử bài nói", icon: Mic, color: "#4f7cf7" },
    { key: "reading", label: "ĐỌC · READING", title: "Lịch sử bài đọc", icon: BookOpenCheck, color: "#20a86f" },
    { key: "writing", label: "VIẾT · WRITING", title: "Lịch sử bài viết", icon: PenLine, color: "#e5566b" },
];

export default function DashboardSkills() {
    return (
        <section className="td-pop relative isolate rounded-[30px] overflow-hidden bg-[#20b486] text-white px-5 py-[22px] flex flex-col gap-2" style={{ gridArea: "history" }}>
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-full" style={{ width: "220px", height: "220px", background: "rgba(255, 255, 255, 0.14)", right: "-60px", bottom: "-80px" }} />
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-full" style={{ width: "120px", height: "120px", background: "rgba(255, 255, 255, 0.1)", left: "-40px", top: "-50px" }} />
            <div className="relative flex justify-between items-start gap-2.5">
                <div className="min-w-0 flex flex-col gap-1.5">
                    <h2 className="m-0 text-[28px] leading-none font-bold tracking-[-0.03em]">Lịch sử làm bài.</h2>
                    <span className="text-[12.5px] font-bold text-white/85">Xem lại bài theo kỹ năng</span>
                </div>
                <Link to={historyUrl} className="text-[13.5px] font-extrabold whitespace-nowrap pt-1.5 hover:underline underline-offset-[3px]">Xem tất cả</Link>
            </div>
            {skills.map(({ key, label, title, icon: Icon, color }) => (
                <Link key={key} to={`${historyUrl}&skill=${key}`} className="relative z-[1] flex-[1_0_auto] flex items-center gap-2.5 py-2 pl-2 pr-3.5 rounded-[22px] bg-d-card text-d-ink shadow-[0_20px_30px_-18px_rgba(10,70,50,.5)] transition-transform duration-200 hover:translate-x-1">
                    <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center">
                        <svg viewBox="0 0 100 100" width="44" height="44" className="absolute inset-0" aria-hidden="true">
                            <path d={badgePath} fill={color} />
                        </svg>
                        <Icon size={18} className="relative text-white" aria-hidden="true" />
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col gap-[3px] text-left">
                        <span className="text-[11px] font-bold tracking-[0.1em]" style={{ color }}>{label}</span>
                        <span className="text-[13.5px] font-extrabold leading-[1.25]">{title}</span>
                    </span>
                    <ArrowRight size={18} className="shrink-0 text-d-mute" aria-hidden="true" />
                </Link>
            ))}
        </section>
    );
}
