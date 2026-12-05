import { useCallback, useEffect, useRef, useState } from 'react'

const MIN_RECORDING_SECONDS = 2
const MIN_AUDIO_RMS = 0.004

async function convertToWav(blob) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) {
    throw new Error('Trình duyệt không hỗ trợ xử lý file ghi âm.')
  }

  const context = new AudioContextClass()
  try {
    const audioBuffer = await context.decodeAudioData(await blob.arrayBuffer())
    const sampleRate = 16000
    const channelCount = 1
    const frameCount = Math.ceil(audioBuffer.duration * sampleRate)
    const bytesPerSample = 2
    const dataLength = frameCount * channelCount * bytesPerSample
    const wav = new ArrayBuffer(44 + dataLength)
    const view = new DataView(wav)

    const writeString = (offset, value) => {
      for (let index = 0; index < value.length; index += 1) {
        view.setUint8(offset + index, value.charCodeAt(index))
      }
    }

    writeString(0, 'RIFF')
    view.setUint32(4, 36 + dataLength, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, channelCount, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(
      28,
      sampleRate * channelCount * bytesPerSample,
      true
    )
    view.setUint16(32, channelCount * bytesPerSample, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, dataLength, true)

    let offset = 44
    let sumSquares = 0
    const sourceChannels = Array.from(
      { length: audioBuffer.numberOfChannels },
      (_, channel) => audioBuffer.getChannelData(channel)
    )
    const sampleRateRatio = audioBuffer.sampleRate / sampleRate
    for (let sampleIndex = 0; sampleIndex < frameCount; sampleIndex += 1) {
      const sourcePosition = sampleIndex * sampleRateRatio
      const sourceIndex = Math.min(
        Math.floor(sourcePosition),
        audioBuffer.length - 1
      )
      const nextSourceIndex = Math.min(sourceIndex + 1, audioBuffer.length - 1)
      const interpolation = sourcePosition - sourceIndex
      const sample = sourceChannels.reduce((sum, channel) => {
        const interpolated =
          channel[sourceIndex] +
          (channel[nextSourceIndex] - channel[sourceIndex]) * interpolation
        return sum + interpolated
      }, 0) / sourceChannels.length
      const clipped = Math.max(-1, Math.min(1, sample))
      sumSquares += clipped * clipped
      view.setInt16(
        offset,
        clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff,
        true
      )
      offset += bytesPerSample
    }

    return {
      blob: new Blob([wav], { type: 'audio/wav' }),
      durationSeconds: audioBuffer.duration,
      rms: Math.sqrt(sumSquares / frameCount),
    }
  } finally {
    await context.close()
  }
}

