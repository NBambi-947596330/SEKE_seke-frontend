import { normalizeProvinceSearch } from "@/lib/angola-provinces"
import type { GeoCoords } from "@/lib/geolocation"
import type { PublicProfessional } from "@/types/api"

const EARTH_RADIUS_KM = 6371

function haversineDistanceKm(from: GeoCoords, to: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(to.latitude - from.latitude)
  const dLon = toRad(to.longitude - from.longitude)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.latitude)) *
      Math.cos(toRad(to.latitude)) *
      Math.sin(dLon / 2) ** 2
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

export interface ProfessionalFilters {
  category: string | null
  province: string
  minPrice: number | null
  maxPrice: number | null
  onlyAvailable: boolean
  /** Posição do cliente; `null` quando não ordena por distância. */
  near: GeoCoords | null
  maxDistanceKm: number
}

export type ListedProfessional = PublicProfessional & { distance_km: number | null }

/** Filtros que a API não aplica, ou aplica mal (província). */
export function applyProfessionalFilters(
  items: PublicProfessional[],
  filters: ProfessionalFilters
): ListedProfessional[] {
  const province = normalizeProvinceSearch(filters.province)
  const { near } = filters

  const result = items
    .filter((item) => {
      if (filters.category && item.category !== filters.category) return false
      if (filters.onlyAvailable && !item.is_available) return false
      if (
        province &&
        !normalizeProvinceSearch(item.province ?? "").includes(province)
      ) {
        return false
      }
      if (filters.minPrice !== null || filters.maxPrice !== null) {
        const rate = item.hourly_rate
        if (rate === null) return false
        if (filters.minPrice !== null && rate < filters.minPrice) return false
        if (filters.maxPrice !== null && rate > filters.maxPrice) return false
      }
      return true
    })
    .map((item): ListedProfessional => ({
      ...item,
      distance_km:
        near && item.latitude != null && item.longitude != null
          ? haversineDistanceKm(near, {
              ...near,
              latitude: item.latitude,
              longitude: item.longitude,
            })
          : null,
    }))

  if (!near) return result
  return result
    .filter(
      (item) => item.distance_km === null || item.distance_km <= filters.maxDistanceKm
    )
    .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity))
}
