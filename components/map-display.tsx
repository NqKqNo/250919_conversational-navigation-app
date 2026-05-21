"use client"

import { useEffect, useRef, useState } from "react"
import { Card } from "@/components/ui/card"
import { useLocation } from "@/hooks/use-location"
import { AlertCircle, ExternalLink } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { google } from "google-maps"

interface MapDisplayProps {
  destination?: string | null
}

export function MapDisplay({ destination }: MapDisplayProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const currentLocationMarkerRef = useRef<google.maps.Marker | null>(null)
  const destinationMarkerRef = useRef<google.maps.Marker | null>(null)
  const directionsRendererRef = useRef<google.maps.DirectionsRenderer | null>(null)
  const { location } = useLocation()
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    const checkGoogleMaps = () => {
      console.log("[v0] Checking Google Maps API availability")

      if (typeof window !== "undefined" && window.google && window.google.maps) {
        console.log("[v0] Google Maps API is available")
        setMapError(null)
        return true
      }

      const errorMessages = ["RefererNotAllowedMapError", "InvalidKeyMapError", "RequestDeniedMapError"]
      const hasError = errorMessages.some(
        (error) => document.body.innerHTML.includes(error) || document.documentElement.innerHTML.includes(error),
      )

      // Check for specific RefererNotAllowedMapError in console or DOM
      if (hasError || window.location.href.includes("vusercontent.net")) {
        console.log("[v0] Google Maps API error detected or v0 preview environment")
        setMapError("Google Maps APIの設定エラーが発生しました")
        return false
      }

      return false
    }

    // Initial check
    if (checkGoogleMaps()) {
      return
    }

    // Poll for Google Maps availability
    const interval = setInterval(() => {
      if (checkGoogleMaps()) {
        clearInterval(interval)
      }
    }, 500)

    // Timeout after 10 seconds
    const timeout = setTimeout(() => {
      clearInterval(interval)
      if (!window.google || !window.google.maps) {
        console.log("[v0] Google Maps API loading timeout")
        setMapError("Google Maps APIの読み込みがタイムアウトしました")
      }
    }, 10000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !window.google?.maps || mapInstanceRef.current || mapError) {
      console.log("[v0] Map initialization skipped:", {
        hasMapRef: !!mapRef.current,
        hasGoogleMaps: !!window.google?.maps,
        hasMapInstance: !!mapInstanceRef.current,
        hasError: !!mapError,
      })
      return
    }

    try {
      console.log("[v0] Initializing Google Maps")
      const map = new window.google.maps.Map(mapRef.current, {
        zoom: 15,
        center: location || { lat: 35.6762, lng: 139.6503 }, // Default to Tokyo
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      })

      mapInstanceRef.current = map
      setIsMapLoaded(true)
      console.log("[v0] Google Maps initialized successfully")

      directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: "#3b82f6",
          strokeWeight: 4,
        },
      })
      directionsRendererRef.current.setMap(map)
    } catch (error) {
      console.error("[v0] Map initialization error:", error)
      setMapError("地図の初期化に失敗しました")
    }
  }, [location, mapError])

  useEffect(() => {
    if (!mapInstanceRef.current || !location || !isMapLoaded) return

    if (currentLocationMarkerRef.current) {
      currentLocationMarkerRef.current.setMap(null)
    }

    currentLocationMarkerRef.current = new window.google.maps.Marker({
      position: location,
      map: mapInstanceRef.current,
      title: "現在地",
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: "#3b82f6",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 2,
      },
    })

    mapInstanceRef.current.setCenter(location)
  }, [location, isMapLoaded])

  useEffect(() => {
    if (!mapInstanceRef.current || !destination || !location || !isMapLoaded) return

    const geocoder = new window.google.maps.Geocoder()
    const directionsService = new window.google.maps.DirectionsService()

    geocoder.geocode({ address: destination }, (results, status) => {
      if (status === "OK" && results && results[0]) {
        const destinationLocation = results[0].geometry.location

        if (destinationMarkerRef.current) {
          destinationMarkerRef.current.setMap(null)
        }

        destinationMarkerRef.current = new window.google.maps.Marker({
          position: destinationLocation,
          map: mapInstanceRef.current,
          title: destination,
          icon: {
            path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            scale: 6,
            fillColor: "#ef4444",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        })

        directionsService.route(
          {
            origin: location,
            destination: destinationLocation,
            travelMode: window.google.maps.TravelMode.WALKING,
            avoidHighways: false,
            avoidTolls: false,
          },
          (result, status) => {
            if (status === "OK" && result && directionsRendererRef.current) {
              directionsRendererRef.current.setDirections(result)

              const bounds = new window.google.maps.LatLngBounds()
              bounds.extend(location)
              bounds.extend(destinationLocation)
              mapInstanceRef.current?.fitBounds(bounds, { padding: 50 })
            }
          },
        )
      }
    })
  }, [destination, location, isMapLoaded])

  if (mapError) {
    return (
      <Card className="mb-4">
        <div className="p-4">
          <h3 className="text-lg font-semibold mb-3">現在地マップ</h3>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="space-y-2">
              <p>{mapError}</p>
              <p className="text-sm">Google Cloud ConsoleでAPIキーの設定を確認してください：</p>
              <ul className="text-sm list-disc list-inside space-y-1 ml-2">
                <li>リファラー制限に以下を追加：</li>
                <li className="ml-4 font-mono text-xs">*.vusercontent.net/*</li>
                <li className="ml-4 font-mono text-xs">preview-*.vusercontent.net/*</li>
                <li className="ml-4 font-mono text-xs">*.vercel.app/*</li>
                <li className="ml-4 font-mono text-xs">localhost:*</li>
                <li>Maps JavaScript API、Places API、Directions APIを有効化</li>
                <li>課金が有効になっていることを確認</li>
              </ul>
              <div className="mt-2 p-2 bg-gray-100 rounded text-xs font-mono">
                現在のURL: {typeof window !== "undefined" ? window.location.href : "N/A"}
              </div>
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
              >
                Google Cloud Console <ExternalLink className="h-3 w-3" />
              </a>
            </AlertDescription>
          </Alert>
        </div>
      </Card>
    )
  }

  if (!window.google?.maps) {
    return (
      <Card className="mb-4">
        <div className="p-4 text-center">
          <p className="text-muted-foreground">地図を読み込み中...</p>
        </div>
      </Card>
    )
  }

  return (
    <Card className="mb-4">
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-3">現在地マップ</h3>
        <div ref={mapRef} className="w-full h-64 rounded-lg border" style={{ minHeight: "256px" }} />
        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>現在地</span>
          </div>
          {destination && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500" style={{ clipPath: "polygon(0 0, 100% 50%, 0 100%)" }}></div>
              <span>目的地</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
