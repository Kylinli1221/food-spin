/**
 * Authoritative cuisine list, shared with the H5 client (keep in sync with
 * the frontend copy). All values are English, as shown on the spin wheel.
 */
export const CUISINES: string[] = [
  'Pizza',
  'Burger',
  'Sushi',
  'Chinese',
  'Mexican',
  'Italian',
  'Thai',
  'Indian',
  'Korean',
  'BBQ',
  'Seafood',
  'Vegetarian',
  'Dessert',
  'Cafe',
  'Fast Food',
  'Salad',
];

interface KeywordRule {
  cuisine: string;
  keywords: string[];
}

// Name keywords (English + Chinese), checked in order — first match wins.
// Input comes from Google Places types/names; results are requested in
// zh-CN, so both English types and Chinese names are covered.
const NAME_RULES: KeywordRule[] = [
  { cuisine: 'Pizza', keywords: ['pizza', 'pizzeria', '披萨', '比萨'] },
  { cuisine: 'Burger', keywords: ['burger', 'hamburger', '汉堡'] },
  { cuisine: 'Sushi', keywords: ['sushi', 'sashimi', '寿司', '日式', '日本料理'] },
  { cuisine: 'BBQ', keywords: ['bbq', 'barbecue', 'barbeque', 'grill', 'skewer', '烧烤', '烤肉'] },
  { cuisine: 'Seafood', keywords: ['seafood', 'fish', 'shrimp', 'crab', 'lobster', 'oyster', '海鲜'] },
  { cuisine: 'Vegetarian', keywords: ['vegetarian', 'vegan', 'veggie', '素食'] },
  { cuisine: 'Dessert', keywords: ['dessert', 'cake', 'ice cream', 'icecream', 'sweet', 'pastry', 'donut', 'doughnut', 'bakery', '甜品', '蛋糕', '面包', '烘焙', '饮品', '奶茶'] },
  { cuisine: 'Cafe', keywords: ['coffee', 'cafe', 'café', 'espresso', 'tea house', 'bubble tea', 'boba', '咖啡'] },
  { cuisine: 'Salad', keywords: ['salad', 'poke', '沙拉', '轻食'] },
  { cuisine: 'Mexican', keywords: ['mexican', 'taco', 'burrito', 'quesadilla', 'nachos', '墨西哥'] },
  { cuisine: 'Italian', keywords: ['italian', 'pasta', 'spaghetti', 'lasagna', 'risotto', 'trattoria', '意大利', '意式', '西餐'] },
  { cuisine: 'Thai', keywords: ['thai', 'pad thai', '泰国', '泰式'] },
  { cuisine: 'Indian', keywords: ['indian', 'curry', 'tandoori', 'masala', 'biryani', '印度'] },
  { cuisine: 'Korean', keywords: ['korean', 'kimchi', 'bibimbap', 'bulgogi', '韩国', '韩式'] },
  { cuisine: 'Chinese', keywords: ['chinese', 'dim sum', 'dumpling', 'noodle', 'wok', 'hotpot', 'hot pot', 'szechuan', 'sichuan', 'cantonese', 'panda', '中餐', '中式', '川菜', '湘菜', '粤菜', '火锅', '麻辣烫', '面馆', '饺子'] },
  // Generic fast food last so more specific cuisines above win.
  { cuisine: 'Fast Food', keywords: ['fast food', '快餐', '小吃', '炸鸡'] },
];

/** Chinese display names for each cuisine (cuisine itself stays English). */
export const CUISINE_ZH: Record<string, string> = {
  Pizza: '披萨',
  Burger: '汉堡',
  Sushi: '寿司',
  Chinese: '中餐',
  Mexican: '墨西哥菜',
  Italian: '意大利菜',
  Thai: '泰餐',
  Indian: '印度菜',
  Korean: '韩餐',
  BBQ: '烧烤',
  Seafood: '海鲜',
  Vegetarian: '素食',
  Dessert: '甜品',
  Cafe: '咖啡',
  'Fast Food': '快餐',
  Salad: '沙拉',
};

/**
 * Map Google Places types plus a place name onto one of CUISINES.
 * Falls back to 'Fast Food' when nothing matches.
 */
export function categorize(types: string[] = [], name: string = ''): string {
  // Places API (New) returns granular types like "pizza_restaurant" — fold
  // them into the keyword haystack alongside the place name.
  const haystack = [name, ...(types || []).map((t) => t.replace(/_/g, ' '))]
    .join(' ')
    .toLowerCase();

  for (const rule of NAME_RULES) {
    if (rule.keywords.some((k) => haystack.includes(k))) {
      return rule.cuisine;
    }
  }

  const typeSet = new Set((types || []).map((t) => t.toLowerCase()));

  if (typeSet.has('meal_takeaway') || typeSet.has('meal_delivery')) return 'Fast Food';
  if (typeSet.has('cafe')) return 'Cafe';
  if (typeSet.has('bakery')) return 'Dessert';
  if (typeSet.has('bar')) return 'BBQ';

  return 'Fast Food';
}
