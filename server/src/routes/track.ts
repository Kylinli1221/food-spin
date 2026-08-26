import { Router, Request, Response } from 'express';
import { userAuth } from '../middleware/auth';
import { query } from '../db';

const router = Router();

const ALLOWED_TYPES = new Set([
  'app_open',
  'explore_view',
  'spin',
  'dining_mode_click',
  'ad_impression',
]);

/**
 * POST /api/track
 * Body: { type: string, payload?: object } — records an analytics event.
 */
router.post('/', userAuth, async (req: Request, res: Response, next) => {
  try {
    const { type, payload } = req.body ?? {};
    if (typeof type !== 'string' || !ALLOWED_TYPES.has(type)) {
      return res.status(400).json({ error: 'invalid_event_type' });
    }
    if (payload !== undefined && (typeof payload !== 'object' || payload === null || Array.isArray(payload))) {
      return res.status(400).json({ error: 'invalid_payload' });
    }

    const uid = req.user!.uid;
    await query('INSERT INTO events (user_id, type, payload) VALUES (?, ?, ?)', [
      uid,
      type,
      payload === undefined ? null : JSON.stringify(payload),
    ]);
    await query('UPDATE users SET last_active_at = CURRENT_TIMESTAMP WHERE id = ?', [uid]);

    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
