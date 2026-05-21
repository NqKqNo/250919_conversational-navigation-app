"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react"
import { useSpeechRecognition } from "@/hooks/use-speech-recognition"
import { useTextToSpeech } from "@/hooks/use-text-to-speech"

interface VoiceControlsProps {
  onTranscript: (transcript: string) => void
  lastAssistantMessage?: string
}

export function VoiceControls({ onTranscript, lastAssistantMessage }: VoiceControlsProps) {
  const {
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: speechRecognitionSupported,
  } = useSpeechRecognition()

  const { speak, stop, isSpeaking, isSupported: textToSpeechSupported } = useTextToSpeech()

  useEffect(() => {
    if (transcript && !isListening) {
      onTranscript(transcript)
      resetTranscript()
    }
  }, [transcript, isListening, onTranscript, resetTranscript])

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  const handleTextToSpeech = () => {
    if (isSpeaking) {
      stop()
    } else if (lastAssistantMessage) {
      speak(lastAssistantMessage)
    }
  }

  if (!speechRecognitionSupported && !textToSpeechSupported) {
    return (
      <Card className="p-4 mb-4 border-muted bg-muted/20">
        <p className="text-sm text-muted-foreground text-center">このブラウザでは音声機能がサポートされていません</p>
      </Card>
    )
  }

  return (
    <Card className="p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {speechRecognitionSupported && (
            <Button
              variant={isListening ? "destructive" : "outline"}
              size="sm"
              onClick={handleVoiceInput}
              className="flex items-center gap-2"
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isListening ? "停止" : "音声入力"}
            </Button>
          )}

          {textToSpeechSupported && (
            <Button
              variant={isSpeaking ? "destructive" : "outline"}
              size="sm"
              onClick={handleTextToSpeech}
              disabled={!lastAssistantMessage}
              className="flex items-center gap-2"
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {isSpeaking ? "停止" : "読み上げ"}
            </Button>
          )}
        </div>

        <div className="text-right">
          {isListening && <p className="text-sm text-primary font-medium">聞いています...</p>}
          {isSpeaking && <p className="text-sm text-secondary font-medium">読み上げ中...</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </div>
    </Card>
  )
}
