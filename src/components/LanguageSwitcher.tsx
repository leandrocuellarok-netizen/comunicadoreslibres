import { useEffect, useState } from 'react';

type TranslateWindow = Window & {
  googleTranslateElementInit?: () => void;
  google?: {
    translate?: {
      TranslateElement: new (options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean }, elementId: string) => unknown;
    };
  };
};

const LANGUAGES = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'zh-CN', label: '中文（简体）' },
];

export default function LanguageSwitcher() {
  const [language, setLanguage] = useState('es');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = window as TranslateWindow;
    const initialize = () => {
      if (!host.google?.translate?.TranslateElement) return;
      if (!document.querySelector('.goog-te-combo')) {
        new host.google.translate.TranslateElement(
          { pageLanguage: 'es', includedLanguages: 'en,zh-CN', autoDisplay: false },
          'google_translate_element',
        );
      }
      setReady(true);
    };

    host.googleTranslateElementInit = initialize;
    const existing = document.getElementById('google-translate-script');
    if (host.google?.translate?.TranslateElement) {
      initialize();
    } else if (!existing) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.head.appendChild(script);
    }

    return () => {
      if (host.googleTranslateElementInit === initialize) delete host.googleTranslateElementInit;
    };
  }, []);

  const changeLanguage = (nextLanguage: string) => {
    setLanguage(nextLanguage);
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (!combo) return;
    combo.value = nextLanguage === 'es' ? '' : nextLanguage;
    combo.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div className="language-switcher" aria-label="Idioma del sitio">
      <label htmlFor="site-language">IDIOMA</label>
      <select
        id="site-language"
        value={language}
        onChange={(event) => changeLanguage(event.target.value)}
        aria-label="Seleccionar idioma"
        title={ready ? 'Cambiar idioma' : 'Cargando traducción automática'}
      >
        {LANGUAGES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <span className="language-switcher-note">Traducción automática</span>
      <div id="google_translate_element" className="google-translate-hidden" aria-hidden="true" />
    </div>
  );
}
