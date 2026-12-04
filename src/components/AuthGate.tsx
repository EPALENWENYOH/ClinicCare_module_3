import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  Languages,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { useLanguage } from '../context/LanguageContext';
import { THEME_CLASSES } from '../theme';

export const AuthGate: React.FC = () => {
  const { signInWithGoogle, authError } = useFirebase();
  const { language, setLanguage, t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F5FF] dark:bg-[#080F1E] flex flex-col items-center justify-center p-4">
      <div className={`${THEME_CLASSES.card} max-w-md w-full p-6 sm:p-8 flex flex-col gap-5`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/1796328784098_d8aae61a.jpg"
              alt={t.brandTitle}
              className="w-10 h-10 rounded-[12px] object-cover border border-[#D6E4FF] dark:border-[#223866] bg-white shrink-0"
            />
            <div>
              <h1 className="font-display text-lg font-bold text-[#0B1B36] dark:text-white leading-tight">
                {t.brandTitle}
              </h1>
              <span className="text-xs text-[#526484] dark:text-[#9AB0D4]">
                {t.authSubtitle}
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label={t.langAriaLabel}
            className="inline-flex items-center p-1 rounded-[10px] bg-[#F5F8FF] dark:bg-[#17274A] border border-[#D6E4FF] dark:border-[#223866]"
          >
            <Languages
              className="w-3.5 h-3.5 text-[#526484] dark:text-[#9AB0D4] mx-1.5"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`min-h-[30px] px-2 rounded-[7px] text-xs font-semibold cursor-pointer ${
                language === 'en'
                  ? 'bg-[#1668DC] text-white'
                  : 'text-[#526484] dark:text-[#9AB0D4]'
              }`}
            >
              Eng
            </button>
            <button
              type="button"
              onClick={() => setLanguage('fr')}
              className={`min-h-[30px] px-2 rounded-[7px] text-xs font-semibold cursor-pointer ${
                language === 'fr'
                  ? 'bg-[#1668DC] text-white'
                  : 'text-[#526484] dark:text-[#9AB0D4]'
              }`}
            >
              Fre
            </button>
          </div>
        </div>

        <div className={`${THEME_CLASSES.subCard} p-4 flex flex-col gap-2.5 text-xs text-[#526484] dark:text-[#9AB0D4]`}>
          <div className="flex items-center gap-2 text-[#0B1B36] dark:text-white font-semibold">
            <Database className="w-4 h-4 text-[#1668DC] shrink-0" aria-hidden="true" />
            <span>{t.authPersistenceTitle}</span>
          </div>
          <p>{t.authPersistenceBody}</p>
          <div className="flex items-center gap-2 text-[#15803D] dark:text-[#6EE7B7] font-semibold pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.authSecurityHint}</span>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-[10px] bg-[#FFF1F0] dark:bg-[#3B1215]/80 border border-[#FF4D4F] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleSignIn}
          className={`${THEME_CLASSES.primaryButton} w-full cursor-pointer disabled:opacity-60`}
        >
          <LogIn className="w-4 h-4" aria-hidden="true" />
          <span>{submitting ? t.signingInBtn : t.signInGoogleBtn}</span>
        </button>
      </div>
    </div>
  );
};
