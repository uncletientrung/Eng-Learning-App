import { useEffect, useRef, useState } from "react";
import { IconHeadphones } from "../shared/icons";

const BUTTON = "shrink-0 rounded-[9px] bg-[#e8b13a] px-3 py-[4px] font-bold text-[12px] whitespace-nowrap border-[2.5px] border-[#1a1a12] transition-transform hover:-translate-y-[1px]";

const formatTime = (secs) => {
    const total = Math.floor(Number.isFinite(secs) ? secs : 0);
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

// Trình phát khi đi thi: chạy liền các phần và chỉ phát một lần, không tua, không đổi tốc độ, không nghe lại.
// start là vị trí đã nghe tới (lấy từ bản nháp), onProgress báo vị trí mới để lưu lại.
const ExamAudioPlayer = ({ tracks, start, onProgress }) => {
    const [index, setIndex] = useState(start?.index ?? 0);
    const [status, setStatus] = useState("waiting"); // waiting | playing | paused | error
    const [currentTime, setCurrentTime] = useState(start?.time ?? 0);
    const [duration, setDuration] = useState(0);
    const audioRef = useRef(null);
    const position = useRef(start?.time ?? 0);
    const continuing = useRef(false); // vừa sang phần mới thì tự phát tiếp

    const track = tracks[index];
    const finished = index >= tracks.length;

    const play = () => {
        audioRef.current?.play().catch((error) => {
            // AbortError: file vừa được đổi hoặc tải lại, lượt phát sau sẽ thay thế.
            if (error.name === "AbortError") return;
            setStatus(error.name === "NotAllowedError" ? "paused" : "error");
        });
    };

    useEffect(() => {
        if (!continuing.current) return;
        continuing.current = false;
        play();
    }, [index]);

    const goNext = () => {
        continuing.current = true;
        position.current = 0;
        setCurrentTime(0);
        setDuration(0);
        setStatus("waiting");
        setIndex(index + 1);
        onProgress({ index: index + 1, time: 0 });
    };

    const retry = () => {
        setStatus("waiting");
        audioRef.current?.load();
        play();
    };

    // Đưa về đúng chỗ đang nghe, kể cả khi bị tua bằng phím media hay tiện ích của trình duyệt.
    const restorePosition = () => {
        const audio = audioRef.current;
        if (!audio || Math.abs(audio.currentTime - position.current) <= 1) return;
        const { seekable } = audio;
        const end = seekable.length ? seekable.end(seekable.length - 1) : 0;
        if (end >= position.current) audio.currentTime = position.current;
    };

    const handleTimeUpdate = () => {
        const audio = audioRef.current;
        if (!audio || audio.seeking) return;
        position.current = audio.currentTime;
        setCurrentTime(audio.currentTime);
        onProgress({ index, time: audio.currentTime });
    };

    const label = finished
        ? "Đã phát xong audio"
        : status === "error"
            ? `Không phát được audio Part ${track.part}`
            : `${status === "playing" ? "Đang phát" : "Chuẩn bị phát"} Part ${track.part}`;
    const heard = index > 0 || currentTime > 0;

    return (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 md:gap-x-3.5 px-3 md:px-4 pt-1.5 pb-2 border-t-2 border-[rgba(26,26,18,0.12)]">
            {track && (
                <audio
                    ref={audioRef}
                    src={track.src}
                    preload="auto"
                    onLoadedMetadata={() => { setDuration(audioRef.current?.duration || 0); restorePosition(); }}
                    onTimeUpdate={handleTimeUpdate}
                    onSeeking={restorePosition}
                    onRateChange={() => { if (audioRef.current.playbackRate !== 1) audioRef.current.playbackRate = 1; }}
                    onPlay={() => setStatus("playing")}
                    onPause={() => {
                        const audio = audioRef.current;
                        // Hết bài hoặc file hỏng cũng phát sự kiện pause, nhưng đã có onEnded và onError lo.
                        if (audio && !audio.ended && !audio.error) setStatus("paused");
                    }}
                    onEnded={goNext}
                    onError={() => setStatus("error")}
                />
            )}

            <span className="w-[30px] h-[30px] shrink-0 hidden sm:flex items-center justify-center rounded-[9px] bg-white border-[2.5px] border-[#1a1a12]">
                <IconHeadphones />
            </span>

            <span role="status" className={`shrink-0 font-bold text-[13px] ${status === "error" && !finished ? "text-red-700" : ""}`}>{label}</span>

            {!finished && (status === "waiting" || status === "paused") && (
                <button type="button" onClick={play} className={BUTTON}>
                    {heard ? "Nghe tiếp" : "Bắt đầu nghe"}
                </button>
            )}
            {!finished && status === "error" && (
                <>
                    <button type="button" onClick={retry} className={BUTTON}>Tải lại</button>
                    {index < tracks.length - 1 && (
                        <button type="button" onClick={goNext} className={BUTTON}>Sang Part {tracks[index + 1].part}</button>
                    )}
                </>
            )}

            {!finished && (
                <>
                    <div className="flex-1 min-w-[90px] h-[13px] rounded-full overflow-hidden border-[2.5px] border-[#1a1a12] bg-white" aria-hidden="true">
                        <div className="h-full bg-[#e8b13a]" style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }} />
                    </div>
                    <span className="shrink-0 font-bold text-[12px] tabular-nums">{formatTime(currentTime)} / {formatTime(duration)}</span>
                    <span className="shrink-0 text-[12px] font-semibold text-[rgba(26,26,18,0.65)]">Chỉ phát một lần</span>
                </>
            )}
        </div>
    );
};

export default ExamAudioPlayer;
