import { useId, type ReactNode } from 'react';
import { I18nContext, useMessages } from '../lib/i18n-context';
import { dictionaries, type Lang } from '../lib/i18n';

export function LanguageProvider({
  lang,
  children,
}: {
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <I18nContext.Provider value={dictionaries[lang]}>
      {children}
    </I18nContext.Provider>
  );
}

function FlagFr() {
  return (
    <svg viewBox="0 0 3 2" aria-hidden>
      <rect width="1" height="2" fill="#0055A4" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#EF4135" />
    </svg>
  );
}

function FlagGb() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 60 30" aria-hidden>
      <defs>
        <clipPath id={id}>
          <rect width="60" height="30" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

export function LanguageSwitch({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
  const m = useMessages();
  return (
    <div className="lang-switch" role="group" aria-label={m.langGroup}>
      <button
        type="button"
        data-tab="chrome:lang-fr"
        aria-pressed={lang === 'fr'}
        onClick={() => onChange('fr')}
      >
        <FlagFr />
        {m.langFr}
      </button>
      <button
        type="button"
        data-tab="chrome:lang-en"
        aria-pressed={lang === 'en'}
        onClick={() => onChange('en')}
      >
        <FlagGb />
        {m.langEn}
      </button>
    </div>
  );
}
