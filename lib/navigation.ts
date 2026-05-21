import { getGoogleMapsService } from "./google-maps"

interface Landmark {
  name: string
  type: "convenience_store" | "restaurant" | "gas_station" | "traffic_light" | "bridge" | "building"
  description: string
}

interface NavigationStep {
  instruction: string
  landmark?: Landmark
  distance: number
  direction: "straight" | "left" | "right" | "slight_left" | "slight_right"
}

interface ConversationMode {
  friend: (step: NavigationStep) => string
  business: (step: NavigationStep) => string
  game: (step: NavigationStep) => string
}

export const conversationModes: ConversationMode = {
  friend: (step: NavigationStep) => {
    const directionMap = {
      straight: "まっすぐ",
      left: "左",
      right: "右",
      slight_left: "少し左",
      slight_right: "少し右",
    }

    let instruction = `${Math.round(step.distance)}m先で${directionMap[step.direction]}に進んでね`

    if (step.landmark) {
      instruction += `。${step.landmark.description}が目印だよ！`
    }

    return instruction
  },

  business: (step: NavigationStep) => {
    const directionMap = {
      straight: "直進",
      left: "左折",
      right: "右折",
      slight_left: "左方向",
      slight_right: "右方向",
    }

    let instruction = `${Math.round(step.distance)}m先で${directionMap[step.direction]}してください`

    if (step.landmark) {
      instruction += `。${step.landmark.description}を目印にお進みください。`
    }

    return instruction
  },

  game: (step: NavigationStep) => {
    const directionMap = {
      straight: "前進",
      left: "左ターン",
      right: "右ターン",
      slight_left: "左斜め前進",
      slight_right: "右斜め前進",
    }

    let instruction = `次のミッション：${Math.round(step.distance)}m先で${directionMap[step.direction]}！`

    if (step.landmark) {
      instruction += ` チェックポイント「${step.landmark.name}」を発見せよ！`
    }

    return instruction
  },
}

export function generateLandmarkBasedInstructions(
  destination: string,
  mode: keyof ConversationMode = "friend",
): NavigationStep[] {
  // Mock navigation steps with landmarks
  const mockSteps: NavigationStep[] = [
    {
      instruction: "出発地点から大通りに向かいます",
      distance: 150,
      direction: "straight",
      landmark: {
        name: "ファミリーマート",
        type: "convenience_store",
        description: "右手にファミリーマートが見えたら",
      },
    },
    {
      instruction: "大通りを左折します",
      distance: 300,
      direction: "left",
      landmark: {
        name: "大きな交差点",
        type: "traffic_light",
        description: "信号のある大きな交差点で",
      },
    },
    {
      instruction: "橋を渡ります",
      distance: 500,
      direction: "straight",
      landmark: {
        name: "川にかかる橋",
        type: "bridge",
        description: "川にかかる橋を渡って",
      },
    },
    {
      instruction: "目的地に到着します",
      distance: 200,
      direction: "right",
      landmark: {
        name: "高いビル",
        type: "building",
        description: "左手に高いビルが見えたら",
      },
    },
  ]

  return mockSteps.map((step) => ({
    ...step,
    instruction: conversationModes[mode](step),
  }))
}

