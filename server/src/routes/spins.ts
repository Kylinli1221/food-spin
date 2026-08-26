import { Router, Request, Response } from 'express';
import { userAuth } from '../middleware/auth';
import { query } from '../db';

const router = Router();

const MODES = new Set(['dine_in', 'delivery']);

interface SpinRow {
  id: number;
  cuisine: string;
  mode: string | null;
  created_at: string;
}

/** POST /api/spins — record a spin result. */
router.post('/', userAuth, async (req: Request, res: Response, next) => {
  try {
    const { cuisine, mode } = req.body ?? {};
    if (typeof cuisine !== 'string' || cuisine.length < 1 || cuisine.length > 64) {
      return res.status(400).json({ error: 'invalid_cuisine' });
    }
    if (mode !== undefined && (typeof mode !== 'string' || !MODES.has(mode))) {
      return res.status(400).json({ error: 'invalid_mode' });
    }

    await query('INSERT INTO spins (user_id, cuisine, mode) VALUES (?, ?, ?)', [
      req.user!.uid,
      cuisine,
      mode ?? null,
    ]);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/** GET /api/spins/mine — the current user's 20 most recent spins. */
router.get('/mine', userAuth, async (req: Request, res: Response, next) => {
  try {
    const rows = await query<SpinRow[]>(
      `SELECT id, cuisine, mode, created_at
       FROM spins
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 20`,
      [req.user!.uid]
    );
    return res.json({
      spins: rows.map((r) => ({
        id: Number(r.id),
        cuisine: r.cuisine,
        mode: r.mode,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
