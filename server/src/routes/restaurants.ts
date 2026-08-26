import { Router, Request, Response } from 'express';
import { userAuth } from '../middleware/auth';
import { nearbyRestaurants } from '../services/places';
import { CUISINE_ZH } from '../services/categorizer';

const router = Router();

const DEFAULT_RADIUS = 1500;
const MAX_RADIUS = 5000;
const MIN_RADIUS = 100;

/**
 * GET /api/restaurants/nearby?lat=&lng=&radius=
 *
 * Query params:
 * - lat / lng (required): WGS-84 coordinates.
 * - radius (optional): meters, default 1500, clamped to 100–5000.
 *
 * Data comes from Google Places (results requested in zh-CN), falling back
 * to mock data when the key is missing or the request fails. Response
 * `source` reports the provider that actually served the data: 'google' |
 * 'mock'. Each restaurant carries both the English `cuisine` (stats
 * taxonomy) and a Chinese `cuisineZh` label.
 */
router.get('/nearby', userAuth, async (req: Request, res: Response, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return res.status(400).json({ error: 'invalid_lat' });
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'invalid_lng' });
    }

    let radius = Number(req.query.radius ?? DEFAULT_RADIUS);
    if (!Number.isFinite(radius) || radius <= 0) radius = DEFAULT_RADIUS;
    radius = Math.min(Math.max(radius, MIN_RADIUS), MAX_RADIUS);

    const result = await nearbyRestaurants(lat, lng, radius);
    return res.json({
      restaurants: result.restaurants.map((r) => ({
        ...r,
        cuisineZh: CUISINE_ZH[r.cuisine] ?? r.cuisine,
      })),
      source: result.source,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
