'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Languages, Check, ChevronDown, Loader2 } from 'lucide-react';

export type SupportedLang = 'en' | 'gu' | 'hi';

const LANG_OPTIONS: Array<{
  code: SupportedLang;
  nativeLabel: string;
  englishLabel: string;
  shortBadge: string;
}> = [
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', shortBadge: 'ગુજરાતી' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', shortBadge: 'हिन्दी' },
  { code: 'en', nativeLabel: 'English', englishLabel: 'Original', shortBadge: 'EN' },
];

const STORAGE_KEY = 'superclinic_lang';
const LANG_CHANGE_EVENT = 'superclinic-language-change';

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            includedLanguages: string;
            autoDisplay?: boolean;
          },
          elementId: string
        ) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
    __superclinicDomPatchApplied?: boolean;
  }
}

/**
 * Prevents React 18 reconciliation crashes when Google Translate wraps text nodes in <font> elements.
 */
function installGoogleTranslateDomPatch() {
  if (typeof window === 'undefined' || window.__superclinicDomPatchApplied) return;
  window.__superclinicDomPatchApplied = true;

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

function setGoogTransCookie(lang: SupportedLang) {
  if (typeof document === 'undefined') return;
  const value = `/en/${lang}`;
  if (lang === 'en') {
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = `googtrans=${value}; path=/`;
    const host = window.location.hostname;
    if (host.includes('.')) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${host}`;
    }
    return;
  }
  document.cookie = `googtrans=${value}; path=/`;
  const host = window.location.hostname;
  if (host.includes('.')) {
    document.cookie = `googtrans=${value}; path=/; domain=.${host}`;
  }
}

function getStoredLang(): SupportedLang {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'gu' || saved === 'hi' || saved === 'en') return saved;
  const match = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/(gu|hi)/);
  if (match && (match[1] === 'gu' || match[1] === 'hi')) return match[1];
  return 'en';
}

function applyComboTranslation(lang: SupportedLang): boolean {
  if (typeof document === 'undefined') return false;
  if (lang === 'en') {
    const bannerFrame = document.querySelector<HTMLIFrameElement>(
      'iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd'
    );
    const restoreBtn = bannerFrame?.contentDocument?.querySelector<HTMLElement>(
      'button[id*="restore"], a[id*="restore"]'
    );
    if (restoreBtn) {
      restoreBtn.click();
      return true;
    }
    return false;
  }

  const combo = document.querySelector<HTMLSelectElement>('select.goog-te-combo');
  if (!combo) return false;

  if (combo.value !== lang) {
    combo.value = lang;
    combo.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    // Re-trigger on newly mounted client routes
    combo.dispatchEvent(new Event('change', { bubbles: true }));
  }
  return true;
}

/**
 * Loads Google Translate Website Translator once globally and preserves selection across routes.
 */
export function GoogleTranslateScript() {
  const pathname = usePathname();

  useEffect(() => {
    installGoogleTranslateDomPatch();

    const initTranslate = () => {
      const TranslateElement = window.google?.translate?.TranslateElement;
      const container = document.getElementById('google_translate_element');
      if (!TranslateElement || !container || container.childElementCount > 0) return;

      new TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,gu,hi',
          autoDisplay: false,
        },
        'google_translate_element'
      );

      const initialLang = getStoredLang();
      if (initialLang !== 'en') {
        setTimeout(() => applyComboTranslation(initialLang), 250);
      }
    };

    window.googleTranslateElementInit = initTranslate;

    if (window.google?.translate?.TranslateElement) {
      initTranslate();
    } else if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  // Re-apply active regional translation after Next.js client route navigation & portal tab/modal switches
  useEffect(() => {
    const activeLang = getStoredLang();
    if (activeLang === 'en') return;

    const timer1 = setTimeout(() => applyComboTranslation(activeLang), 280);
    const timer2 = setTimeout(() => applyComboTranslation(activeLang), 900);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [pathname]);

  useEffect(() => {
    let clickTimer: number | null = null;
    const handlePortalInteraction = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest('.notranslate')) return;
      const activeLang = getStoredLang();
      if (activeLang === 'en') return;

      if (clickTimer) window.clearTimeout(clickTimer);
      clickTimer = window.setTimeout(() => {
        applyComboTranslation(activeLang);
      }, 220);
    };

    document.addEventListener('click', handlePortalInteraction, true);
    return () => {
      document.removeEventListener('click', handlePortalInteraction, true);
      if (clickTimer) window.clearTimeout(clickTimer);
    };
  }, []);

  return (
    <div
      id="google_translate_element"
      className="fixed -left-[9999px] top-0 w-px h-px overflow-hidden opacity-0 pointer-events-none notranslate"
      aria-hidden="true"
    />
  );
}

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  menuAlign?: 'right' | 'left-on-mobile';
}

export default function LanguageSwitcher({
  variant = 'light',
  compact = false,
  menuAlign = 'right',
}: LanguageSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState<SupportedLang>('en');
  const [translating, setTranslating] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentLang(getStoredLang());

    const syncListener = (e: Event) => {
      const custom = e as CustomEvent<SupportedLang>;
      if (custom.detail) setCurrentLang(custom.detail);
    };
    window.addEventListener(LANG_CHANGE_EVENT, syncListener);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, syncListener);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectLanguage = (lang: SupportedLang) => {
    const previousLang = currentLang;
    setStatusNote(null);
    if (lang === previousLang) {
      setOpen(false);
      return;
    }

    setCurrentLang(lang);
    window.localStorage.setItem(STORAGE_KEY, lang);
    setGoogTransCookie(lang);
    window.dispatchEvent(new CustomEvent<SupportedLang>(LANG_CHANGE_EVENT, { detail: lang }));

    // Prevent double-translation drift when switching directly between Gujarati <-> Hindi
    if (previousLang !== 'en' && lang !== 'en') {
      setOpen(false);
      window.location.reload();
      return;
    }

    if (applyComboTranslation(lang)) {
      setOpen(false);
      return;
    }

    if (lang === 'en') {
      setOpen(false);
      window.location.reload();
      return;
    }

    // Retry briefly if the Google Translate script is still initializing
    setTranslating(true);
    let attempts = 0;
    const poll = window.setInterval(() => {
      attempts += 1;
      if (applyComboTranslation(lang)) {
        window.clearInterval(poll);
        setTranslating(false);
        setOpen(false);
      } else if (attempts >= 15) {
        window.clearInterval(poll);
        setTranslating(false);
        setStatusNote('Reloading or translator blocked by browser.');
        window.location.reload();
      }
    }, 200);
  };

  const activeOption = LANG_OPTIONS.find((opt) => opt.code === currentLang) ?? LANG_OPTIONS[2];

  const buttonClasses =
    variant === 'dark'
      ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
      : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-sm';

  return (
    <div ref={menuRef} className="relative notranslate" translate="no">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Translate website to Gujarati, Hindi, or English"
        title="Translate website (English / ગુજરાતી / हिन्दी)"
        className={`flex items-center gap-1.5 rounded-xl border font-bold transition whitespace-nowrap ${buttonClasses} ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
        }`}
      >
        {translating ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500 shrink-0" />
        ) : (
          <Languages className={`w-3.5 h-3.5 shrink-0 ${variant === 'dark' ? 'text-teal-400' : 'text-teal-600'}`} />
        )}
        <span>
          {currentLang === 'en'
            ? compact
              ? 'ગુજ / हिं'
              : 'ગુજ / हिं'
            : activeOption.shortBadge}
        </span>
        <ChevronDown className={`w-3 h-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select Language"
          className={`absolute ${
            menuAlign === 'left-on-mobile' ? 'left-0 sm:left-auto sm:right-0' : 'right-0'
          } mt-2 w-52 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-[100] text-slate-800`}
        >
          <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
            Auto-Translate Page
          </div>
          {LANG_OPTIONS.map((option) => {
            const isSelected = currentLang === option.code;
            return (
              <button
                key={option.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelectLanguage(option.code)}
                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between text-xs transition ${
                  isSelected
                    ? 'bg-teal-50 text-teal-800 font-bold'
                    : 'hover:bg-slate-50 text-slate-700 font-medium'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-sm leading-tight">{option.nativeLabel}</span>
                  <span className="text-[11px] text-slate-400">{option.englishLabel}</span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-teal-600 shrink-0" />}
              </button>
            );
          })}
          {statusNote && (
            <div className="px-3.5 py-1.5 text-[10px] text-amber-600 border-t border-slate-100">
              {statusNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
