import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { query } from '../db';
import { adminAuth } from '../middleware/auth';
import { dauSeries, newUsersSeries, spinsSeries, cuisineTop, totals } from '../services/stats';

const router = Router();

interface AdminRow {
  id: number;
  username: string;
  password_hash: string;
}

interface AdminUserRow {
  id: number;
  device_id: string;
  provider: string;
  created_at: string;
  last_active_at: string;
  event_count: number;
  spin_count: number;
}

/** POST /api/admin/login — body { username, password }, returns { token } (24h). */
router.post('/login', async (req: Request, res: Response, next) => {
  try {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return res.status(400).json({ error: 'invalid_credentials' });
    }

    const rows = await query<AdminRow[]>(
      'SELECT id, username, password_hash FROM admins WHERE username = ?',
      [username]
    );
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ error: 'invalid_credentials' });
    }

    const token = jwt.sign(
      { adminId: Number(admin.id), username: admin.username },
      config.JWT_SECRET,
      { expiresIn: '24h' }
    );
    return res.json({ token });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/password — change the current admin's password.
 * Body { oldPassword, newPassword }; requires adminAuth.
 */
router.post('/password', adminAuth, async (req: Request, res: Response, next) => {
  try {
    const { oldPassword, newPassword } = req.body ?? {};
    if (typeof oldPassword !== 'string' || !oldPassword) {
      return res.status(400).json({ error: 'invalid_old_password' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'invalid_new_password' });
    }

    const rows = await query<AdminRow[]>(
      'SELECT id, username, password_hash FROM admins WHERE id = ?',
      [req.admin!.adminId]
    );
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(oldPassword, admin.password_hash))) {
      return res.status(400).json({ error: 'wrong_old_password' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE admins SET password_hash = ? WHERE id = ?', [hash, admin.id]);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/** GET /api/admin/stats?days=30 — dashboard aggregates. */
router.get('/stats', adminAuth, async (req: Request, res: Response, next) => {
  try {
    let days = Number(req.query.days ?? 30);
    if (!Number.isFinite(days) || days < 1) days = 30;
    days = Math.min(Math.floor(days), 90);

    const [t, dau, newUsers, spins, top] = await Promise.all([
      totals(),
      dauSeries(days),
      newUsersSeries(days),
      spinsSeries(days),
      cuisineTop(10),
    ]);
    return res.json({ totals: t, dau, newUsers, spins, cuisineTop: top });
  } catch (err) {
    next(err);
  }
});

/** GET /api/admin/users?page=1&pageSize=20 — paginated user list. */
router.get('/users', adminAuth, async (req: Request, res: Response, next) => {
  try {
    let page = Number(req.query.page ?? 1);
    let pageSize = Number(req.query.pageSize ?? 20);
    if (!Number.isFinite(page) || page < 1) page = 1;
    if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = 20;
    page = Math.floor(page);
    pageSize = Math.min(Math.floor(pageSize), 100);
    const offset = (page - 1) * pageSize;

    const [rows, countRows] = await Promise.all([
      query<AdminUserRow[]>(
        `SELECT u.id, u.device_id, u.provider, u.created_at, u.last_active_at,
           (SELECT COUNT(*) FROM events e WHERE e.user_id = u.id) AS event_count,
           (SELECT COUNT(*) FROM spins s WHERE s.user_id = u.id) AS spin_count
         FROM users u
         ORDER BY u.last_active_at DESC
         LIMIT ? OFFSET ?`,
        [pageSize, offset]
      ),
      query<Array<{ c: number }>>('SELECT COUNT(*) AS c FROM users'),
    ]);

    return res.json({
      list: rows.map((r) => ({
        id: Number(r.id),
        device_id: r.device_id,
        provider: r.provider,
        created_at: r.created_at,
        last_active_at: r.last_active_at,
        event_count: Number(r.event_count),
        spin_count: Number(r.spin_count),
      })),
      total: Number(countRows[0]?.c ?? 0),
      page,
      pageSize,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