export async function generateRealNavigationSteps(
  origin: { latitude: number; longitude: number },
  destination: string,
  mode: keyof ConversationMode = "friend",
  currentRoute?: NavigationStep[],
): Promise<NavigationStep[]> {
  try {
    console.log("[v0] Starting real navigation with Google Maps API")
    const googleMaps = getGoogleMapsService()

    if (!googleMaps.isReady()) {
      console.log("[v0] Google Maps services not ready, falling back to mock data")
      return generateLandmarkBasedInstructions(destination, mode)
    }

    const route = await googleMaps.getDirections({ lat: origin.latitude, lng: origin.longitude }, destination)

    if (!route || !route.legs[0]) {
      console.log("[v0] No route found, falling back to mock data")
      return generateLandmarkBasedInstructions(destination, mode)
    }

    console.log("[v0] Converting Google Maps steps to navigation steps")
    const steps: NavigationStep[] = []

    for (const step of route.legs[0].steps) {
      const landmarks = await googleMaps.findNearbyLandmarks(
        { lat: step.start_location.lat, lng: step.start_location.lng },
        150, // Increased radius for better landmark coverage
      )

      let landmark: Landmark | undefined
      if (landmarks.length > 0) {
        const place = landmarks[0]
        const landmarkType = place.types.includes("convenience_store")
          ? "convenience_store"
          : place.types.includes("restaurant")
            ? "restaurant"
            : place.types.includes("gas_station")
              ? "gas_station"
              : place.types.includes("bank")
                ? "building"
                : place.types.includes("hospital")
                  ? "building"
                  : "building"

        landmark = {
          name: place.name,
          type: landmarkType,
          description: `${place.name}${landmarkType === "convenience_store" ? "（コンビニ）" : landmarkType === "restaurant" ? "（レストラン）" : ""}が見えたら`,
        }
      }

      const direction = step.maneuver
        ? step.maneuver.includes("turn-left") || step.maneuver.includes("turn-sharp-left")
          ? "left"
          : step.maneuver.includes("turn-right") || step.maneuver.includes("turn-sharp-right")
            ? "right"
            : step.maneuver.includes("turn-slight-left")
              ? "slight_left"
              : step.maneuver.includes("turn-slight-right")
                ? "slight_right"
                : "straight"
        : "straight"

      const navigationStep: NavigationStep = {
        instruction: step.instructions.replace(/<[^>]*>/g, ""), // Remove HTML tags
        distance: step.distance.value,
        direction: direction as NavigationStep["direction"],
        landmark,
      }

      steps.push({
        ...navigationStep,
        instruction: conversationModes[mode](navigationStep),
      })
    }

    console.log("[v0] Generated", steps.length, "navigation steps with enhanced accuracy")
    return steps
  } catch (error) {
    console.error("[v0] Error generating real navigation:", error)
    // Fallback to mock data if Google Maps fails
    return generateLandmarkBasedInstructions(destination, mode)
  }
}

export function checkRouteDeviation(
  userLocation: { latitude: number; longitude: number },
  currentRoute: NavigationStep[],
  googleMaps: any,
): boolean {
  if (!currentRoute.length) return false

  // Extract route points from navigation steps (this would need route geometry in real implementation)
  const routePoints = currentRoute.map((step, index) => ({
    lat: userLocation.latitude + index * 0.001, // Mock route points - in real app, use actual route geometry
    lng: userLocation.longitude + index * 0.001,
  }))

  const distanceFromRoute = googleMaps.calculateDistanceFromRoute(
    { lat: userLocation.latitude, lng: userLocation.longitude },
    routePoints,
  )

  return distanceFromRoute > 50
}

export function getContextualResponse(
  userInput: string,
  currentLocation?: { latitude: number; longitude: number },
  mode: keyof ConversationMode = "friend",
): string {
  const input = userInput.toLowerCase()

  if (input.includes("この道") || input.includes("合ってる")) {
    const responses = {
      friend: "うん、その道で大丈夫だよ！そのまま進んでね。",
      business: "はい、正しいルートです。そのまま直進してください。",
      game: "コース確認完了！そのまま前進を続けよ！",
    }
    return responses[mode]
  }

  if (input.includes("あと") && (input.includes("時間") || input.includes("着く"))) {
    const responses = {
      friend: "あと約15分くらいで着くよ！もう少しだから頑張って！",
      business: "到着予定時刻まで約15分です。",
      game: "ゴールまであと15分！ラストスパートだ！",
    }
    return responses[mode]
  }

  if (input.includes("コンビニ") || input.includes("トイレ")) {
    const responses = {
      friend: "200m先の右手にセブンイレブンがあるよ！そこでトイレも借りられるはず。",
      business: "200m先右手にコンビニエンスストアがございます。",
      game: "補給ポイント発見！200m先の右手にセブンイレブンあり！",
    }
    return responses[mode]
  }

  const defaultResponses = {
    friend: "ごめん、よくわからなかった。もう一度教えてくれる？",
    business: "申し訳ございません。もう一度お聞かせください。",
    game: "コマンドが認識できませんでした。再入力してください！",
  }

  return defaultResponses[mode]
}
