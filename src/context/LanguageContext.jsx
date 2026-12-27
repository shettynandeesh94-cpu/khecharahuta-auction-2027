import { createContext, useContext, useState } from 'react'

const LanguageContext = createContext({
  lang: 'kn',
  isEn: false,
  setLang: () => {},
  tr: (kn) => kn,
})

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('auction_lang_2027') === 'en' ? 'en' : 'kn'
    } catch {
      return 'kn'
    }
  })

  const setLang = (next) => {
    const valid = next === 'en' ? 'en' : 'kn'
    setLangState(valid)
    try {
      localStorage.setItem('auction_lang_2027', valid)
    } catch {
      // ignore
    }
  }

  const tr = (kn, en) => (lang === 'en' ? en : kn)

  return (
    <LanguageContext.Provider value={{ lang, isEn: lang === 'en', setLang, tr }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  return useContext(LanguageContext)
}
