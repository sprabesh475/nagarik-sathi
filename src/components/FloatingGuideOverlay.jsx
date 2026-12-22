import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { GuideCharacterCanvas } from './GuideCharacter3D';

/**
 * Choreographed Floating 3D Guide Overlay
 * ---------------------------------------
 * - Canvas wrapper is strictly `pointer-events-none` so it NEVER blocks UI clicks.
 * - Physically glides/jumps between left and right sides of the screen using Framer Motion.
 * - Collapses cleanly on narrow mobile viewports so buttons stay unobstructed.
 */
export default function FloatingGuideOverlay({
  visible,
  onHide,
  character = 'girl',
  side = 'right',
  animation = 'Idle',
  animationNonce = 0,
  followUpAnimation = 'Idle',
  message = '',
  badge = '',
  isCelebrating = false,
  isSpeaking = false,
  isMuted = false,
  onPlayVoice,
  onStopVoice,
  onToggleMute,
}) {
  const { t } = useLanguage();
  // Default minimized on very small phones (< 640px) so mobile screens remain super clean
  const [minimized, setMinimized] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  // Auto-expand briefly on desktop when a celebration or major message triggers
  useEffect(() => {
    if (isCelebrating && typeof window !== 'undefined' && window.innerWidth >= 640) {
      setMinimized(false);
    }
  }, [isCelebrating]);

  if (!visible) return null;

  const isGirl = character === 'girl';
  const guideName = isGirl ? t('guide.girlName') : t('guide.boyName');
  const guideRole = isGirl ? t('guide.girlRole') : t('guide.boyRole');
  const isLeft = side === 'left';

  // Angle the character slightly toward the center of the viewport
  const rotationY = isLeft ? 0.34 : -0.34;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className={`pointer-events-none fixed bottom-3 sm:bottom-5 z-40 flex flex-col ${
        isLeft ? 'left-3 sm:left-5 items-start' : 'right-3 sm:right-5 items-end'
      }`}
    >
      {minimized ? (
        /* Compact Mobile / Minimized Pill */
        <motion.div
          layout
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-nepal-blue/20 bg-white/95 backdrop-blur-md pl-2 pr-3 py-1.5 shadow-elevated"
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-sm ${
              isGirl
                ? 'bg-gradient-to-br from-nepal-crimson to-nepal-gold'
                : 'bg-gradient-to-br from-nepal-blue to-indigo-600'
            }`}
          >
            {guideName.slice(0, 1)}
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex items-center gap-1.5 text-xs font-bold text-nepal-blue hover:text-nepal-crimson transition-colors"
          >
            <span>{guideName}</span>
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={isSpeaking ? onStopVoice : onPlayVoice}
            aria-label={isSpeaking ? t('guide.stopVoice') : t('guide.playVoice')}
            className="rounded-full bg-nepal-blueSoft p-1.5 text-nepal-blue hover:bg-nepal-blue hover:text-white transition-colors"
          >
            {isSpeaking ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onHide}
            aria-label={t('guide.hideGuide')}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      ) : (
        <div
          className={`flex items-end gap-2 ${
            isLeft ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          {/* 3D Character Stage (strictly pointer-events-none) */}
          <motion.div
            key={`${character}-${side}`}
            initial={{ y: 26, scale: 0.85, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="pointer-events-none relative h-[185px] w-[138px] sm:h-[230px] sm:w-[172px] shrink-0 select-none"
          >
            {/* Subtle grounded glow halo */}
            <div
              className={`pointer-events-none absolute inset-x-3 bottom-2 h-8 rounded-full blur-xl opacity-55 ${
                isCelebrating
                  ? 'bg-gradient-to-r from-nepal-gold via-emerald-400 to-nepal-crimson'
                  : isGirl
                    ? 'bg-gradient-to-r from-nepal-crimson/40 to-nepal-gold/40'
                    : 'bg-gradient-to-r from-nepal-blue/40 to-sky-400/40'
              }`}
            />
            <GuideCharacterCanvas
              character={character}
              animation={animation}
              animationNonce={animationNonce}
              followUpAnimation={followUpAnimation}
              isSpeaking={isSpeaking}
              rotationY={rotationY}
              cameraPosition={[0, 0.56, 1.66]}
            />
          </motion.div>

          {/* Interactive Speech Bubble + Controls */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${character}-${message.slice(0, 28)}`}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              className={`pointer-events-auto relative mb-4 w-[248px] sm:w-[292px] rounded-2xl border p-3.5 shadow-elevated backdrop-blur-xl ${
                isCelebrating
                  ? 'border-emerald-300 bg-gradient-to-br from-emerald-50/95 via-white/95 to-nepal-goldSoft/95'
                  : 'border-white/90 bg-white/92'
              }`}
            >
              {/* Header row */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      isSpeaking
                        ? 'bg-emerald-500 animate-pulse'
                        : isGirl
                          ? 'bg-nepal-crimson'
                          : 'bg-nepal-blue'
                    }`}
                  />
                  <span className="text-xs font-extrabold text-nepal-blue truncate">
                    {guideName}
                  </span>
                  <span className="hidden sm:inline text-[10px] font-semibold text-slate-400 truncate">
                    • {badge || guideRole}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    title={t('guide.minimize')}
                    aria-label={t('guide.minimize')}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onHide}
                    title={t('guide.hideGuide')}
                    aria-label={t('guide.hideGuide')}
                    className="rounded-md p-1 text-slate-400 hover:bg-nepal-crimsonSoft hover:text-nepal-crimson transition-colors"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Speech text */}
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-700 font-medium line-clamp-4">
                {isCelebrating && (
                  <Sparkles className="inline h-3.5 w-3.5 mr-1 text-nepal-gold align-text-bottom" />
                )}
                {message}
              </p>

              {/* Audio & Guide Controls */}
              <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={isSpeaking ? onStopVoice : onPlayVoice}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    isSpeaking
                      ? 'bg-nepal-crimson text-white hover:bg-nepal-crimsonDark'
                      : 'bg-nepal-blueSoft text-nepal-blue hover:bg-nepal-blue hover:text-white'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <Square className="h-3 w-3" />
                      {t('guide.stopVoice')}
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      {t('guide.playVoice')}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    isMuted
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      {t('guide.unmuteVoice')}
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      {t('guide.muteVoice')}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
