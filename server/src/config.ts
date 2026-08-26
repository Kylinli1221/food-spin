import dotenv from 'dotenv';

dotenv.config();

function env(key: string, fallback: string): string {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

export const config = {
  PORT: Number(env('PORT', '3000')),
  JWT_SECRET: env('JWT_SECRET', 'change-me-in-production'),

  DB_HOST: env('DB_HOST', '127.0.0.1'),
  DB_PORT: Number(env('DB_PORT', '3306')),
  DB_USER: env('DB_USER', 'foodspin'),
  DB_PASSWORD: env('DB_PASSWORD', 'foodspin123'),
  DB_NAME: env('DB_NAME', 'food_spin'),

  ADMIN_USERNAME: env('ADMIN_USERNAME', 'admin'),
  ADMIN_PASSWORD: env('ADMIN_PASSWORD', 'admin123'),

  GOOGLE_PLACES_API_KEY: env('GOOGLE_PLACES_API_KEY', ''),

  ADS_CLIENT: env('ADS_CLIENT', ''),
  ADS_SLOT: env('ADS_SLOT', ''),
} as const;