export default function useSpeakingRecorder(onTranscript) {
  const [isRecording, setIsRecording] = useState(false)
  const [isStartingRecording, setIsStartingRecording] = useState(false)
  const [isRestartingRecording, setIsRestartingRecording] = useState(false)
  const [recordingError, setRecordingError] = useState('')
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [recordingLimitReached, setRecordingLimitReached] = useState(false)
  const onTranscriptRef = useRef(onTranscript)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const recognitionRef = useRef(null)
  const audioRef = useRef(null)
  const audioQualityErrorRef = useRef('')
  const recognizedTranscriptRef = useRef('')
  const recognitionFailedRef = useRef(false)
  const recognitionEndedRef = useRef(null)
  const recognitionSessionRef = useRef(0)
  const discardRequestedRef = useRef(false)
  const restartInProgressRef = useRef(false)
  const mountedRef = useRef(true)
  const stopPromiseRef = useRef(null)
  const recordingStartedAtRef = useRef(null)
  const durationIntervalRef = useRef(null)
  const durationTimeoutRef = useRef(null)

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  const startRecording = useCallback(async (maxDurationSeconds = 120) => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('Trình duyệt không hỗ trợ ghi âm.')
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setRecordingError(
        'Trình duyệt không hỗ trợ nhận diện transcript. Hãy dùng Chrome hoặc Edge để luyện Speaking.'
      )
      return
    }

    setRecordingError('')
    audioRef.current = null
    audioQualityErrorRef.current = ''
    recognizedTranscriptRef.current = ''
    recognitionFailedRef.current = false
    recognitionEndedRef.current = null
    discardRequestedRef.current = false
    const recognitionSession = ++recognitionSessionRef.current
    setRecordingSeconds(0)
    setRecordingLimitReached(false)

    setIsStartingRecording(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      const chunks = []
      recorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }

      recorder.onstop = async () => {
        recognitionRef.current?.stop?.()
        recognitionRef.current = null
        if (durationIntervalRef.current) {
          window.clearInterval(durationIntervalRef.current)
          durationIntervalRef.current = null
        }
        if (durationTimeoutRef.current) {
          window.clearTimeout(durationTimeoutRef.current)
          durationTimeoutRef.current = null
        }
        stream.getTracks().forEach((track) => track.stop())
        try {
          if (discardRequestedRef.current) {
            stopPromiseRef.current?.resolve(null)
            return
          }
          const sourceBlob = new Blob(chunks, {
            type: recorder.mimeType || 'audio/webm',
          })
          const recording = await convertToWav(sourceBlob)
          if (recognitionEndedRef.current) {
            let timeoutId
            const recognitionEnded = await Promise.race([
              recognitionEndedRef.current.then(() => true),
              new Promise((resolve) => {
                timeoutId = window.setTimeout(() => resolve(false), 1500)
              }),
            ])
            window.clearTimeout(timeoutId)
            if (
              !discardRequestedRef.current &&
              !recognitionEnded &&
              !recognizedTranscriptRef.current
            ) {
              recognitionFailedRef.current = true
              setRecordingError(
                'Không thể hoàn tất nhận diện transcript. Hãy thử ghi âm lại bằng Chrome hoặc Edge.'
              )
            }
          }
          if (discardRequestedRef.current) {
            stopPromiseRef.current?.resolve(null)
            return
          }
          audioRef.current = recording.blob
          setRecordingSeconds(Math.ceil(recording.durationSeconds))
          if (!recognizedTranscriptRef.current && !recognitionFailedRef.current) {
            audioQualityErrorRef.current =
              `Trong suốt ${Math.ceil(recording.durationSeconds)} giây ghi âm, hệ thống không ghi nhận câu trả lời. Vui lòng ghi âm lại.`
            setRecordingError(audioQualityErrorRef.current)
          } else if (recording.durationSeconds < MIN_RECORDING_SECONDS) {
            audioQualityErrorRef.current =
              'Bản ghi quá ngắn. Hãy ghi âm ít nhất 2 giây.'
          } else if (recording.rms < MIN_AUDIO_RMS) {
            audioQualityErrorRef.current =
              'Bản ghi quá nhỏ hoặc gần như im lặng. Hãy kiểm tra microphone và ghi lại.'
          }
          stopPromiseRef.current?.resolve(recording.blob)
        } catch (error) {
          if (discardRequestedRef.current) {
            stopPromiseRef.current?.resolve(null)
          } else {
            setRecordingError(error.message || 'Không thể xử lý file ghi âm.')
            stopPromiseRef.current?.reject(error)
          }
        } finally {
          streamRef.current = null
          recorderRef.current = null
          setIsRecording(false)
          stopPromiseRef.current = null
          if (durationIntervalRef.current) {
            window.clearInterval(durationIntervalRef.current)
            durationIntervalRef.current = null
          }
          if (durationTimeoutRef.current) {
            window.clearTimeout(durationTimeoutRef.current)
            durationTimeoutRef.current = null
          }
        }
      }

      recorder.start()
      setIsRecording(true)
      recordingStartedAtRef.current = Date.now()
      durationIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds(
          Math.floor((Date.now() - recordingStartedAtRef.current) / 1000)
        )
      }, 250)
      durationTimeoutRef.current = window.setTimeout(() => {
        setRecordingLimitReached(true)
        if (recorder.state === 'recording') {
          const stopped = new Promise((resolve, reject) => {
            stopPromiseRef.current = { resolve, reject }
          })
          stopPromiseRef.current.promise = stopped
          stopped.catch(() => {})
          recorder.stop()
        }
      }, Math.max(1, maxDurationSeconds) * 1000)

      const recognition = new SpeechRecognition()
      recognitionEndedRef.current = new Promise((resolve) => {
        recognition.onend = resolve
      })
      recognition.lang = 'en-US'
      recognition.interimResults = true
      recognition.continuous = true
      recognition.onresult = (event) => {
        if (recognitionSession !== recognitionSessionRef.current) return
        let transcript = ''
        for (let index = 0; index < event.results.length; index += 1) {
          transcript += event.results[index][0].transcript
        }
        recognizedTranscriptRef.current = transcript.trim()
        onTranscriptRef.current?.(recognizedTranscriptRef.current)
      }
      recognition.onerror = (event) => {
        if (recognitionSession !== recognitionSessionRef.current) return
        if (event.error === 'no-speech') return
        recognitionFailedRef.current = true
        setRecordingError(
          'Không nhận diện được transcript tự động. Hãy thử ghi âm lại bằng Chrome hoặc Edge.'
        )
      }
      recognitionRef.current = recognition
      try {
        recognition.start()
      } catch {
        recognitionFailedRef.current = true
        recognitionEndedRef.current = null
        setRecordingError(
          'Không thể bật nhận diện transcript. Hãy thử ghi âm lại bằng Chrome hoặc Edge.'
        )
      }
    } catch (error) {
      setRecordingError(
        error.name === 'NotAllowedError'
          ? 'Bạn cần cấp quyền microphone để ghi âm.'
          : error.message || 'Không thể bắt đầu ghi âm.'
      )
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (durationIntervalRef.current) {
        window.clearInterval(durationIntervalRef.current)
        durationIntervalRef.current = null
      }
      if (durationTimeoutRef.current) {
        window.clearTimeout(durationTimeoutRef.current)
        durationTimeoutRef.current = null
      }
    } finally {
      setIsStartingRecording(false)
    }
  }, [])

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') {
      recognitionRef.current?.stop?.()
      recognitionRef.current = null
      return stopPromiseRef.current?.promise ?? Promise.resolve(audioRef.current)
    }

    recognitionRef.current?.stop?.()
    recognitionRef.current = null
    if (durationIntervalRef.current) {
      window.clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }
    if (durationTimeoutRef.current) {
      window.clearTimeout(durationTimeoutRef.current)
      durationTimeoutRef.current = null
    }

    const stopped = new Promise((resolve, reject) => {
      stopPromiseRef.current = { resolve, reject }
    })
    stopPromiseRef.current.promise = stopped
    recorder.stop()
    return stopped
  }, [])

  const getRecordedAudio = useCallback(() => audioRef.current, [])
  const getRecordingQualityError = useCallback(
    () => audioQualityErrorRef.current,
    []
  )
  const getRecognizedTranscript = useCallback(
    () => recognizedTranscriptRef.current,
    []
  )
  const clearRecording = useCallback(() => {
    audioRef.current = null
    audioQualityErrorRef.current = ''
    recognizedTranscriptRef.current = ''
    recognitionSessionRef.current += 1
    setRecordingSeconds(0)
    setRecordingLimitReached(false)
  }, [])

  const restartRecording = useCallback(async (maxDurationSeconds) => {
    if (restartInProgressRef.current) return
    restartInProgressRef.current = true
    setIsRestartingRecording(true)
    discardRequestedRef.current = true
    recognitionSessionRef.current += 1
    onTranscriptRef.current?.('')

    try {
      await stopRecording()
      if (!mountedRef.current) return
      clearRecording()
      await startRecording(maxDurationSeconds)
    } catch (error) {
      setRecordingError(error.message || 'Không thể bắt đầu ghi âm lại.')
    } finally {
      restartInProgressRef.current = false
      if (mountedRef.current) setIsRestartingRecording(false)
    }
  }, [clearRecording, startRecording, stopRecording])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      discardRequestedRef.current = true
      recognitionSessionRef.current += 1
      recognitionRef.current?.stop?.()
      if (recorderRef.current?.state !== 'inactive') {
        recorderRef.current?.stop()
      }
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (durationIntervalRef.current) {
        window.clearInterval(durationIntervalRef.current)
      }
      if (durationTimeoutRef.current) {
        window.clearTimeout(durationTimeoutRef.current)
      }
    }
  }, [])

  return {
    isRecording,
    isStartingRecording,
    isRestartingRecording,
    recordingError,
    recordingSeconds,
    recordingLimitReached,
    startRecording,
    stopRecording,
    restartRecording,
    getRecordedAudio,
    getRecordingQualityError,
    getRecognizedTranscript,
    clearRecording,
    clearRecordingError: () => setRecordingError(''),
  }
}
