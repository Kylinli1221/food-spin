import { config } from '../../config';
import { GooglePlacesProvider } from './google';
import { MockPlacesProvider } from './mock';
import { Restaurant } from './types';

export interface NearbyResult {
  restaurants: Restaurant[];
  source: 'google' | 'mock';
}

/**
 * Resolve nearby restaurants via Google Places, falling back to mock data
 * when the API key is missing or the request fails. Results are always
 * requested in Chinese (zh-CN).
 */
export async function nearbyRestaurants(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<NearbyResult> {
  if (config.GOOGLE_PLACES_API_KEY) {
    try {
      const restaurants = await new GooglePlacesProvider().nearby(lat, lng, radiusMeters, 'zh-CN');
      if (restaurants.length > 0) return { restaurants, source: 'google' };
    } catch (err) {
      const detail =
        (err as { response?: { data?: unknown } })?.response?.data ??
        (err instanceof Error ? err.message : err);
      console.warn('[places] google provider failed:', JSON.stringify(detail));
    }
  }

  const restaurants = await new MockPlacesProvider().nearby(lat, lng, radiusMeters);
  return { restaurants, source: 'mock' };
}
