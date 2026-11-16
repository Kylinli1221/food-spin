import axios from 'axios';
import { config } from '../../config';
import { categorize } from '../categorizer';
import { PlacesProvider, Restaurant } from './types';

// Places API (New) — legacy nearbysearch is no longer available to new projects.
const SEARCH_NEARBY_URL = 'https://places.googleapis.com/v1/places:searchNearby';
const FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.rating,places.types,places.location';

interface NewPlaceResult {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  types?: string[];
  location?: { latitude?: number; longitude?: number };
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
    language: string = 'zh-CN'
  ): Promise<Restaurant[]> {
    const resp = await axios.post(
      SEARCH_NEARBY_URL,
      {
        includedTypes: ['restaurant'],
        maxResultCount: 20,
        languageCode: language,
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: Math.min(radiusMeters, 50000),
          },
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.key,
          'X-Goog-FieldMask': FIELD_MASK,
        },
        timeout: 5000,
      }
    );

    const results: NewPlaceResult[] = resp.data?.places ?? [];

    return results
      .filter((r) => r.id && r.displayName?.text && r.location)
      .map((r) => ({
        id: String(r.id),
        name: String(r.displayName?.text),
        cuisine: categorize(r.types ?? [], r.displayName?.text ?? ''),
        address: r.formattedAddress ?? '',
        lat: r.location?.latitude ?? lat,
        lng: r.location?.longitude ?? lng,
        rating: typeof r.rating === 'number' ? r.rating : undefined,
        source: 'google' as const,
      }));
  }
}
