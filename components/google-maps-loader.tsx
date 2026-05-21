"use client"

import { useEffect, useState } from "react"
import { getGoogleMapsConfig } from "@/app/actions"

export function GoogleMapsLoader() {
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    let mounted = true

    const loadGoogleMaps = async () => {
      // Only load if not already loaded
      if (typeof window !== "undefined" && !window.google && !isLoaded) {
        try {
          const config = await getGoogleMapsConfig()

          if (!config.apiKey) {
            console.warn("[v0] Google Maps API key not configured")
            return
          }

          const script = document.createElement("script")
          script.src = `https://maps.googleapis.com/maps/api/js?key=${config.apiKey}&libraries=${config.libraries.join(",")}`
          script.async = true
          script.defer = true

          script.onload = () => {
            if (mounted) {
              setIsLoaded(true)
              console.log("[v0] Google Maps API loaded successfully")
            }
          }

          script.onerror = () => {
            console.error("[v0] Failed to load Google Maps API")
          }

          document.head.appendChild(script)
        } catch (error) {
          console.error("[v0] Error loading Google Maps config:", error)
        }
      }
    }

    loadGoogleMaps()

    return () => {
      mounted = false
    }
  }, [isLoaded])

  return null
}
