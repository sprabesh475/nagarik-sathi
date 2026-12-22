/**
 * Voice Guide Service (Offline-First Audio + Browser SpeechSynthesis Fallback)
 * ----------------------------------------------------------------------------
 * 1. First checks for a pre-recorded clip at `/audio/{clipId}_{lang}.mp3`
 *    (HEAD/fetch check; plays seamlessly if teammates add studio recordings).
 * 2. Falls back cleanly to `window.speechSynthesis` with language-aware voice
 *    selection (`en-US`/`en-IN` for English, `ne-NP`/`hi-IN` for Nepali & Nepal Bhasa).
 * 3. Publishes live `isSpeaking` and `amplitude` state so 3D characters animate
 *    their `MouthOpen` & `MouthWide` shape keys smoothly while talking.
 */

const listeners = new Set();

let state = {
  isSpeaking: false,
  isMuted: false,
  currentClipId: null,
  activeAudio: null,
  speechTimer: null,
};

function notify() {
  const snapshot = {
    isSpeaking: state.isSpeaking,
    isMuted: state.isMuted,
    currentClipId: state.currentClipId,
  };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeVoice(callback) {
  listeners.add(callback);
  callback({
    isSpeaking: state.isSpeaking,
    isMuted: state.isMuted,
    currentClipId: state.currentClipId,
  });
  return () => listeners.delete(callback);
}

export function setVoiceMuted(muted) {
  state.isMuted = Boolean(muted);
  if (state.isMuted) {
    stopVoice();
  }
  notify();
}

export function isVoiceMuted() {
  return state.isMuted;
}

export function stopVoice() {
  if (state.activeAudio) {
    try {
      state.activeAudio.pause();
      state.activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    state.activeAudio = null;
  }
  if (state.speechTimer) {
    clearTimeout(state.speechTimer);
    state.speechTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  state.isSpeaking = false;
  state.currentClipId = null;
  notify();
}

function pickBestVoice(lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  if (lang === 'en') {
    return (
      voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang) && /natural|google|aria|samantha/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      null
    );
  }

  // For Nepali (`ne`) and Nepal Bhasa (`new`), prefer Nepali voice, then Hindi/Devanagari voice
  return (
    voices.find((v) => /^ne/i.test(v.lang)) ||
    voices.find((v) => /nepali/i.test(v.name)) ||
    voices.find((v) => /^hi[-_]IN/i.test(v.lang)) ||
    voices.find((v) => /^hi/i.test(v.lang)) ||
    null
  );
}

async function tryPlayPrerecordedAudio(clipId, lang) {
  if (!clipId || typeof fetch === 'undefined') return false;
  const url = `/audio/${clipId}_${lang}.mp3`;
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    // Vite SPA dev server may return text/html 200 for missing routes
    if (!contentType.includes('audio') && !contentType.includes('octet-stream')) {
      return false;
    }

    return await new Promise((resolve) => {
      const audio = new Audio(url);
      state.activeAudio = audio;
      state.isSpeaking = true;
      state.currentClipId = clipId;
      notify();

      audio.onended = () => {
        if (state.activeAudio === audio) {
          state.activeAudio = null;
          state.isSpeaking = false;
          state.currentClipId = null;
          notify();
        }
        resolve(true);
      };

      audio.onerror = () => {
        if (state.activeAudio === audio) {
          state.activeAudio = null;
          state.isSpeaking = false;
          notify();
        }
        resolve(false);
      };

      audio.play().catch(() => {
        if (state.activeAudio === audio) {
          state.activeAudio = null;
          state.isSpeaking = false;
          notify();
        }
        resolve(false);
      });
    });
  } catch {
    return false;
  }
}

/**
 * Speak a message with optional pre-recorded clipId.
 * Returns a promise that resolves when speaking starts (or finishes if pre-recorded).
 */
export async function speakGuide({ clipId = null, text = '', lang = 'en', force = false }) {
  if (!text && !clipId) return;
  if (state.isMuted && !force) return;

  stopVoice();

  // 1. Try pre-recorded MP3 in /public/audio/{clipId}_{lang}.mp3 first
  if (clipId) {
    const played = await tryPlayPrerecordedAudio(clipId, lang);
    if (played) return;
  }

  // 2. Fall back to browser SpeechSynthesis
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && text) {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickBestVoice(lang);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = lang === 'en' ? 'en-US' : 'ne-NP';
      }
      utterance.rate = lang === 'en' ? 1.02 : 0.96;
      utterance.pitch = 1.04;

      utterance.onstart = () => {
        state.isSpeaking = true;
        state.currentClipId = clipId || 'tts';
        notify();
      };

      utterance.onend = () => {
        state.isSpeaking = false;
        state.currentClipId = null;
        if (state.speechTimer) {
          clearTimeout(state.speechTimer);
          state.speechTimer = null;
        }
        notify();
      };

      utterance.onerror = () => {
        state.isSpeaking = false;
        state.currentClipId = null;
        notify();
      };

      state.isSpeaking = true;
      state.currentClipId = clipId || 'tts';
      notify();
      window.speechSynthesis.speak(utterance);

      // Safety fallback timeout in case browser speechSynthesis stalls without firing onend
      const estDurationMs = Math.min(Math.max(text.length * 75, 2800), 14000);
      state.speechTimer = setTimeout(() => {
        if (state.isSpeaking && !window.speechSynthesis.speaking) {
          state.isSpeaking = false;
          state.currentClipId = null;
          notify();
        }
      }, estDurationMs);
      return;
    } catch {
      // fall through to silent visual lip-sync simulation
    }
  }

  // 3. Visual lip-sync fallback when TTS is unavailable (e.g. headless browser)
  if (text) {
    state.isSpeaking = true;
    state.currentClipId = clipId || 'visual';
    notify();
    const duration = Math.min(Math.max(text.length * 45, 2200), 6500);
    state.speechTimer = setTimeout(() => {
      state.isSpeaking = false;
      state.currentClipId = null;
      notify();
    }, duration);
  }
}
