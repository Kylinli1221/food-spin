export type PlacesSource = 'google' | 'mock';

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  source: PlacesSource;
}

export interface PlacesProvider {
  nearby(lat: number, lng: number, radiusMeters: number, language?: string): Promise<Restaurant[]>;
}
