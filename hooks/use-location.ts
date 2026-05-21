"use client"

import { useState, useEffect, useRef } from "react"

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
  heading?: number
  speed?: number
}

interface LocationError {
  code: number
  message: string
}

export function useLocation() {
  const [location, setLocation] = useState<LocationData | null>(null)
  const [error, setError] = useState<LocationError | null>(null)
  const [loading, setLoading] = useState(false)
  const [isTracking, setIsTracking] = useState(false)
  const watchIdRef = useRef<number | null>(null)

  const startTracking = () => {
    if (!navigator.geolocation) {
      setError({
        code: 0,
        message: "このブラウザでは位置情報がサポートされていません",
      })
      return
    }

    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      setError({
        code: 0,
        message: "位置情報の取得にはHTTPS接続が必要です",
      })
      return
    }

    setLoading(true)
    setError(null)
    setIsTracking(true)

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (position.coords.accuracy > 100) {
          console.log("[v0] Location accuracy too low:", position.coords.accuracy, "m")
          return
        }

        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading || undefined,
          speed: position.coords.speed || undefined,
        })
        setLoading(false)
      },
      (error) => {
        console.log("[v0] Geolocation error:", error.code, error.message)
        setError({
          code: error.code,
          message: getErrorMessage(error.code),
        })
        setLoading(false)
        setIsTracking(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000,
      },
    )
  }

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setIsTracking(false)
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError({
        code: 0,
        message: "このブラウザでは位置情報がサポートされていません",
      })
      return
    }

    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      setError({
        code: 0,
        message: "位置情報の取得にはHTTPS接続が必要です",
      })
      return
    }

    setLoading(true)
    setError(null)

    const tryHighAccuracy = () => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("[v0] High accuracy location obtained:", position.coords.accuracy, "m")
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading || undefined,
            speed: position.coords.speed || undefined,
          })
          setLoading(false)
        },
        (error) => {
          console.log("[v0] High accuracy failed, trying medium accuracy:", error.message)
          tryMediumAccuracy()
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        },
      )
    }

    const tryMediumAccuracy = () => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("[v0] Medium accuracy location obtained:", position.coords.accuracy, "m")
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading || undefined,
            speed: position.coords.speed || undefined,
          })
          setLoading(false)
        },
        (error) => {
          console.log("[v0] Medium accuracy failed, trying low accuracy:", error.message)
          tryLowAccuracy()
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 30000,
        },
      )
    }

    const tryLowAccuracy = () => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("[v0] Low accuracy location obtained:", position.coords.accuracy, "m")
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading || undefined,
            speed: position.coords.speed || undefined,
          })
          setLoading(false)
        },
        (error) => {
          console.log("[v0] All accuracy attempts failed:", error.message)
          setError({
            code: error.code,
            message: getErrorMessage(error.code),
          })
          setLoading(false)
        },
        {
          enableHighAccuracy: false,
          timeout: 30000,
          maximumAge: 300000,
        },
      )
    }

    tryHighAccuracy()
  }

  const forceRefreshLocation = () => {
    if (!navigator.geolocation) {
      setError({
        code: 0,
        message: "このブラウザでは位置情報がサポートされていません",
      })
      return
    }

    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      setError({
        code: 0,
        message: "位置情報の取得にはHTTPS接続が必要です",
      })
      return
    }

    setLoading(true)
    setError(null)
    console.log("[v0] Force refreshing location with high accuracy...")

    // Force high accuracy with no cache
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log("[v0] Force refresh successful:", {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        })
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading || undefined,
          speed: position.coords.speed || undefined,
        })
        setLoading(false)
      },
      (error) => {
        console.log("[v0] Force refresh failed:", error.message)
        // Fallback to regular getCurrentLocation if force refresh fails
        getCurrentLocation()
      },
      {
        enableHighAccuracy: true,
        timeout: 20000, // Longer timeout for force refresh
        maximumAge: 0, // No cache - always get fresh location
      },
    )
  }

  const getErrorMessage = (code: number): string => {
    switch (code) {
      case 1:
        return "位置情報の取得が拒否されました。ブラウザの設定で位置情報を許可してください。"
      case 2:
        return "位置情報を取得できませんでした。GPS信号が弱い可能性があります。"
      case 3:
        return "位置情報の取得がタイムアウトしました。再試行してください。"
      case 4:
        return "位置情報の精度が不十分です"
      default:
        return "位置情報の取得中にエラーが発生しました"
    }
  }

  useEffect(() => {
    getCurrentLocation()

    return () => {
      stopTracking()
    }
  }, [])

  return {
    location,
    error,
    loading,
    isTracking,
    getCurrentLocation,
    startTracking,
    stopTracking,
    forceRefreshLocation, // Export the new force refresh function
  }
}
