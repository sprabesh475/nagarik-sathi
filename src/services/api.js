/**
 * Teammate-Ready API Layer for Nagarik Sathi (v2 — Trilingual EN / नेपाली / नेपाल भाषा)
 * ------------------------------------------------------------------------------------
 * Reads VITE_API_BASE_URL from `.env`.
 * - When VITE_API_BASE_URL is configured and online, fetches from the real backend.
 * - When VITE_API_BASE_URL is blank, or when offline / network fails, seamlessly falls
 *   back to cached localStorage data and bundled mock JSON files in `src/data/`.
 * - Every successful response is cached in localStorage so the PWA works 100% offline.
 */

import mockServices from '../data/services.json';
import mockErrorCodes from '../data/errorCodes.json';
import mockWardBudget from '../data/wardBudget.json';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

const CACHE_KEYS = {
  services: 'nagarik_sathi_cache_services_v2',
  errors: 'nagarik_sathi_cache_errors_v2',
  budget: 'nagarik_sathi_cache_budget_v2',
  meta: 'nagarik_sathi_cache_meta_v2',
};

export function isLiveBackendConfigured() {
  return Boolean(API_BASE_URL);
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    localStorage.setItem(
      CACHE_KEYS.meta,
      JSON.stringify({ updatedAt: new Date().toISOString() })
    );
  } catch {
    // ignore storage quota issues
  }
}

export function getLastCachedTimestamp() {
  const meta = readCache(CACHE_KEYS.meta);
  return meta?.updatedAt || null;
}

async function fetchWithFallback({ endpoint, cacheKey, fallbackData }) {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (API_BASE_URL && isOnline) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      writeCache(cacheKey, data);
      return { data, source: 'live' };
    } catch (err) {
      console.warn(`[NagarikSathi API] Falling back to offline cache for ${endpoint}:`, err.message);
    }
  }

  const cached = readCache(cacheKey);
  if (cached) {
    return { data: cached, source: 'cache' };
  }

  writeCache(cacheKey, fallbackData);
  return { data: fallbackData, source: 'mock' };
}

export async function getServices() {
  return fetchWithFallback({
    endpoint: '/api/services',
    cacheKey: CACHE_KEYS.services,
    fallbackData: mockServices,
  });
}

export async function getErrorCodes() {
  return fetchWithFallback({
    endpoint: '/api/errors',
    cacheKey: CACHE_KEYS.errors,
    fallbackData: mockErrorCodes,
  });
}

export async function getWardBudget() {
  return fetchWithFallback({
    endpoint: '/api/budget',
    cacheKey: CACHE_KEYS.budget,
    fallbackData: mockWardBudget,
  });
}

function pickLang(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.ne || obj.en || '';
}

/**
 * POST /api/rag/errors
 * Teammate RAG endpoint hook for Error Decoder "Ask AI"
 */
