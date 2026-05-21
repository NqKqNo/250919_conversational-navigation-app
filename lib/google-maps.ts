// Google Maps API integration for navigation app

interface GoogleMapsRoute {
  legs: {
    steps: {
      instructions: string
      distance: { text: string; value: number }
      duration: { text: string; value: number }
      maneuver?: string
      start_location: { lat: number; lng: number }
      end_location: { lat: number; lng: number }
    }[]
    distance: { text: string; value: number }
    duration: { text: string; value: number }
  }[]
}

interface PlaceResult {
  name: string
  vicinity: string
  types: string[]
  geometry: {
    location: { lat: number; lng: number }
  }
}

// Declare the google variable
declare const google: any

export class GoogleMapsService {
  private directionsService: google.maps.DirectionsService | null = null
  private placesService: google.maps.places.PlacesService | null = null
  private trafficLayer: google.maps.TrafficLayer | null = null

  constructor() {
    this.waitForGoogleMaps()
  }

  private async waitForGoogleMaps() {
    // Wait for Google Maps API to be loaded
    let attempts = 0
    const maxAttempts = 50 // 5 seconds max wait

    while (attempts < maxAttempts) {
      if (typeof window !== "undefined" && window.google) {
        this.initializeServices()
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 100))
      attempts++
    }

    if (attempts >= maxAttempts) {
      console.warn("[v0] Google Maps API failed to load within timeout")
    }
  }

  private initializeServices() {
    if (window.google) {
      this.directionsService = new google.maps.DirectionsService()
      // Create a dummy div for PlacesService (required by Google Maps API)
      const dummyDiv = document.createElement("div")
      this.placesService = new google.maps.places.PlacesService(dummyDiv)
      this.trafficLayer = new google.maps.TrafficLayer()
      console.log("[v0] Google Maps services initialized with traffic support")
    }
  }

  isReady(): boolean {
    return this.directionsService !== null && this.placesService !== null
  }

  async getDirections(origin: { lat: number; lng: number }, destination: string): Promise<GoogleMapsRoute | null> {
    if (!this.directionsService) {
      console.error("[v0] Google Maps DirectionsService not initialized")
      return null
    }

    const maxRetries = 3
    let retryCount = 0

    while (retryCount < maxRetries) {
      try {
        const result = await new Promise<GoogleMapsRoute>((resolve, reject) => {
          this.directionsService!.route(
            {
              origin: new google.maps.LatLng(origin.lat, origin.lng),
              destination: destination,
              travelMode: google.maps.TravelMode.WALKING,
              language: "ja",
              avoidHighways: false,
              avoidTolls: false,
              optimizeWaypoints: true,
              provideRouteAlternatives: true,
            },
            (result, status) => {
              if (status === google.maps.DirectionsStatus.OK && result) {
                console.log("[v0] Google Maps directions received:", result)
                resolve(result.routes[0] as GoogleMapsRoute)
              } else {
                console.error("[v0] Google Maps directions error:", status)
                reject(new Error(`Directions request failed: ${status}`))
              }
            },
          )
        })

        return result
      } catch (error) {
        retryCount++
        if (retryCount >= maxRetries) {
          console.error("[v0] All retry attempts failed:", error)
          return null
        }

        const delay = Math.pow(2, retryCount) * 1000
        console.log(`[v0] Retry ${retryCount}/${maxRetries} after ${delay}ms`)
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
    }

    return null
  }

  async findNearbyLandmarks(location: { lat: number; lng: number }, radius = 150): Promise<PlaceResult[]> {
    if (!this.placesService) {
      console.error("[v0] Google Maps PlacesService not initialized")
      return []
    }

    return new Promise((resolve, reject) => {
      const request = {
        location: new google.maps.LatLng(location.lat, location.lng),
        radius: radius, // Increased default radius from 100m to 150m
        type: ["convenience_store", "restaurant", "gas_station", "bank", "pharmacy", "hospital", "school", "park"],
      }

      this.placesService!.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          const filteredResults = results
            .filter((place) => place.name && place.name.length > 0)
            .sort((a, b) => {
              // Prioritize convenience stores and restaurants for navigation
              const priorityTypes = ["convenience_store", "restaurant", "gas_station"]
              const aPriority = a.types.some((type) => priorityTypes.includes(type)) ? 1 : 0
              const bPriority = b.types.some((type) => priorityTypes.includes(type)) ? 1 : 0
              return bPriority - aPriority
            })
            .slice(0, 5) // Limit to top 5 most relevant landmarks

          console.log("[v0] Filtered nearby landmarks found:", filteredResults.length)
          resolve(filteredResults as PlaceResult[])
        } else {
          console.error("[v0] Places search error:", status)
          resolve([])
        }
      })
    })
  }

  calculateDistanceFromRoute(
    userLocation: { lat: number; lng: number },
    routePoints: { lat: number; lng: number }[],
  ): number {
    if (routePoints.length === 0) return Number.POSITIVE_INFINITY

    let minDistance = Number.POSITIVE_INFINITY

    for (const point of routePoints) {
      const distance = this.calculateDistance(userLocation, point)
      if (distance < minDistance) {
        minDistance = distance
      }
    }

    return minDistance
  }

  private calculateDistance(point1: { lat: number; lng: number }, point2: { lat: number; lng: number }): number {
    const R = 6371e3 // Earth's radius in meters
    const φ1 = (point1.lat * Math.PI) / 180
    const φ2 = (point2.lat * Math.PI) / 180
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

    return R * c
  }
}

// Global instance
let googleMapsService: GoogleMapsService | null = null

export function getGoogleMapsService(): GoogleMapsService {
  if (!googleMapsService) {
    googleMapsService = new GoogleMapsService()
  }
  return googleMapsService
}
