import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Globe2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../i18n/translations';
import { DualGuideHeroCanvas } from './GuideCharacter3D';

const LANG_OPTIONS = [
  {
    code: 'en',
    accentBorder: 'hover:border-nepal-blue/60',
    activeRing: 'border-nepal-blue bg-nepal-blueSoft/70 ring-4 ring-nepal-blue/15',
    pill: 'bg-nepal-blue text-white',
    dot: 'bg-nepal-blue',
  },
  {
    code: 'ne',
    accentBorder: 'hover:border-nepal-crimson/60',
    activeRing: 'border-nepal-crimson bg-nepal-crimsonSoft/80 ring-4 ring-nepal-crimson/15',
    pill: 'bg-nepal-crimson text-white',
    dot: 'bg-nepal-crimson',
  },
  {
    code: 'new',
    accentBorder: 'hover:border-nepal-gold/70',
    activeRing: 'border-nepal-gold bg-nepal-goldSoft/90 ring-4 ring-nepal-gold/20',
    pill: 'bg-nepal-gold text-white',
    dot: 'bg-nepal-gold',
  },
];

export default function WelcomeLanguageHero({
  onEnterWorkspace,
  onSpeak,
  isSpeaking,
}) {
  const { lang, setLang, t } = useLanguage();
  const [heroAnim, setHeroAnim] = useState('Wave');
  const [animNonce, setAnimNonce] = useState(1);
  const [pickedLang, setPickedLang] = useState(null);
  const transitionTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const handleSelectLanguage = (code) => {
    setLang(code);
    setPickedLang(code);
    setHeroAnim('Celebrate');
    setAnimNonce((n) => n + 1);

    const nextDict = translations[code] || translations.en;
    onSpeak({
      clipId: 'lang_selected',
      text: nextDict.guide.langSelectedSpeech,
      lang: code,
    });

    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => {
      onEnterWorkspace(code);
    }, 1350);
  };

  const handleHearGreeting = () => {
    setHeroAnim('Wave');
    setAnimNonce((n) => n + 1);
    onSpeak({
      clipId: 'welcome',
      text: t('guide.welcomeSpeech'),
      lang,
      force: true,
    });
  };

  const cards = t('welcome.cards') || {};
  const highlights = t('welcome.highlights') || [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, scale: 0.98 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-3xl border border-ivory-300/90 bg-white/85 backdrop-blur-xl shadow-elevated mb-8"
    >
      {/* Ambient Civic Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-nepal-crimson/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-nepal-blue/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/3 h-56 w-56 -translate-y-1/2 rounded-full bg-nepal-gold/10 blur-3xl" />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center p-5 sm:p-8 lg:p-10">
        {/* Left: Dual 3D Character Stage (Maya & Aarav side-by-side) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full h-[270px] sm:h-[330px] lg:h-[370px] rounded-2xl border border-ivory-200 bg-gradient-to-b from-nepal-blueSoft/70 via-ivory-50/90 to-nepal-goldSoft/60 overflow-hidden shadow-inner">
            {/* Subtle architectural arch motif */}
            <div className="pointer-events-none absolute inset-x-10 top-6 bottom-0 rounded-t-full border border-nepal-gold/20 bg-gradient-to-b from-white/50 to-transparent" />

            <DualGuideHeroCanvas
              girlAnimation={heroAnim}
              boyAnimation={heroAnim}
              animationNonce={animNonce}
              isSpeaking={isSpeaking}
            />

            {/* Character Name Badges */}
            <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between">
              <span className="rounded-full bg-white/90 backdrop-blur px-3 py-1 text-xs font-extrabold text-nepal-crimson shadow-sm border border-nepal-crimson/15">
                {t('guide.girlName')} • {t('guide.girlRole')}
              </span>
              <span className="rounded-full bg-white/90 backdrop-blur px-3 py-1 text-xs font-extrabold text-nepal-blue shadow-sm border border-nepal-blue/15">
                {t('guide.boyName')} • {t('guide.boyRole')}
              </span>
            </div>

            {/* Hear Greeting Button */}
            <button
              type="button"
              onClick={handleHearGreeting}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 backdrop-blur px-3 py-1.5 text-xs font-bold text-nepal-blue shadow-sm hover:bg-nepal-blue hover:text-white transition-colors"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{t('greeting')}</span>
            </button>
          </div>
        </div>

        {/* Right: 3-Language Picker Cards */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-nepal-crimson/20 bg-nepal-crimsonSoft px-3.5 py-1 text-xs font-bold text-nepal-crimson">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('welcome.eyebrow')}</span>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-nepal-blue leading-tight">
              {t('welcome.title')}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {t('welcome.subtitle')}
            </p>
          </div>

          {/* 3 Large Inviting Language Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {LANG_OPTIONS.map((opt) => {
              const card = cards[opt.code] || {};
              const isSelected = lang === opt.code;
              const isJustPicked = pickedLang === opt.code;

              return (
                <motion.button
                  key={opt.code}
                  type="button"
                  whileHover={{ y: -4, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectLanguage(opt.code)}
                  className={`group relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${
                    isSelected
                      ? opt.activeRing
                      : `border-ivory-300 bg-white/95 shadow-civic ${opt.accentBorder}`
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isSelected ? opt.pill : 'bg-ivory-200 text-slate-700'
                        }`}
                      >
                        {card.badge}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-nepal-emerald shrink-0" />
                      )}
                    </div>

                    <p className="text-xl font-extrabold text-slate-900 leading-snug">
                      {card.native}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600 leading-relaxed">
                      {card.greeting}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-xs font-bold text-nepal-blue">
                    <span>{card.name}</span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform ${
                        isJustPicked ? 'translate-x-1 text-nepal-crimson' : 'group-hover:translate-x-1'
                      }`}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Feature Highlights + Direct Enter Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {Array.isArray(highlights) &&
                highlights.map((hl) => (
                  <span
                    key={hl}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    <Globe2 className="h-3 w-3 text-nepal-crimson" />
                    {hl}
                  </span>
                ))}
            </div>

            <button
              type="button"
              onClick={() => onEnterWorkspace(lang)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-nepal-blue to-nepal-blueDark px-5 py-2.5 text-sm font-bold text-white shadow-civic hover:shadow-glowNavy transition-all shrink-0"
            >
              <span>{t('welcome.continueBtn')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