export async function askErrorAssistant(query, lang = 'en') {
  const trimmed = (query || '').trim();
  if (!trimmed) return null;

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (API_BASE_URL && isOnline) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/rag/errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, lang }),
      });
      if (res.ok) {
        const payload = await res.json();
        return { ...payload, mode: 'live' };
      }
    } catch (err) {
      console.warn('[NagarikSathi API] Error RAG endpoint unreachable, using local fallback:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 340));

  const errors = readCache(CACHE_KEYS.errors) || mockErrorCodes;
  const q = trimmed.toLowerCase();

  let best = null;
  let bestScore = 0;

  for (const item of errors) {
    let score = 0;
    if (q.includes(item.code.toLowerCase())) score += 10;
    if (q.includes(item.portal.toLowerCase())) score += 3;
    for (const kw of item.keywords || []) {
      if (q.includes(kw.toLowerCase())) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best && bestScore > 0) {
    const title = pickLang(best.title, lang);
    const meaning = pickLang(best.meaning, lang);
    const fixes = best.fixes.map((f, i) => `${i + 1}. ${pickLang(f, lang)}`).join('\n');
    const helpline = pickLang(best.helpline, lang);

    const answer =
      lang === 'new'
        ? `ज्वःलाःगु त्रुटि: ${best.code} — ${title}\n\nकारण: ${meaning}\n\nभिंकेगु उपाय:\n${fixes}\n\nहेल्पलाइन: ${helpline}`
        : lang === 'ne'
          ? `सम्भावित त्रुटि: ${best.code} — ${title}\n\nकारण: ${meaning}\n\nसमाधान:\n${fixes}\n\nहेल्पलाइन: ${helpline}`
          : `Likely match: ${best.code} — ${title}\n\nWhy this happens: ${meaning}\n\nRecommended Steps:\n${fixes}\n\nHelpline: ${helpline}`;

    return {
      mode: 'mock',
      matchedCode: best.code,
      source: `${best.portal} (${best.code})`,
      answer,
      spokenSummary:
        lang === 'new'
          ? `${best.code} त्रुटि लुत — ${title}। ${meaning}`
          : lang === 'ne'
            ? `${best.code} त्रुटि भेटियो — ${title}। ${meaning}`
            : `Found ${best.code}: ${title}. ${meaning}`,
    };
  }

  const fallbackAnswer =
    lang === 'new'
      ? `छिगु न्ह्यसः "${trimmed}" या निंतिं ठ्याक्क ज्वःलाःगु त्रुटि कोड मलुत।\n१. पोर्टल स्क्रिनय् खनेदुगु कोड (दसु: DOP-403-NID, DOTM-502-BIOMETRIC, NAGARIK-409-SIM) मालादिसँ।\n२. नागरिक एप हेल्पलाइन ११०१ य् स्वापू तयादिसँ।`
      : lang === 'ne'
        ? `तपाईंको प्रश्न "${trimmed}" का लागि ठ्याक्कै मिल्दो त्रुटि कोड भेटिएन।\n१. पोर्टलमा देखिएको कोड (जस्तै DOP-403-NID, DOTM-502-BIOMETRIC, NAGARIK-409-SIM) खोज्नुहोस्।\n२. नागरिक एप हेल्पलाइन ११०१ मा सम्पर्क गर्नुहोस्।`
        : `No exact error code matched "${trimmed}" in offline mock data.\n1. Check your portal screen for an error tag (like DOP-403-NID, DOTM-502-BIOMETRIC, or NAGARIK-409-SIM).\n2. Verify SIM ownership (*922# NTC / *9966# Ncell) or call Nagarik App toll-free 1101.`;

  return {
    mode: 'mock',
    matchedCode: null,
    source:
      lang === 'new'
        ? 'स्थानीय नागरिक ज्ञान आधार (अफलाइन)'
        : lang === 'ne'
          ? 'स्थानीय नागरिक ज्ञान आधार (अफलाइन)'
          : 'Local Civic Knowledge Base (Offline)',
    answer: fallbackAnswer,
    spokenSummary: fallbackAnswer,
  };
}

/**
 * POST /api/rag/budget
 * Teammate RAG endpoint hook for Ward Budget Q&A
 */
export async function askBudgetAssistant(query, lang = 'en', filters = {}) {
  const trimmed = (query || '').trim();
  if (!trimmed) return null;

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (API_BASE_URL && isOnline) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/rag/budget`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, lang, filters }),
      });
      if (res.ok) {
        const payload = await res.json();
        return { ...payload, mode: 'live' };
      }
    } catch (err) {
      console.warn('[NagarikSathi API] Budget RAG endpoint unreachable, using local fallback:', err.message);
    }
  }

  await new Promise((r) => setTimeout(r, 320));

  const budgetData = readCache(CACHE_KEYS.budget) || mockWardBudget;
  const items = budgetData.items || [];
  const q = trimmed.toLowerCase();

  const wardMatchers = [
    { id: 'ward-10', keys: ['10', '१०', 'baneshwor', 'बानेश्वर'] },
    { id: 'ward-16', keys: ['16', '१६', 'balaju', 'बालाजु'] },
    { id: 'ward-3', keys: ['ward 3', 'वडा ३', 'maharajgunj', 'महाराजगञ्ज'] },
    { id: 'ward-22', keys: ['22', '२२', 'new road', 'न्यूरोड', 'न्हूसतक'] },
  ];

  const categoryMatchers = [
    { id: 'infrastructure', keys: ['road', 'infrastructure', 'सडक', 'सतक', 'पूर्वाधार', 'bridge', 'पुल'] },
    { id: 'water', keys: ['water', 'drain', 'hiti', 'खानेपानी', 'लः', 'ढल', 'ढुङ्गेधारा', 'लोहंहिति'] },
    { id: 'education', keys: ['school', 'education', 'steam', 'शिक्षा', 'विद्यालय', 'ब्वनेकुथि'] },
    { id: 'health', keys: ['health', 'clinic', 'hospital', 'स्वास्थ्य', 'उसाँय्', 'औषधि'] },
    { id: 'digital', keys: ['digital', 'wifi', 'qr', 'डिजिटल', 'वाइफाइ'] },
  ];

  const matchedWard = wardMatchers.find((w) => w.keys.some((k) => q.includes(k)));
  const matchedCat = categoryMatchers.find((c) => c.keys.some((k) => q.includes(k)));
  const askingCompleted =
    q.includes('complete') ||
    q.includes('done') ||
    q.includes('सम्पन्न') ||
    q.includes('क्वचा') ||
    q.includes('पूरा');

  let subset = items;
  if (matchedWard) subset = subset.filter((i) => i.wardId === matchedWard.id);
  if (matchedCat) subset = subset.filter((i) => i.categoryId === matchedCat.id);
  if (askingCompleted) subset = subset.filter((i) => i.status === 'completed');

  if (subset.length === 0) subset = items;

  const totalAlloc = subset.reduce((s, i) => s + i.allocatedNpr, 0);
  const totalSpent = subset.reduce((s, i) => s + i.spentNpr, 0);
  const pct = totalAlloc ? Math.round((totalSpent / totalAlloc) * 100) : 0;

  const fmt = (n) => {
    const cr = (n / 10000000).toFixed(2);
    return lang === 'en' ? `NPR ${cr} Cr` : `रु. ${cr} करोड`;
  };

  const lines = subset
    .slice(0, 4)
    .map((item) => {
      const title = pickLang(item.title, lang);
      const ward = pickLang(item.wardName, lang);
      const p = Math.round((item.spentNpr / item.allocatedNpr) * 100);
      return `• ${title} (${ward}) — ${fmt(item.allocatedNpr)} (${p}%)`;
    })
    .join('\n');

  const summaryLine =
    lang === 'new'
      ? `ज्वःलाःगु ${subset.length} ज्याझ्वःया मुक्कं विनियोजन ${fmt(totalAlloc)} व खर्च ${fmt(totalSpent)} (${pct}%) दु:`
      : lang === 'ne'
        ? `फेला परेका ${subset.length} आयोजनाको कुल विनियोजन ${fmt(totalAlloc)} र खर्च ${fmt(totalSpent)} (${pct}%) रहेको छ:`
        : `Across ${subset.length} matching project(s), total allocation is ${fmt(totalAlloc)} with ${fmt(totalSpent)} spent (${pct}% utilization):`;

  return {
    mode: 'mock',
    source: `${pickLang(budgetData.municipality, lang)} • ${pickLang(budgetData.fiscalYear, lang)}`,
    answer: `${summaryLine}\n\n${lines}`,
    spokenSummary: summaryLine,
    matchedCount: subset.length,
  };
}
