import axios from 'axios';
import { config } from '../../config';
import { categorize } from '../categorizer';
import { PlacesProvider, Restaurant } from './types';

const NEARBY_SEARCH_URL = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';

interface GooglePlaceResult {
  place_id?: string;
  name?: string;
  vicinity?: string;
  rating?: number;
  types?: string[];
  geometry?: { location?: { lat?: number; lng?: number } };
}

export class GooglePlacesProvider implements PlacesProvider {
  private readonly key: string;

  constructor() {
    if (!config.GOOGLE_PLACES_API_KEY) {
      throw new Error('GOOGLE_PLACES_API_KEY is not configured');
    }
    this.key = config.GOOGLE_PLACES_API_KEY;
  }

  async nearby(
    lat: number,
    lng: number,
    radiusMeters: number,
    language: string = 'en'
  ): Promise<Restaurant[]> {
    const resp = await axios.get(NEARBY_SEARCH_URL, {
      params: {
        location: `${lat},${lng}`,
        radius: radiusMeters,
        type: 'restaurant',
        language,
        key: this.key,
      },
      timeout: 5000,
    });

    const results: GooglePlaceResult[] = resp.data?.results ?? [];

    return results
      .filter((r) => r.place_id && r.name && r.geometry?.location)
      .map((r) => ({
        id: String(r.place_id),
        name: String(r.name),
        cuisine: categorize(r.types ?? [], r.name ?? ''),
        address: r.vicinity ?? '',
        lat: r.geometry?.location?.lat ?? lat,
        lng: r.geometry?.location?.lng ?? lng,
        rating: typeof r.rating === 'number' ? r.rating : undefined,
        source: 'google' as const,
      }));
  }
}
