import { createI18n } from 'vue-i18n'

const messages = {
  'zh-CN': {
    tab: {
      explore: '探索',
      spin: '转盘',
      history: '记录',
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
  },
}

export const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: 'zh-CN',
  messages,
})
