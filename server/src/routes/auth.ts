import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { query } from '../db';

const router = Router();

interface UserRow {
  id: number;
  device_id: string;
  provider: string;
}

/**
 * POST /api/auth/anonymous
 * Body: { deviceId: string } — upserts the user and returns a user JWT.
 */
router.post('/anonymous', async (req: Request, res: Response) => {
  const deviceId = req.body?.deviceId;
  if (typeof deviceId !== 'string' || deviceId.length < 1 || deviceId.length > 64) {
    return res.status(400).json({ error: 'invalid_device_id' });
  }

  await query(
    `INSERT INTO users (device_id) VALUES (?)
     ON DUPLICATE KEY UPDATE last_active_at = CURRENT_TIMESTAMP`,
    [deviceId]
  );
  const rows = await query<UserRow[]>(
    'SELECT id, device_id, provider FROM users WHERE device_id = ?',
    [deviceId]
  );
  const user = rows[0];
  if (!user) {
    return res.status(500).json({ error: 'user_upsert_failed' });
  }

  const token = jwt.sign({ uid: Number(user.id), deviceId: user.device_id }, config.JWT_SECRET);
  return res.json({
    token,
    user: { id: Number(user.id), deviceId: user.device_id, provider: user.provider },
  });
});

/**
 * POST /api/auth/google
 * Reserved for Google sign-in (Firebase idToken verification). Not wired up yet.
 */
router.post('/google', (req: Request, res: Response) => {
  const { idToken, deviceId } = req.body ?? {};
  void idToken;
  void deviceId;
  return res.status(501).json({ error: 'google_sign_in_not_configured' });
});

export default router;
