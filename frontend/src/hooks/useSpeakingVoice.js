import { useCallback, useEffect, useRef, useState } from 'react'
import { speak } from '../utils/speech'

const stopSpeech = () => {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

// Giọng đọc câu hỏi. handleTextToSpeech không đổi khi bật/tắt tiếng hoặc đổi giọng,
// nếu không phần tự đọc câu hỏi sẽ chạy lại từ đầu.
export default function useSpeakingVoice() {
  const [isMuted, setMutedState] = useState(false)
  const [selectedVoice, setVoiceState] = useState('British')
  const settingsRef = useRef({ isMuted: false, selectedVoice: 'British' })

  const setIsMuted = useCallback((muted) => {
    settingsRef.current.isMuted = muted
    setMutedState(muted)
    if (muted) stopSpeech()
  }, [])

  const setSelectedVoice = useCallback((voice) => {
    settingsRef.current.selectedVoice = voice
    setVoiceState(voice)
  }, [])

  const handleTextToSpeech = useCallback((text) => {
    speak(text, settingsRef.current.selectedVoice, settingsRef.current.isMuted)
  }, [])

  useEffect(() => stopSpeech, [])

  return { isMuted, setIsMuted, selectedVoice, setSelectedVoice, handleTextToSpeech }
}
