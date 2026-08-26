import { Router, Request, Response } from 'express';
import { config } from '../config';

const router = Router();

/**
 * GET /api/config
 * Public client configuration: ads + which map providers are enabled.
 */
router.get('/', (_req: Request, res: Response) => {
  const adsEnabled = Boolean(config.ADS_CLIENT && config.ADS_SLOT);
  return res.json({
    ads: {
      enabled: adsEnabled,
      client: config.ADS_CLIENT,
      slot: config.ADS_SLOT,
    },
    maps: {
      googleEnabled: Boolean(config.GOOGLE_PLACES_API_KEY),
    },
  });
});

export default router;
