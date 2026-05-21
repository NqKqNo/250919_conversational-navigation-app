"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Image from "next/image"

export type ConversationMode = "friend" | "business" | "game"

interface NavigationHeaderProps {
  onModeChange?: (mode: ConversationMode) => void
}

export function NavigationHeader({ onModeChange }: NavigationHeaderProps) {
  const [conversationMode, setConversationMode] = useState<ConversationMode>("friend")

  const modeLabels = {
    friend: "友達モード",
    business: "ビジネスモード",
    game: "ゲームモード",
  }

  const handleModeChange = (mode: ConversationMode) => {
    setConversationMode(mode)
    onModeChange?.(mode)
  }

  return (
    <header className="bg-card border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center flex-col">
          

          <div className="mb-4">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/%E3%81%A1%E3%82%83%E3%81%A3%E3%81%A8%E3%81%8F%E3%82%93.jpg-CxGDYrSnUTTiDZT3c7LW8dOv1hsi8a.jpeg"
              alt="ちゃっとくん - 道案内アプリのキャラクター"
              width={400}
              height={300}
              className="rounded-lg shadow-md"
              priority
            />
          </div>

          <div className="flex items-center gap-2">
            <Card className="p-1">
              <div className="flex gap-1">
                {(["friend", "business", "game"] as const).map((mode) => (
                  <Button
                    key={mode}
                    variant={conversationMode === mode ? "default" : "ghost"}
                    size="sm"
                    onClick={() => handleModeChange(mode)}
                    className="text-xs"
                  >
                    {modeLabels[mode]}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </header>
  )
}
