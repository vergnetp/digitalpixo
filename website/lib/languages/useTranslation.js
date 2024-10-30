"use client";
import { createContext, useContext, useState } from "react";
import translations from "../../config/translations.json";

const TranslationContext = createContext();

export const TranslationProvider = ({ children }) => {
  const [language, setLanguage] = useState("English"); // Default language

  const t = (key, lang = null) => {
    if (!key) return null;
    if (!lang) lang = language;
    if (translations[key] && translations[key][lang]) {
      return translations[key][lang];
    } else {
      //console.warn(
      //  `Translation not found for key: ${key} and language: ${lang}`
      //);
      return key; // Fallback to key if translation not found
    }
  };

  return (
    <TranslationContext.Provider value={{ t, language, setLanguage }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => useContext(TranslationContext);
