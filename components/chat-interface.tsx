"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, MapPin, Clock, Route } from "lucide-react"
import { LocationStatus } from "@/components/location-status"
import { VoiceControls } from "@/components/voice-controls"
import { MapDisplay } from "@/components/map-display"
import { useLocation } from "@/hooks/use-location"
import { getContextualResponse, generateLandmarkBasedInstructions, generateRealNavigationSteps } from "@/lib/navigation"
import type { ConversationMode } from "@/components/navigation-header"

interface Message {
  id: string
  type: "user" | "assistant"
  content: string
  timestamp: Date
}

interface ChatInterfaceProps {
  conversationMode?: ConversationMode
}

export function ChatInterface({ conversationMode = "friend" }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "assistant",
      content: "こんにちは！どちらまで案内しましょうか？目的地を教えてくださいね。",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [currentDestination, setCurrentDestination] = useState<string | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)
  const { location } = useLocation()

  const lastAssistantMessage = messages.filter((m) => m.type === "assistant").pop()?.content

  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || inputValue
    if (!textToSend.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: textToSend,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    if (!messageText) setInputValue("")

    if (textToSend.includes("まで") || textToSend.includes("に行") || textToSend.includes("案内")) {
      setIsNavigating(true)
      const loadingMessage: Message = {
        id: (Date.now() + 0.5).toString(),
        type: "assistant",
        content: "ルートを計算中です...",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, loadingMessage])
    }

    setTimeout(async () => {
      let responseContent: string

      // Check if user is asking for directions to a new place
      if (textToSend.includes("まで") || textToSend.includes("に行") || textToSend.includes("案内")) {
        setCurrentDestination(textToSend)

        try {
          if (location && typeof window !== "undefined" && window.google) {
            console.log("[v0] Using Google Maps API for navigation")
            const steps = await generateRealNavigationSteps(location, textToSend, conversationMode)
            responseContent = `${textToSend}への道のりを案内しますね！\n\n${steps[0].instruction}`
          } else {
            console.log("[v0] Using mock navigation data")
            const steps = generateLandmarkBasedInstructions(textToSend, conversationMode)
            responseContent = `${textToSend}への道のりを案内しますね！\n\n${steps[0].instruction}`
          }
        } catch (error) {
          console.error("[v0] Navigation error:", error)
          responseContent = "申し訳ありません。ルートの計算に失敗しました。もう一度お試しください。"
        }

        setIsNavigating(false)
        setMessages((prev) => prev.slice(0, -1))
      } else {
        responseContent = getContextualResponse(textToSend, location, conversationMode)
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: responseContent,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])
    }, 1000)
  }

  const handleVoiceTranscript = (transcript: string) => {
    if (transcript.trim()) {
      handleSendMessage(transcript)
    }
  }

  const handleCurrentLocationCheck = () => {
    if (location) {
      const message: Message = {
        id: Date.now().toString(),
        type: "assistant",
        content: getContextualResponse("現在地確認", location, conversationMode),
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, message])
    } else {
      const message: Message = {
        id: Date.now().toString(),
        type: "assistant",
        content: "現在地を取得できませんでした。位置情報の許可を確認してください。",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, message])
    }
  }

  const handleRouteCheck = async () => {
    if (currentDestination) {
      try {
        if (location && typeof window !== "undefined" && window.google) {
          const steps = await generateRealNavigationSteps(location, currentDestination, conversationMode)
          const routeOverview = steps
            .slice(0, 3)
            .map((step, index) => `${index + 1}. ${step.instruction}`)
            .join("\n")

          const message: Message = {
            id: Date.now().toString(),
            type: "assistant",
            content: `${currentDestination}までのルート概要：\n\n${routeOverview}\n\n...他${steps.length - 3}ステップ`,
            timestamp: new Date(),
          }
          setMessages((prev) => [...prev, message])
        } else {
          const steps = generateLandmarkBasedInstructions(currentDestination, conversationMode)
          const routeOverview = steps.map((step, index) => `${index + 1}. ${step.instruction}`).join("\n")

          const message: Message = {
            id: Date.now().toString(),
            type: "assistant",
            content: `${currentDestination}までのルート概要：\n\n${routeOverview}`,
            timestamp: new Date(),
          }
          setMessages((prev) => [...prev, message])
        }
      } catch (error) {
        console.error("[v0] Route check error:", error)
        const message: Message = {
          id: Date.now().toString(),
          type: "assistant",
          content: "ルートの確認に失敗しました。もう一度お試しください。",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, message])
      }
    } else {
      const message: Message = {
        id: Date.now().toString(),
        type: "assistant",
        content: "まず目的地を教えてくださいね！",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, message])
    }
  }

  const handleArrivalTime = () => {
    const message: Message = {
      id: Date.now().toString(),
      type: "assistant",
      content: getContextualResponse("あとどれくらいで着く", location, conversationMode),
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, message])
  }

  return (
    <div className="max-w-2xl mx-auto">
      <LocationStatus />
      <MapDisplay destination={currentDestination} />

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card
          className="p-4 text-center hover:bg-muted/50 cursor-pointer transition-colors"
          onClick={handleCurrentLocationCheck}
        >
          <MapPin className="h-8 w-8 text-primary mx-auto mb-2" />
          <p className="text-sm font-medium">現在地確認</p>
        </Card>
        <Card className="p-4 text-center hover:bg-muted/50 cursor-pointer transition-colors" onClick={handleRouteCheck}>
          <Route className="h-8 w-8 text-secondary mx-auto mb-2" />
          <p className="text-sm font-medium">ルート確認</p>
        </Card>
        <Card
          className="p-4 text-center hover:bg-muted/50 cursor-pointer transition-colors"
          onClick={handleArrivalTime}
        >
          <Clock className="h-8 w-8 text-accent mx-auto mb-2" />
          <p className="text-sm font-medium">到着時間</p>
        </Card>
      </div>

      {/* Chat Messages */}
      <Card className="mb-4">
        <ScrollArea className="h-96 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.type === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{message.content}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {message.timestamp.toLocaleTimeString("ja-JP", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* Input Area */}
      <VoiceControls onTranscript={handleVoiceTranscript} lastAssistantMessage={lastAssistantMessage} />
      <Card className="p-4">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="目的地や質問を入力してください..."
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1"
          />
          <Button onClick={() => handleSendMessage()} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <Button variant="outline" size="sm" onClick={() => setInputValue("この道で合ってる？")}>
            この道で合ってる？
          </Button>
          <Button variant="outline" size="sm" onClick={() => setInputValue("あとどれくらいで着く？")}>
            あとどれくらいで着く？
          </Button>
          <Button variant="outline" size="sm" onClick={() => setInputValue("近くのコンビニは？")}>
            近くのコンビニは？
          </Button>
        </div>
      </Card>
    </div>
  )
}
