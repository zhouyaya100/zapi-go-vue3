import { ref, computed } from 'vue'
import zh from './zh'
import en from './en'

const messages: Record<string, Record<string, string>> = { zh, en }
const STORAGE_KEY = 'lite_lang'

function getSavedLocale(): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved && messages[saved]) return saved
  return 'zh'
}

const currentLocale = ref(getSavedLocale())

export function useI18n() {
  const t = (key: string): string => {
    return messages[currentLocale.value]?.[key] || messages['en']?.[key] || key
  }

  const toggleLocale = () => {
    currentLocale.value = currentLocale.value === 'zh' ? 'en' : 'zh'
    localStorage.setItem(STORAGE_KEY, currentLocale.value)
  }

  const isZh = computed(() => currentLocale.value === 'zh')
  const isEn = computed(() => currentLocale.value === 'en')

  return { t, toggleLocale, isZh, isEn, currentLocale }
}
