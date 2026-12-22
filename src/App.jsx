import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Database, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { translations } from './i18n/translations';
import { useChecklist } from './hooks/useChecklist';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  getErrorCodes,
  getLastCachedTimestamp,
  getServices,
  getWardBudget,
  isLiveBackendConfigured,
} from './services/api';
import {
  setVoiceMuted,
  speakGuide,
  stopVoice,
  subscribeVoice,
} from './services/voiceGuide';
import Navbar from './components/Navbar';
import WelcomeLanguageHero from './components/WelcomeLanguageHero';
import FloatingGuideOverlay from './components/FloatingGuideOverlay';
import ServiceFlowchart from './components/ServiceFlowchart';
import ErrorDecoderTab from './components/ErrorDecoderTab';
import WardBudgetTab from './components/WardBudgetTab';

function AppShell() {
  const { lang, setLang, t, bi } = useLanguage();
  const isOnline = useOnlineStatus();
  const { canInstall, promptInstall } = usePwaInstall();
  const checklist = useChecklist();

  // Show Welcome Hero at the top initially so judges immediately see both 3D characters + 3-language picker
  const [showWelcome, setShowWelcome] = useState(true);
  const [activeTab, setActiveTab] = useState('services');
  const [services, setServices] = useState([]);
  const [errorCodes, setErrorCodes] = useState([]);
  const [budgetData, setBudgetData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cachedAt, setCachedAt] = useState(() => getLastCachedTimestamp());

  // Voice synthesis + lip-sync subscription
  const [voiceState, setVoiceState] = useState({ isSpeaking: false, isMuted: false });
  useEffect(() => subscribeVoice(setVoiceState), []);

  // Choreographed 3D Floating Guide State
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideState, setGuideState] = useState({
    character: 'girl',
    side: 'right',
    animation: 'Wave',
    followUpAnimation: 'Idle',
    animationNonce: 1,
    message: '',
    badge: '',
    clipId: 'services_intro',
    isCelebrating: false,
  });

  const hopTimerRef = useRef(null);
  const clearHopTimer = () => {
    if (hopTimerRef.current) {
      clearTimeout(hopTimerRef.current);
      hopTimerRef.current = null;
    }
  };

  useEffect(() => () => clearHopTimer(), []);

  // Keep default guide intro message synced when language changes
  useEffect(() => {
    if (!guideState.message) {
      setGuideState((prev) => ({
        ...prev,
        message: t('guide.servicesIntroSpeech'),
      }));
    }
  }, [lang, guideState.message, t]);

  // Bootstrap offline-cached civic datasets
  useEffect(() => {
    let active = true;
    async function bootstrapData() {
      setLoading(true);
      try {
        const [svcRes, errRes, budRes] = await Promise.all([
          getServices(),
          getErrorCodes(),
          getWardBudget(),
        ]);
        if (!active) return;
        setServices(svcRes.data || []);
        setErrorCodes(errRes.data || []);
        setBudgetData(budRes.data || null);
        setCachedAt(getLastCachedTimestamp());
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrapData();
    return () => {
      active = false;
    };
  }, [isOnline]);

  /**
   * Choreographed Disappear -> Reposition -> Appear/Jump -> Point/Talking sequence
   */
  const choreographGuide = useCallback(
    ({
      character,
      side,
      entranceAnim = 'Jump',
      followUp = 'Point',
      message,
      badge = '',
      clipId = null,
      isCelebrating = false,
      autoSpeak = false,
      disappearFirst = false,
      speakLang = lang,
    }) => {
      clearHopTimer();

      const applyNext = () => {
        setGuideState((prev) => ({
          character,
          side,
          animation: entranceAnim,
          followUpAnimation: followUp,
          animationNonce: prev.animationNonce + 1,
          message,
          badge,
          clipId,
          isCelebrating,
        }));

        if (autoSpeak && message) {
          speakGuide({ clipId, text: message, lang: speakLang });
        }
      };

      if (disappearFirst) {
        setGuideState((prev) => ({
          ...prev,
          animation: 'Disappear',
          followUpAnimation: 'Idle',
          animationNonce: prev.animationNonce + 1,
        }));
        hopTimerRef.current = setTimeout(applyNext, 340);
      } else {
        applyNext();
      }
    },
    [lang]
  );

  // Enter workspace from Welcome Hero
  const handleEnterWorkspace = (chosenLang) => {
    const activeLang = chosenLang || lang;
    const dict = translations[activeLang] || translations.en;
    setShowWelcome(false);
    setActiveTab('services');
    setGuideVisible(true);
    choreographGuide({
      character: 'girl',
      side: 'right',
      entranceAnim: 'Appear',
      followUp: 'Idle',
      message: dict.guide.servicesIntroSpeech,
      badge: dict.guide.girlRole,
      clipId: 'services_intro',
      autoSpeak: false,
      speakLang: activeLang,
    });
  };

  // Switch top tabs with character leaps across opposite sides!
  const handleSelectTab = (tabId) => {
    setShowWelcome(false);
    setActiveTab(tabId);
    stopVoice();

    if (tabId === 'services') {
      choreographGuide({
        character: 'girl',
        side: 'right',
        entranceAnim: 'Jump',
        followUp: 'Idle',
        message: t('guide.servicesIntroSpeech'),
        badge: t('guide.girlRole'),
        clipId: 'services_intro',
        disappearFirst: guideState.character !== 'girl',
      });
    } else if (tabId === 'errors') {
      choreographGuide({
        character: 'boy',
        side: 'left',
        entranceAnim: 'Jump',
        followUp: 'Point',
        message: t('guide.errorsIntroSpeech'),
        badge: t('guide.boyRole'),
        clipId: 'errors_intro',
        disappearFirst: true,
      });
    } else if (tabId === 'budget') {
      choreographGuide({
        character: 'boy',
        side: 'right',
        entranceAnim: 'Jump',
        followUp: 'Point',
        message: t('guide.budgetIntroSpeech'),
        badge: t('guide.boyRole'),
        clipId: 'budget_intro',
        disappearFirst: true,
      });
    }
  };

  // Quick navbar 3-way language switch
  const handleQuickLangChange = (nextLang) => {
    setLang(nextLang);
    const dict = translations[nextLang] || translations.en;
    const msg =
      activeTab === 'errors'
        ? dict.guide.errorsIntroSpeech
        : activeTab === 'budget'
          ? dict.guide.budgetIntroSpeech
          : dict.guide.servicesIntroSpeech;

    setGuideState((prev) => ({
      ...prev,
      animation: 'Wave',
      followUpAnimation: 'Idle',
      animationNonce: prev.animationNonce + 1,
      message: msg,
      isCelebrating: false,
    }));
  };

  // Flowchart node click: Maya plays Disappear -> hops beside drawer (left) -> Appear -> Point + Talking!
  const handleFlowchartNodeSelected = (node, service) => {
    const stepText = `${bi(node.title)}. ${bi(node.description)}`;
    choreographGuide({
      character: 'girl',
      side: 'left',
      entranceAnim: 'Appear',
      followUp: 'Point',
      message: stepText,
      badge: `${t('services.stepLabel')} ${node.stepNumber}`,
      clipId: `step_${node.id}`,
      autoSpeak: !voiceState.isMuted,
      disappearFirst: guideState.side !== 'left' || guideState.character !== 'girl',
    });
  };

  const handleHearNode = (node) => {
    const stepText = `${bi(node.title)}. ${bi(node.description)}`;
    setGuideVisible(true);
    setGuideState((prev) => ({
      ...prev,
      character: 'girl',
      animation: 'Talking',
      followUpAnimation: 'Point',
      animationNonce: prev.animationNonce + 1,
      message: stepText,
      isCelebrating: false,
    }));
    speakGuide({ clipId: `step_${node.id}`, text: stepText, lang, force: true });
  };

  // Drawer closed: Maya hops back cleanly to bottom-right
  const handleDrawerClosed = () => {
    stopVoice();
    if (activeTab === 'services') {
      choreographGuide({
        character: 'girl',
        side: 'right',
        entranceAnim: 'Jump',
        followUp: 'Idle',
        message: t('guide.servicesIntroSpeech'),
        badge: t('guide.girlRole'),
        clipId: 'services_intro',
        disappearFirst: guideState.side === 'left',
      });
    }
  };

  // Document checklist completed -> Celebrate!
  const handleChecklistCelebrate = (isFullService) => {
    const congrats = isFullService
      ? t('guide.serviceCelebrateSpeech')
      : t('guide.stepCelebrateSpeech');
    choreographGuide({
      character: 'girl',
      side: guideState.side,
      entranceAnim: 'Celebrate',
      followUp: 'Idle',
      message: congrats,
      badge: isFullService ? t('services.readyBadge') : t('guide.girlRole'),
      clipId: isFullService ? 'service_complete' : 'step_complete',
      isCelebrating: true,
      autoSpeak: !voiceState.isMuted,
    });
  };

  // Error Decoder one-tap or AI explanation -> Aarav points & explains
  const handleErrorExplain = (text, codeTag) => {
    choreographGuide({
      character: 'boy',
      side: 'left',
      entranceAnim: 'Jump',
      followUp: 'Talking',
      message: text,
      badge: codeTag || t('guide.boyRole'),
      clipId: codeTag ? `error_${codeTag.toLowerCase()}` : null,
      autoSpeak: !voiceState.isMuted,
    });
  };

  // Ward Budget Q&A -> Aarav points & speaks summary
  const handleBudgetAnswer = (text) => {
    choreographGuide({
      character: 'boy',
      side: 'right',
      entranceAnim: 'Jump',
      followUp: 'Talking',
      message: text,
      badge: t('nav.budget'),
      autoSpeak: !voiceState.isMuted,
    });
  };

  const liveBackend = isLiveBackendConfigured();

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isOnline={isOnline}
        canInstall={canInstall}
        onInstall={promptInstall}
        showWelcome={showWelcome}
        onToggleWelcome={() => {
          stopVoice();
          setShowWelcome((prev) => !prev);
        }}
        guideVisible={guideVisible}
        onToggleGuide={() => setGuideVisible(true)}
        onQuickLangChange={handleQuickLangChange}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 sm:pb-16">
        {/* Welcome Language-Picker Hero with Dual 3D Characters */}
        <AnimatePresence mode="wait">
          {showWelcome && (
            <WelcomeLanguageHero
              key="welcome-hero"
              onEnterWorkspace={handleEnterWorkspace}
              onSpeak={speakGuide}
              isSpeaking={voiceState.isSpeaking}
            />
          )}
        </AnimatePresence>

        {/* Main Workspace Tabs */}
        {activeTab === 'services' && (
          <ServiceFlowchart
            services={services}
            loading={loading}
            checkedMap={checklist.checkedMap}
            toggleDoc={checklist.toggleDoc}
            setMultipleDocs={checklist.setMultipleDocs}
            resetServiceDocs={checklist.resetServiceDocs}
            getNodeProgress={checklist.getNodeProgress}
            getServiceProgress={checklist.getServiceProgress}
            onNodeSelected={handleFlowchartNodeSelected}
            onDrawerClosed={handleDrawerClosed}
            onChecklistCelebrate={handleChecklistCelebrate}
            onHearNode={handleHearNode}
          />
        )}

        {activeTab === 'errors' && (
          <ErrorDecoderTab
            errorCodes={errorCodes}
            loading={loading}
            onGuideExplain={handleErrorExplain}
          />
        )}

        {activeTab === 'budget' && (
          <WardBudgetTab
            budgetData={budgetData}
            loading={loading}
            onGuideAnswer={handleBudgetAnswer}
          />
        )}
      </main>

      {/* Living, Jumping, Lip-Syncing 3D Guide Overlay (hidden while Dual Hero is open) */}
      <AnimatePresence>
        {!showWelcome && guideVisible && (
          <FloatingGuideOverlay
            visible={guideVisible}
            onHide={() => {
              stopVoice();
              setGuideVisible(false);
            }}
            character={guideState.character}
            side={guideState.side}
            animation={guideState.animation}
            animationNonce={guideState.animationNonce}
            followUpAnimation={
              voiceState.isSpeaking ? 'Talking' : guideState.followUpAnimation
            }
            message={guideState.message || t('guide.servicesIntroSpeech')}
            badge={guideState.badge}
            isCelebrating={guideState.isCelebrating}
            isSpeaking={voiceState.isSpeaking}
            isMuted={voiceState.isMuted}
            onPlayVoice={() => {
              setGuideState((prev) => ({
                ...prev,
                animation: 'Talking',
                animationNonce: prev.animationNonce + 1,
              }));
              speakGuide({
                clipId: guideState.clipId,
                text: guideState.message || t('guide.servicesIntroSpeech'),
                lang,
                force: true,
              });
            }}
            onStopVoice={stopVoice}
            onToggleMute={() => setVoiceMuted(!voiceState.isMuted)}
          />
        )}
      </AnimatePresence>

      <footer className="mt-auto border-t border-ivory-300 bg-white/85 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <ShieldCheck className="h-4 w-4 text-nepal-blue shrink-0" />
            <span>{t('footer.disclaimer')}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 text-nepal-emerald" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-nepal-gold" />
              )}
              {isOnline ? t('status.onlineReady') : t('status.offlineBadge')}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 px-2.5 py-0.5 font-semibold text-slate-600">
              <Database className="h-3 w-3 text-nepal-blue" />
              {liveBackend ? t('status.liveApi') : t('status.mockMode')}
              {cachedAt ? ` • ${t('footer.cachedAt')}` : ''}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}
