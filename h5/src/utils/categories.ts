export interface Category {
  /** Canonical English name — used for API payloads and external links. */
  name: string
  /** Chinese display name. */
  zh: string
  emoji: string
  color: string
}

/** Authoritative cuisine list, kept in sync with the backend. */
export const CATEGORIES: Category[] = [
  { name: 'Pizza', zh: '披萨', emoji: '🍕', color: '#e74c3c' },
  { name: 'Burger', zh: '汉堡', emoji: '🍔', color: '#e67e22' },
  { name: 'Sushi', zh: '寿司', emoji: '🍣', color: '#3498db' },
  { name: 'Chinese', zh: '中餐', emoji: '🥡', color: '#c0392b' },
  { name: 'Mexican', zh: '墨西哥菜', emoji: '🌮', color: '#f39c12' },
  { name: 'Italian', zh: '意大利菜', emoji: '🍝', color: '#27ae60' },
  { name: 'Thai', zh: '泰餐', emoji: '🍜', color: '#16a085' },
  { name: 'Indian', zh: '印度菜', emoji: '🍛', color: '#d35400' },
  { name: 'Korean', zh: '韩餐', emoji: '🍲', color: '#8e44ad' },
  { name: 'BBQ', zh: '烧烤', emoji: '🍖', color: '#a04000' },
  { name: 'Seafood', zh: '海鲜', emoji: '🦐', color: '#2980b9' },
  { name: 'Vegetarian', zh: '素食', emoji: '🥗', color: '#2ecc71' },
  { name: 'Dessert', zh: '甜品', emoji: '🍰', color: '#e84393' },
  { name: 'Cafe', zh: '咖啡', emoji: '☕', color: '#6d4c41' },
  { name: 'Fast Food', zh: '快餐', emoji: '🍟', color: '#f1c40f' },
  { name: 'Salad', zh: '沙拉', emoji: '🥙', color: '#7cb342' },
]

const FALLBACK: Category = { name: '', zh: '', emoji: '🍽️', color: '#ff6b35' }

export function categoryMeta(name: string): Category {
  const found = CATEGORIES.find((c) => c.name.toLowerCase() === name.toLowerCase())
  return found ?? { ...FALLBACK, name }
}

/** Chinese display name; `name` stays the canonical English one for payloads/links. */
export function categoryDisplayName(name: string): string {
  const meta = categoryMeta(name)
  return meta.zh || meta.name
}
