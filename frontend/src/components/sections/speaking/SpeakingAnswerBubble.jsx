import Toast from "../../ui/Toast";
import { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Play } from 'lucide-react'
import { getSpeakingAnswerAudio } from '../../../services/speakingAPI'

const waveform = [
  4, 4, 4, 4, 4, 4, 8, 24, 35, 18, 30, 39, 34, 39, 35, 38,
  32, 18, 12, 8, 4, 4, 4, 4, 5, 16, 10, 13, 10, 8, 4, 4, 4, 4, 4, 4,
]

function formatTime(seconds) {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function SpeakingAnswerBubble({
  attemptId,
  questionId,
  transcript,
}) {
  const [audioSource, setAudioSource] = useState('')
  const [audioError, setAudioError] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const audioRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    let objectUrl = ''

    if (!attemptId || !questionId) return undefined

    getSpeakingAnswerAudio(attemptId, questionId)
      .then((audio) => {
        objectUrl = URL.createObjectURL(audio)
        if (cancelled) {
          URL.revokeObjectURL(objectUrl)
          return
        }
        setAudioSource(objectUrl)
      })
      .catch((error) => {
        if (!cancelled) {
          setAudioError(error.message || 'Không thể tải bản ghi âm.')
        }
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [attemptId, questionId])

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (!audio.paused) {
      audio.pause()
      return
    }

    try {
      await audio.play()
    } catch {
      setAudioError('Không thể phát bản ghi âm. Hãy thử tải lại trang.')
    }
  }

  const seek = (event) => {
    const audio = audioRef.current
    if (!audio || !duration) return
    audio.currentTime = Number(event.target.value)
    setCurrentTime(audio.currentTime)
  }

  const progress = duration > 0 ? currentTime / duration : 0

  return (
    <div className="w-[90%] max-w-[32rem] text-right">
      <div className="inline-block w-full rounded-2xl rounded-tr-none border-2 border-[#111] bg-[#e8f0c9] p-4 text-left text-[#111] shadow-[4px_4px_0_rgba(0,0,0,0.15)]">
        <p className="mb-1 text-[9px] font-extrabold uppercase tracking-wide text-[#52633b]">
          Transcript
        </p>
        <p className="whitespace-pre-wrap break-words text-sm font-medium leading-relaxed md:text-base">
          {transcript}
        </p>

        <div className="mt-3">
          <div className="mb-2 flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-[#52633b]">
            <Mic size={11} />
            Bản ghi âm của bạn
          </div>
          {!attemptId || !questionId ? (
            <p role="alert" className="mt-2 text-xs font-bold text-red-700">
              Không tìm thấy thông tin bản ghi âm.
            </p>
          ) : audioSource ? (
            <div className="flex items-center gap-3">
              <audio
                ref={audioRef}
                preload="metadata"
                src={audioSource}
                onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setAudioError('Không thể phát bản ghi âm.')}
              />
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={isPlaying ? 'Tạm dừng bản ghi' : 'Phát bản ghi'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#52633b] text-white shadow-sm transition hover:bg-[#40502e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52633b]"
              >
                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
              </button>
              <div className="relative flex h-10 min-w-0 flex-1 items-center">
                <div aria-hidden="true" className="flex w-full items-center justify-between gap-[2px] overflow-hidden">
                  {waveform.map((height, index) => (
                    <span
                      key={index}
                      className={`min-w-[3px] max-w-[5px] flex-1 rounded-full ${index / waveform.length <= progress ? 'bg-[#52633b]' : 'bg-[#52633b]/40'}`}
                      style={{ height }}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  step="0.01"
                  value={Math.min(currentTime, duration || 0)}
                  onChange={seek}
                  disabled={!duration}
                  aria-label="Vị trí phát bản ghi"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-30"
                />
              </div>
              <span className="shrink-0 font-mono text-xs font-bold tabular-nums">
                {formatTime(isPlaying || currentTime > 0 ? currentTime : duration)}
              </span>
            </div>
          ) : audioError ? (
            <p role="alert" className="mt-2 text-xs font-bold text-red-700"><Toast message={audioError} type="error" />
              {audioError}
            </p>
          ) : (
            <p className="mt-2 text-xs text-[#52633b]">Đang tải bản ghi...</p>
          )}
          {audioSource && audioError && (
            <p role="alert" className="mt-2 text-xs font-bold text-red-700"><Toast message={audioError} type="error" />{audioError}</p>
          )}
        </div>
      </div>
    </div>
  )
}
