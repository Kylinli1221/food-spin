import { createI18n } from 'vue-i18n'
import { Preferences } from '@capacitor/preferences'

export const SUPPORTED_LOCALES = ['zh-CN', 'en-US'] as const
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

const SAVED_LOCALE_KEY = 'app-locale'

const messages = {
  'zh-CN': {
    tab: {
      explore: '探索',
      spin: '转盘',
      history: '记录',
      about: '关于',
    },
    explore: {
      within: '{km} 公里内',
      loading: '正在寻找附近餐厅…',
      error: '附近餐厅加载失败，请检查网络后重试。',
      retry: '重试',
      empty: '附近没有找到餐厅，试试更大的范围。',
      mapUnavailable: '地图不可用 - 未配置地图密钥',
    },
    spin: {
      title: '今天吃什么？',
      spin: '开始转动',
      spinning: '转动中…',
      noCuisines: '暂无可用菜系，请先加载附近餐厅。',
      resultSub: '命运已做出选择，用餐愉快！',
      dineIn: '到店吃',
      delivery: '点外卖',
      spinAgain: '再转一次',
    },
    history: {
      title: '转盘记录',
      loading: '正在加载记录…',
      error: '加载转盘记录失败，请重试。',
      retry: '重试',
      empty: '还没有转盘记录，去转一次吧！',
      finished: '仅展示最近 20 条记录',
    },
    about: {
      title: '关于我们',
      slogan: '今天吃什么？交给命运来决定。',
      version: '版本',
      contact: '联系我们',
      ideaTitle: '有好主意？',
      ideaText: '如果您有什么好的 idea，欢迎随时来信，如果我们采纳了您的建议，将会附送一张 $20 的 gift card。',
    },
  },
  'en-US': {
    tab: {
      explore: 'Explore',
      spin: 'Spin',
      history: 'History',
      about: 'About',
    },
    explore: {
      within: 'Within {km} km',
      loading: 'Finding nearby restaurants…',
      error: 'Failed to load nearby restaurants. Check your network and try again.',
      retry: 'Retry',
      empty: 'No restaurants found nearby. Try a larger radius.',
      mapUnavailable: 'Map unavailable - map key not configured',
    },
    spin: {
      title: "What's for today?",
      spin: 'Spin',
      spinning: 'Spinning…',
      noCuisines: 'No cuisines available yet. Load nearby restaurants first.',
      resultSub: 'Fate has spoken. Enjoy your meal!',
      dineIn: 'Dine in',
      delivery: 'Delivery',
      spinAgain: 'Spin again',
    },
    history: {
      title: 'Spin History',
      loading: 'Loading history…',
      error: 'Failed to load spin history. Please try again.',
      retry: 'Retry',
      empty: 'No spins yet. Go spin one!',
      finished: 'Showing the most recent 20 records',
    },
    about: {
      title: 'About Us',
      slogan: "What's for today? Let fate decide.",
      version: 'Version',
      contact: 'Contact Us',
      ideaTitle: 'Have a great idea?',
      ideaText: "Feel free to write to us anytime. If we adopt your suggestion, we'll send you a $20 gift card.",
    },
  },
}

function detectLocale(): SupportedLocale {
  const lang = (navigator.language || '').toLowerCase()
  return lang.startsWith('zh') ? 'zh-CN' : 'en-US'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: 'zh-CN',
  messages,
})

export async function initLocale() {
  try {
    const { value } = await Preferences.get({ key: SAVED_LOCALE_KEY })
    i18n.global.locale.value =
      value && (SUPPORTED_LOCALES as readonly string[]).includes(value)
        ? (value as SupportedLocale)
        : detectLocale()
  } catch {
    i18n.global.locale.value = detectLocale()
  }
}

export async function setLocale(locale: SupportedLocale) {
  i18n.global.locale.value = locale
  try {
    await Preferences.set({ key: SAVED_LOCALE_KEY, value: locale })
  } catch {
    // Storage unavailable (e.g. browser without Capacitor bridge) - locale still applies for this session.
  }
}

export function currentLocale(): SupportedLocale {
  return i18n.global.locale.value as SupportedLocale
}
