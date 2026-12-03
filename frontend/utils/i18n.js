"use client";

import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "../public/locales/en/translation.json";
import hi from "../public/locales/hi/translation.json";
import kn from "../public/locales/kn/translation.json";
import ta from "../public/locales/ta/translation.json";
import te from "../public/locales/te/translation.json";
import ml from "../public/locales/ml/translation.json";

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        hi: { translation: hi },
        kn: { translation: kn },
        ta: { translation: ta },
        te: { translation: te },
        ml: { translation: ml }
      },
      lng: typeof window !== "undefined" ? (localStorage.getItem("expensy_language") || "en") : "en",
      fallbackLng: "en",
      interpolation: {
        escapeValue: false
      },
      react: {
        useSuspense: false
      }
    });
}

export default i18n;
