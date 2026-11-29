import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import { initialApplicationLanguage, initializeLanguage } from "./language"
import { en } from "./locales/en"
import { zh } from "./locales/zh"

void i18n.use(initReactI18next).init({
  fallbackLng: "en",
  lng: initialApplicationLanguage(),
  interpolation: { escapeValue: false },
  resources: {
    en: { translation: en },
    zh: { translation: zh }
  }
})

initializeLanguage(i18n)

export default i18n
