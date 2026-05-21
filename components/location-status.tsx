"use client"

import { useLocation } from "@/hooks/use-location"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { MapPin, RefreshCw, AlertCircle, Navigation, Square, Settings } from "lucide-react"
import { useEffect } from "react"

export function LocationStatus() {
  const {
    location,
    error,
    loading,
    isTracking,
    getCurrentLocation,
    startTracking,
    stopTracking,
    forceRefreshLocation,
  } = useLocation()

  const checkPermission = async () => {
    if ("permissions" in navigator) {
      try {
        const permission = await navigator.permissions.query({ name: "geolocation" })
        console.log("[v0] Geolocation permission:", permission.state)
        return permission.state
      } catch (error) {
        console.log("[v0] Permission check failed:", error)
      }
    }
    return "unknown"
  }

  useEffect(() => {
    checkPermission()
  }, [])

  const openLocationSettings = () => {
    alert(`位置情報を有効にする方法：

1. ブラウザのアドレスバー左側の🔒アイコンをクリック
2. 「位置情報」を「許可」に変更
3. ページを再読み込み

または：
• Chrome: 設定 > プライバシーとセキュリティ > サイトの設定 > 位置情報
• Safari: 環境設定 > Webサイト > 位置情報サービス
• Firefox: 設定 > プライバシーとセキュリティ > 許可設定`)
  }

  if (loading) {
    return (
      <Card className="p-4 mb-4">
        <div className="flex items-center gap-3">
          <RefreshCw className="h-5 w-5 text-primary animate-spin" />
          <div>
            <span className="text-sm text-muted-foreground">現在地を取得中...</span>
            <p className="text-xs text-muted-foreground mt-1">
              位置情報の許可を求められた場合は「許可」を選択してください
            </p>
          </div>
        </div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="p-4 mb-4 border-destructive/20 bg-destructive/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <div>
              <span className="text-sm text-destructive font-medium">
                {error.code === 1 ? "位置情報の許可が必要です" : error.message}
              </span>
              {error.code === 1 && (
                <p className="text-xs text-muted-foreground mt-1">
                  ナビゲーション機能を使用するには位置情報の許可が必要です
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {error.code === 1 && (
              <Button variant="outline" size="sm" onClick={openLocationSettings}>
                <Settings className="h-4 w-4 mr-1" />
                設定方法
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={getCurrentLocation}>
              再試行
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  if (location) {
    return (
      <Card className="p-4 mb-4 border-primary/20 bg-primary/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {isTracking ? "位置情報を追跡中" : "現在地を取得しました"}
              </p>
              <p className="text-xs text-muted-foreground">
                精度: {Math.round(location.accuracy)}m
                {location.speed && ` • 速度: ${Math.round(location.speed * 3.6)}km/h`}
                {location.heading && ` • 方角: ${Math.round(location.heading)}°`}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {!isTracking ? (
              <Button variant="outline" size="sm" onClick={startTracking}>
                <Navigation className="h-4 w-4 mr-1" />
                追跡開始
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={stopTracking}>
                <Square className="h-4 w-4 mr-1" />
                追跡停止
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={forceRefreshLocation} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} />
              強制更新
            </Button>
            <Button variant="outline" size="sm" onClick={getCurrentLocation}>
              更新
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return null
}
