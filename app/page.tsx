"use client"

import { useState } from "react"
import { ChatInterface } from "@/components/chat-interface"
import { NavigationHeader } from "@/components/navigation-header"
import { PasswordGate } from "@/components/password-gate"
import { GoogleMapsLoader } from "@/components/google-maps-loader"
import type { ConversationMode } from "@/components/navigation-header"

export default function Home() {
  const [conversationMode, setConversationMode] = useState<ConversationMode>("friend")

  return (
    <PasswordGate>
      <GoogleMapsLoader />
      <main className="min-h-screen bg-background">
        <NavigationHeader onModeChange={setConversationMode} />
        <div className="container mx-auto px-4 py-6">
          <ChatInterface conversationMode={conversationMode} />
        </div>
      </main>
    </PasswordGate>
  )
}
