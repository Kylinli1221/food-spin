import { CUISINES } from '../categorizer';
import { PlacesProvider, Restaurant } from './types';

const ADJECTIVES = [
  'Lucky', 'Golden', 'Happy', 'Red', 'Jade', 'Silver', 'Cozy', 'Royal',
  'Little', 'Big', 'Green', 'Blue', 'Sunny', 'Moon', 'Star',
];

const NOUNS = [
  'Panda', 'Dragon', 'Tiger', 'Garden', 'House', 'Kitchen', 'Corner',
  'Palace', 'Bowl', 'Wok', 'Lantern', 'Bamboo', 'Phoenix', 'Lotus', 'Pearl',
];

/** Deterministic PRNG so the same center yields stable-ish mock data. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFrom(lat: number, lng: number): number {
  return (Math.round(lat * 1000) * 73856093) ^ (Math.round(lng * 1000) * 19349663);
}

const METERS_PER_DEG_LAT = 111320;

/**
 * Generates ~15 pseudo-random restaurants spread within the radius around
 * the given coordinate, covering a variety of cuisines.
 */
export class MockPlacesProvider implements PlacesProvider {
  async nearby(lat: number, lng: number, radiusMeters: number): Promise<Restaurant[]> {
    const rand = mulberry32(seedFrom(lat, lng));
    const count = 15;
    const metersPerDegLng = METERS_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180) || 1;

    const restaurants: Restaurant[] = [];
    for (let i = 0; i < count; i++) {
      const cuisine = CUISINES[i % CUISINES.length];
      const name = `${ADJECTIVES[i % ADJECTIVES.length]} ${NOUNS[i % NOUNS.length]} ${cuisine}`;

      const distance = (0.1 + 0.9 * rand()) * radiusMeters;
      const bearing = rand() * 2 * Math.PI;
      const placeLat = lat + (distance * Math.cos(bearing)) / METERS_PER_DEG_LAT;
      const placeLng = lng + (distance * Math.sin(bearing)) / metersPerDegLng;

      restaurants.push({
        id: `mock-${seedFrom(placeLat, placeLng).toString(36)}-${i}`,
        name,
        cuisine,
        address: `${Math.round(distance)} m away`,
        lat: placeLat,
        lng: placeLng,
        rating: Math.round((3 + rand() * 2) * 10) / 10,
        source: 'mock',
      });
    }

    return restaurants;
  }
}
