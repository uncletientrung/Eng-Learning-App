import { SunMascot } from "./DashboardMascots";
import BandWheel from "./BandWheel";

export default function DashboardHero({ band, onBandChange, hasGoal }) {
    return (
        <section className="td-pop relative isolate rounded-[30px] overflow-hidden bg-[#ffc02e] text-[#1b1d22] min-h-[340px] flex flex-row-reverse flex-wrap-reverse items-center gap-7 py-7 pl-1 pr-5" style={{ "gridArea": "hero" }}>
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-full" style={{ "width": "300px", "height": "300px", "background": "rgba(255, 255, 255, 0.28)", "right": "-90px", "top": "-110px" }} />
            <span aria-hidden="true" className="pointer-events-none absolute -z-10 rounded-full" style={{ "width": "160px", "height": "160px", "background": "rgba(255, 255, 255, 0.18)", "left": "38%", "bottom": "-70px" }} />
            <span aria-hidden="true" className="absolute pointer-events-none rounded-full td-float " style={{ "width": "18px", "height": "18px", "background": "transparent", "border": "3.14286px solid rgb(255, 255, 255)", "opacity": "0.9", "animationDelay": "0ms", "right": "34px", "top": "30px" }} />
            <span aria-hidden="true" className="absolute pointer-events-none rounded-full td-float " style={{ "width": "7px", "height": "7px", "background": "rgb(255, 255, 255)", "opacity": "0.9", "animationDelay": "-400ms", "right": "70px", "top": "64px" }} />
            <span aria-hidden="true" className="absolute pointer-events-none rounded-full td-float " style={{ "width": "9px", "height": "9px", "background": "rgb(255, 255, 255)", "opacity": "0.9", "animationDelay": "-800ms", "left": "44%", "top": "26px" }} />
            <div className="relative flex-1 min-w-[250px] h-[320px] pl-9">
                <span className="absolute left-9 top-0 text-[12px] font-extrabold tracking-[0.12em] text-[#6b4a00] flex items-center gap-1.5">
                    {"CHỌN BAND"}
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevrons-up-down td-nudge w-[15px] h-[15px]" aria-hidden="true">
                        <path d="m7 15 5 5 5-5" />
                        <path d="m7 9 5-5 5 5" />
                    </svg>
                </span>
                <span aria-hidden="true" className="pointer-events-none inline-block td-bob absolute -right-1 -top-6 z-[3] drop-shadow-[0_12px_14px_rgba(107,74,0,.28)]" style={{ "width": "84px", "height": "89.04px", "animationDelay": "-600ms", "animationDuration": "2600ms" }}>
                    <SunMascot />
                </span>
                <BandWheel band={band} onChange={onBandChange} />
            </div>
            <div className="relative flex-1 min-w-[240px] max-w-[380px] flex flex-col gap-3 pl-6">
                <span className="self-start flex items-center gap-2 bg-white text-[#1b1d22] text-[14.5px] font-bold py-[7px] pl-2 pr-3.5 rounded-[20px] shadow-[0_8px_18px_-10px_rgba(107,74,0,.6)] max-w-full">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-[#1b1d22] text-[#ffc02e] flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-sun w-3.5 h-3.5" aria-hidden="true">
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 2v2" />
                            <path d="M12 20v2" />
                            <path d="m4.93 4.93 1.41 1.41" />
                            <path d="m17.66 17.66 1.41 1.41" />
                            <path d="M2 12h2" />
                            <path d="M20 12h2" />
                            <path d="m6.34 17.66-1.41 1.41" />
                            <path d="m19.07 4.93-1.41 1.41" />
                        </svg>
                    </span>
                    <span className="min-w-0">Chào bạn! 👋</span>
                </span>
                <h2 className="m-0 text-[clamp(40px,4.4vw,56px)] leading-[0.98] font-bold tracking-[-0.035em]">{"Manifest band điểm."}</h2>
                <div className="flex items-baseline gap-1.5">
                    <span className="text-[clamp(72px,7vw,96px)] font-bold tracking-[-0.05em] leading-[0.9]">
                        {band.toFixed(1)}
                    </span>
                    <span className="text-[26px] font-bold text-[#6b4a00]">{"/9"}</span>
                </div>
                <p className="m-0 text-[18px] leading-normal font-semibold text-[#3d2c00] [text-wrap:pretty]">{hasGoal ? "Mục tiêu của bạn — kéo hoặc cuộn để đổi band" : "Chưa đặt mục tiêu — kéo hoặc cuộn để chọn band"}</p>
            </div>
        </section>
    );
}
