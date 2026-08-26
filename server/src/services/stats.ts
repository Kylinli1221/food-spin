import { query } from '../db';

export interface SeriesPoint {
  date: string;
  count: number;
}

export interface Totals {
  users: number;
  todayDau: number;
  totalSpins: number;
  todayNewUsers: number;
}

export interface CuisineCount {
  cuisine: string;
  count: number;
}

/** Local YYYY-MM-DD strings for the last `days` days, oldest first. */
function lastNDays(days: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    out.push(`${yyyy}-${mm}-${dd}`);
  }
  return out;
}

function fillSeries(rows: Array<{ d: string; c: number }>, days: number): SeriesPoint[] {
  const byDate = new Map<string, number>();
  for (const row of rows) {
    byDate.set(String(row.d), Number(row.c));
  }
  return lastNDays(days).map((date) => ({ date, count: byDate.get(date) ?? 0 }));
}

/** Daily active users (distinct user_id in events) for the last N days. */
export async function dauSeries(days: number): Promise<SeriesPoint[]> {
  const rows = await query<Array<{ d: string; c: number }>>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(DISTINCT user_id) AS c
     FROM events
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')`,
    [days]
  );
  return fillSeries(rows, days);
}

/** New users per day (users.created_at) for the last N days. */
export async function newUsersSeries(days: number): Promise<SeriesPoint[]> {
  const rows = await query<Array<{ d: string; c: number }>>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS c
     FROM users
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')`,
    [days]
  );
  return fillSeries(rows, days);
}

/** Spin count per day for the last N days. */
export async function spinsSeries(days: number): Promise<SeriesPoint[]> {
  const rows = await query<Array<{ d: string; c: number }>>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS c
     FROM spins
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
     GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')`,
    [days]
  );
  return fillSeries(rows, days);
}

/** Top N cuisines by spin count. */
export async function cuisineTop(limit: number): Promise<CuisineCount[]> {
  const rows = await query<Array<{ cuisine: string; count: number }>>(
    `SELECT cuisine, COUNT(*) AS count
     FROM spins
     GROUP BY cuisine
     ORDER BY count DESC
     LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({ cuisine: r.cuisine, count: Number(r.count) }));
}

/** Headline numbers: total users, today's DAU, total spins, today's signups. */
export async function totals(): Promise<Totals> {
  const [userRows, dauRows, spinRows, newRows] = await Promise.all([
    query<Array<{ c: number }>>('SELECT COUNT(*) AS c FROM users'),
    query<Array<{ c: number }>>(
      'SELECT COUNT(DISTINCT user_id) AS c FROM events WHERE DATE(created_at) = CURDATE()'
    ),
    query<Array<{ c: number }>>('SELECT COUNT(*) AS c FROM spins'),
    query<Array<{ c: number }>>(
      'SELECT COUNT(*) AS c FROM users WHERE DATE(created_at) = CURDATE()'
    ),
  ]);
  return {
    users: Number(userRows[0]?.c ?? 0),
    todayDau: Number(dauRows[0]?.c ?? 0),
    totalSpins: Number(spinRows[0]?.c ?? 0),
    todayNewUsers: Number(newRows[0]?.c ?? 0),
  };
}
