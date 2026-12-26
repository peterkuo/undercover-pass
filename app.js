'use strict';

// Global app state read by site.js update guard.
let currentScreen = 'setup';

(() => {
  const STORAGE_LANG = 'undercover-pass:lang';
  const STORAGE_SOUND = 'undercover-pass:sound';
  const STORAGE_SETUP = 'undercover-pass:setup';
  const STORAGE_CUSTOM = 'undercover-pass:custom-pairs';
  const SETUP_SCHEMA_VERSION = 1;
  const TOAST_MS = 1800;
  const PEEK_HOLD_MS = 250;
  const PUBLIC_URL = 'https://peterkuo.github.io/undercover-pass/';
  const ERROR_UI = {
    'zh-TW': ['發生未預期錯誤，可重新載入或重設設定。', '重新載入', '重設設定'],
    'zh-CN': ['发生未预期错误，可重新加载或重置设置。', '重新加载', '重置设置'],
    en: ['Something unexpected happened. Reload or reset settings.', 'Reload', 'Reset Settings'],
    ja: ['予期しないエラーが発生しました。再読み込みか設定リセットをお試しください。', '再読み込み', '設定をリセット'],
    ko: ['예기치 않은 오류가 발생했습니다. 새로고침하거나 설정을 초기화하세요.', '새로고침', '설정 초기화'],
    es: ['Ocurrió un error inesperado. Recarga o restablece los ajustes.', 'Recargar', 'Restablecer'],
    pt: ['Ocorreu um erro inesperado. Recarregue ou redefina as opções.', 'Recarregar', 'Redefinir'],
    fr: ['Une erreur inattendue est survenue. Rechargez ou réinitialisez.', 'Recharger', 'Réinitialiser'],
    de: ['Ein unerwarteter Fehler ist aufgetreten. Neu laden oder zurücksetzen.', 'Neu laden', 'Zurücksetzen'],
    it: ['Si è verificato un errore imprevisto. Ricarica o reimposta.', 'Ricarica', 'Reimposta'],
    ru: ['Произошла непредвиденная ошибка. Перезагрузите или сбросьте настройки.', 'Перезагрузить', 'Сбросить'],
    tr: ['Beklenmeyen bir hata oluştu. Yeniden yükleyin veya sıfırlayın.', 'Yeniden Yükle', 'Sıfırla'],
    ar: ['حدث خطأ غير متوقع. أعد التحميل أو أعد ضبط الإعدادات.', 'إعادة تحميل', 'إعادة ضبط'],
    hi: ['अप्रत्याशित त्रुटि हुई। पुनः लोड करें या सेटिंग रीसेट करें।', 'पुनः लोड', 'रीसेट करें'],
    bn: ['অপ্রত্যাশিত ত্রুটি ঘটেছে। রিলোড করুন বা সেটিংস রিসেট করুন।', 'রিলোড', 'রিসেট'],
    id: ['Terjadi kesalahan tak terduga. Muat ulang atau setel ulang.', 'Muat ulang', 'Setel ulang'],
    vi: ['Đã xảy ra lỗi không mong muốn. Hãy tải lại hoặc đặt lại cài đặt.', 'Tải lại', 'Đặt lại'],
    th: ['เกิดข้อผิดพลาดที่ไม่คาดคิด โปรดโหลดใหม่หรือรีเซ็ตการตั้งค่า', 'โหลดใหม่', 'รีเซ็ต']
  };
  const THEMED_PACK_KEYS = ['nightmarket', 'party', 'comedy', 'workplace', 'movie', 'campus'];
  const MAX_CUSTOM_PAIRS = 30;
  const MAX_CUSTOM_LEN = 24;

  // Safe storage wrapper using direct getItem/setItem/removeItem for archive isolation.
  function readStore(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function writeStore(key, val) {
    try { localStorage.setItem(key, val); } catch { /* Storage unavailable */ }
  }
  function removeStore(key) {
    try { localStorage.removeItem(key); } catch { /* Storage unavailable */ }
  }

  const AVATARS = ['🦊', '🐻', '🦉', '🐱', '🐺', '🐼', '🦁', '🐸', '🦝', '🐙'];

  // Parse user-entered custom word pairs ("Word A / Word B" per line).
  function parseCustomPairs(raw) {
    if (typeof raw !== 'string') return [];
    const seen = new Set();
    const out = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split(/\s*(?:\/|｜|\||,|，|\t)\s*/);
      if (parts.length < 2) continue;
      const a = parts[0].trim().slice(0, MAX_CUSTOM_LEN);
      const b = parts.slice(1).join(' ').trim().slice(0, MAX_CUSTOM_LEN);
      if (!a || !b || a.toLowerCase() === b.toLowerCase()) continue;
      const key = a.toLowerCase() + '\0' + b.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([a, b]);
      if (out.length >= MAX_CUSTOM_PAIRS) break;
    }
    return out;
  }

  // ==================== WEBAUDIO SYNTHESIZER (on-demand only) ====================
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const SFX = {
    tap: () => playTone(520, 0.06, 'triangle', 0.06),
    peek: () => { playTone(340, 0.08, 'sine', 0.06); playTone(510, 0.1, 'sine', 0.05, 0.04); },
    hide: () => playTone(260, 0.07, 'sine', 0.04),
    catchSpy: () => {
      playTone(440, 0.12, 'triangle', 0.1, 0);
      playTone(554, 0.12, 'triangle', 0.1, 0.1);
      playTone(659, 0.28, 'triangle', 0.12, 0.2);
    },
    wrongCiv: () => {
      playTone(280, 0.18, 'sawtooth', 0.07, 0);
      playTone(210, 0.34, 'sawtooth', 0.08, 0.16);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.09, i * 0.09));
    },
    timeUp: () => {
      playTone(784, 0.14, 'triangle', 0.09, 0);
      playTone(1046, 0.26, 'triangle', 0.1, 0.15);
    },
    tick: () => playTone(880, 0.04, 'sine', 0.035)
  };

  // ==================== STATE ====================
  const state = {
    lang: 'en',       // 18-locale shell language
    uiLang: 'en',     // 18-locale game UI language
    soundEnabled: true,
    playerCount: 4,
    spyCount: 1,
    selectedPack: 'nightmarket',
    customNames: {},
    customPairs: [],
    usedPairKeys: [],
    players: [],
    currentPair: null,
    passIndex: 0,
    hasPeekedCurrent: false,
    round: 1,
    firstSpeakerId: 0,
    selectedVoteId: null,
    winner: null,
    timerSec: 120,
    timerEndAt: null,
    timerRunning: false,
    timerHandle: null,
    lastTickSec: null,
    editingNameIdx: null,
    playersExpanded: false
  };

  const $ = (id) => document.getElementById(id);
  const screens = {
    setup: $('screen-setup'),
    pass: $('screen-pass'),
    discuss: $('screen-discuss'),
    result: $('screen-result')
  };

  function u(key, vars) {
    const table = GAME_UI[state.uiLang] || GAME_UI.en;
    const raw = Object.hasOwn(table, key) ? table[key] : GAME_UI.en[key];
    if (typeof raw !== 'string' || !vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : ''));
  }

  function wordLocale() {
    if (state.lang === 'zh-TW') return 'zh-TW';
    if (state.lang === 'zh-CN') return 'zh-CN';
    return 'en';
  }

  let toastTimer = null;
  let toastHideTimer = null;
  let toastUndoHandler = null;
  function hideToast() {
    const el = $('toast');
    if (!el) return;
    el.classList.remove('show');
    toastUndoHandler = null;
    const undoBtn = $('btnToastUndo');
    if (undoBtn) undoBtn.hidden = true;
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
      if (!el.classList.contains('show') && typeof el.hidePopover === 'function') {
        try { el.hidePopover(); } catch { /* Already hidden */ }
      }
    }, 240);
  }
  function showToast(msg, durationMs = TOAST_MS, undoOpt = null) {
    const el = $('toast');
    if (!el) return;
    const msgEl = $('toastMsg');
    const undoBtn = $('btnToastUndo');
    if (msgEl) msgEl.textContent = msg;
    else el.textContent = msg;
    toastUndoHandler = undoOpt && typeof undoOpt.onUndo === 'function' ? undoOpt.onUndo : null;
    if (undoBtn) {
      if (toastUndoHandler) {
        undoBtn.textContent = undoOpt.label || u('undo');
        undoBtn.hidden = false;
      } else {
        undoBtn.hidden = true;
      }
    }
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    if (typeof el.showPopover === 'function') {
      try { el.showPopover(); } catch { /* Already open */ }
    }
    el.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  let errorShown = false;
  function syncErrorBoundaryText() {
    const lang = (document.documentElement && document.documentElement.lang) || state.lang || 'en';
    const [msg, reloadLbl, resetLbl] = ERROR_UI[lang] || ERROR_UI.en;
    const msgEl = $('errorBoundaryMsg');
    const reloadEl = $('btnErrorReload');
    const resetEl = $('btnErrorReset');
    if (msgEl) msgEl.textContent = msg;
    if (reloadEl) reloadEl.textContent = reloadLbl;
    if (resetEl) resetEl.textContent = resetLbl;
  }

  function showErrorBoundary(err) {
    const text = String((err && (err.message || err)) || '');
    if (/AbortError|ResizeObserver loop|Script error\.?$/i.test(text)) return;
    if (errorShown) return;
    errorShown = true;
    const bar = $('errorBoundary');
    if (!bar) return;
    syncErrorBoundaryText();
    bar.hidden = false;
  }

  window.addEventListener('error', (event) => {
    showErrorBoundary(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    showErrorBoundary(event.reason);
  });

  function loadPreferences() {
    const savedSound = readStore(STORAGE_SOUND);
    if (savedSound === '0') state.soundEnabled = false;
    const savedCustom = readStore(STORAGE_CUSTOM);
    if (savedCustom) {
      state.customPairs = parseCustomPairs(savedCustom);
    }
    const raw = readStore(STORAGE_SETUP);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        const version = Number.isInteger(parsed.schemaVersion) ? parsed.schemaVersion : 0;
        const migrated = version === SETUP_SCHEMA_VERSION ? parsed : {
          schemaVersion: SETUP_SCHEMA_VERSION,
          playerCount: parsed.playerCount,
          spyCount: parsed.spyCount,
          selectedPack: parsed.selectedPack,
          customNames: parsed.customNames
        };
        if (Number.isInteger(migrated.playerCount) && migrated.playerCount >= 4 && migrated.playerCount <= 10) {
          state.playerCount = migrated.playerCount;
        }
        if (migrated.spyCount === 1 || migrated.spyCount === 2) {
          state.spyCount = migrated.spyCount;
        }
        if (state.playerCount < 5) state.spyCount = 1;
        const validPack = migrated.selectedPack === 'custom'
          ? state.customPairs.length > 0
          : (migrated.selectedPack && Object.hasOwn(WORD_PACKS, migrated.selectedPack));
        if (validPack) {
          state.selectedPack = migrated.selectedPack;
        }
        if (migrated.customNames && typeof migrated.customNames === 'object' && !Array.isArray(migrated.customNames)) {
          const clean = {};
          for (let i = 0; i < 10; i++) {
            const val = migrated.customNames[i];
            if (typeof val === 'string' && val.trim()) clean[i] = val.trim().slice(0, 12);
          }
          state.customNames = clean;
        }
      } catch {
        // Safely fall back to defaults if stored JSON is corrupted.
      }
    }
  }

  function saveSetup() {
    writeStore(STORAGE_SETUP, JSON.stringify({
      schemaVersion: SETUP_SCHEMA_VERSION,
      playerCount: state.playerCount,
      spyCount: state.spyCount,
      selectedPack: state.selectedPack,
      customNames: state.customNames
    }));
  }

  function resolveInitialLang() {
    const paramLang = new URLSearchParams(location.search).get('lang');
    const urlMatch = paramLang ? matchLanguage(paramLang) : null;
    if (urlMatch) return { lang: urlMatch, manual: '' };
    const saved = readStore(STORAGE_LANG);
    const savedMatch = saved ? matchLanguage(saved) : null;
    if (savedMatch) return { lang: savedMatch, manual: savedMatch };
    const detected = detectLanguage(navigator.languages, navigator.language);
    return { lang: detected, manual: '' };
  }

  function buildLanguageSelect(manualVal) {
    const select = $('language');
    select.replaceChildren();
    const t = messages[state.lang] || messages.en;
    const opts = [['', t.auto], ...Object.entries(messages).map(([code, m]) => [code, m.name])];
    for (const [val, label] of opts) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      select.appendChild(opt);
    }
    select.value = Object.hasOwn(messages, manualVal) ? manualVal : '';
    select.setAttribute('aria-label', t.language);
  }

  function renderGuide() {
    const rows = u('guide');
    const ids = ['guideIntro', 'guideHold', 'guideVote', 'guidePoster', 'guideLimits', 'guidePrivacy', 'guideShortcuts'];
    ids.forEach((id, i) => {
      const p = $(id);
      p.replaceChildren();
      const parts = rows[i] || [];
      parts.forEach((part, idx) => {
        if (!part) return;
        if (idx === 0 || idx % 2 === 0) {
          const strong = document.createElement('strong');
          strong.textContent = part;
          p.appendChild(strong);
        } else {
          p.appendChild(document.createTextNode(part));
        }
      });
    });
  }

  function renderCustomWordsUI(syncTextarea = false) {
    $('customStatus').textContent = state.customPairs.length
      ? u('customStatus', { n: state.customPairs.length })
      : '';
    $('customInput').placeholder = u('customPlaceholder');
    if (syncTextarea) {
      $('customInput').value = state.customPairs.map(([a, b]) => `${a} / ${b}`).join('\n');
    }
  }

  function applyLanguage(lang, manualOverride) {
    state.lang = Object.hasOwn(messages, lang) ? lang : 'en';
    state.uiLang = Object.hasOwn(GAME_UI, state.lang) ? state.lang : 'en';
    const t = messages[state.lang];
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = u('pageTitle');

    document.querySelectorAll('[data-text]').forEach((el) => {
      const key = el.dataset.text;
      if (t[key]) el.textContent = t[key];
    });
    document.querySelectorAll('[data-ui]').forEach((el) => {
      const key = el.dataset.ui;
      const val = u(key);
      if (typeof val === 'string') el.textContent = val;
    });

    $('brandName').textContent = u('brandName');
    $('close').setAttribute('aria-label', t.close);
    $('btnCustomClose').setAttribute('aria-label', t.close);
    $('help').setAttribute('aria-label', t.help);
    $('moreApps').setAttribute('aria-label', u('ariaMoreApps'));
    $('btnRestartTop').setAttribute('aria-label', u('ariaRestart'));
    $('btnPMinus').setAttribute('aria-label', u('ariaDecPlayers'));
    $('btnPPlus').setAttribute('aria-label', u('ariaIncPlayers'));
    $('btnSMinus').setAttribute('aria-label', u('ariaDecSpies'));
    $('btnSPlus').setAttribute('aria-label', u('ariaIncSpies'));
    $('secretCard').setAttribute('aria-label', u('ariaHoldCard'));
    $('btnTimerReset').setAttribute('aria-label', u('ariaTimerReset'));
    updateSoundUI();
    updateTimerUI();
    syncErrorBoundaryText();

    if (typeof manualOverride === 'string') {
      buildLanguageSelect(manualOverride);
    }

    renderGuide();
    renderCustomWordsUI(false);
    renderSetup();
    if (currentScreen === 'pass') renderPassScreen();
    if (currentScreen === 'discuss') renderDiscussScreen();
    if (currentScreen === 'result') renderResultScreen();
  }

  function updateSoundUI() {
    $('iconSoundOn').hidden = !state.soundEnabled;
    $('iconSoundOff').hidden = state.soundEnabled;
    $('btnSound').classList.toggle('muted', !state.soundEnabled);
    $('btnSound').setAttribute('aria-pressed', String(state.soundEnabled));
    $('btnSound').setAttribute('aria-label', state.soundEnabled ? u('ariaSoundOn') : u('ariaSoundOff'));
  }

  function showScreen(name) {
    currentScreen = name;
    Object.keys(screens).forEach((k) => {
      screens[k].hidden = k !== name;
    });
    $('btnRestartTop').hidden = name === 'setup';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function getPlayerName(idx) {
    return state.customNames[idx] || u('playerDefault', { i: idx + 1 });
  }

  function getAllPairs() {
    return THEMED_PACK_KEYS.flatMap((key) => WORD_PACKS[key].pairs);
  }

  function pickWordPair() {
    if (state.selectedPack === 'custom' && state.customPairs.length > 0) {
      let available = state.customPairs.filter(([a, b]) => !state.usedPairKeys.includes('c:' + a + '\0' + b));
      if (available.length === 0) {
        state.usedPairKeys = state.usedPairKeys.filter((k) => !k.startsWith('c:'));
        available = state.customPairs;
      }
      const [a, b] = available[Math.floor(Math.random() * available.length)];
      state.usedPairKeys.push('c:' + a + '\0' + b);
      const pair = Math.random() < 0.5 ? [b, a] : [a, b];
      return { 'zh-TW': pair, 'zh-CN': pair, en: pair };
    }

    const pool = state.selectedPack === 'random'
      ? getAllPairs()
      : WORD_PACKS[state.selectedPack].pairs;

    let available = pool.filter((p) => !state.usedPairKeys.includes(p.en[0]));
    if (available.length === 0) {
      state.usedPairKeys = state.usedPairKeys.filter((k) => k.startsWith('c:'));
      available = pool;
    }
    const picked = available[Math.floor(Math.random() * available.length)];
    state.usedPairKeys.push(picked.en[0]);

    const flip = Math.random() < 0.5;
    return {
      'zh-TW': flip ? [picked['zh-TW'][1], picked['zh-TW'][0]] : [picked['zh-TW'][0], picked['zh-TW'][1]],
      'zh-CN': flip ? [picked['zh-CN'][1], picked['zh-CN'][0]] : [picked['zh-CN'][0], picked['zh-CN'][1]],
      en: flip ? [picked.en[1], picked.en[0]] : [picked.en[0], picked.en[1]]
    };
  }

  // ==================== RENDER SETUP ====================
  function renderSetup() {
    $('valPlayers').textContent = String(state.playerCount);
    $('valSpies').textContent = String(state.spyCount);
    $('btnPMinus').disabled = state.playerCount <= 4;
    $('btnPPlus').disabled = state.playerCount >= 10;
    $('btnSMinus').disabled = state.spyCount <= 1;
    $('btnSPlus').disabled = state.spyCount >= 2;

    const totalBuiltIn = getAllPairs().length;
    const civCount = state.playerCount - state.spyCount;
    $('roleSummaryHint').textContent = u('roleSummary', { civ: civCount, spy: state.spyCount });
    $('packCountHint').textContent = u('packCount', { n: totalBuiltIn });

    const chipsWrap = $('playerChips');
    chipsWrap.replaceChildren();
    let namedCount = 0;
    for (let i = 0; i < state.playerCount; i++) {
      if (state.customNames[i]) namedCount++;
      const name = getPlayerName(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'p-chip';
      btn.setAttribute('aria-label', u('ariaEditPlayer', { name }));
      const avSpan = document.createElement('span');
      avSpan.setAttribute('aria-hidden', 'true');
      avSpan.textContent = AVATARS[i];
      const nameSpan = document.createElement('span');
      nameSpan.textContent = name;
      const editSpan = document.createElement('span');
      editSpan.className = 'edit-ic';
      editSpan.setAttribute('aria-hidden', 'true');
      editSpan.textContent = '✎';
      btn.append(avSpan, nameSpan, editSpan);
      btn.addEventListener('click', () => openRenameModal(i));
      chipsWrap.appendChild(btn);
    }

    const toggleBtn = $('btnTogglePlayers');
    toggleBtn.setAttribute('aria-expanded', String(state.playersExpanded));
    chipsWrap.hidden = !state.playersExpanded;
    $('playersToggleLabel').textContent = namedCount > 0
      ? u('playersToggleNamed', { c: namedCount })
      : u('playersToggle', { n: state.playerCount });

    const packMeta = (GAME_UI[state.uiLang] || GAME_UI.en).packs || GAME_UI.en.packs;
    const hasCustom = state.customPairs.length > 0;
    const packGrid = $('packGrid');
    packGrid.replaceChildren();

    const makePackBtn = (key, emojiChar, label, descText, extraClass = '') => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pack-card' + (state.selectedPack === key ? ' selected' : '') + (extraClass ? ' ' + extraClass : '');
      card.setAttribute('aria-pressed', String(state.selectedPack === key));
      const emoji = document.createElement('span');
      emoji.className = 'pack-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = emojiChar;
      const info = document.createElement('span');
      info.className = 'pack-info';
      const name = document.createElement('span');
      name.className = 'pack-name';
      name.textContent = label;
      const desc = document.createElement('span');
      desc.className = 'pack-desc';
      desc.textContent = descText;
      info.append(name, desc);
      card.append(emoji, info);
      card.addEventListener('click', () => {
        SFX.tap();
        state.selectedPack = key;
        saveSetup();
        renderSetup();
      });
      return card;
    };

    THEMED_PACK_KEYS.forEach((key) => {
      const [label, descText] = packMeta[key] || GAME_UI.en.packs[key];
      packGrid.appendChild(makePackBtn(key, WORD_PACKS[key].emoji, label, descText));
    });

    const [randLabel, randDescTpl] = packMeta.random || GAME_UI.en.packs.random;
    packGrid.appendChild(makePackBtn(
      'random',
      WORD_PACKS.random.emoji,
      randLabel,
      randDescTpl.replace('{n}', String(totalBuiltIn))
    ));

    if (hasCustom) {
      const slot = document.createElement('div');
      slot.className = 'pack-card-slot';
      const customCard = makePackBtn(
        'custom',
        '✨',
        u('customPackName'),
        u('customPackDesc', { n: state.customPairs.length })
      );
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'pack-edit-btn';
      editBtn.setAttribute('aria-label', u('customEditAria'));
      editBtn.title = u('customEditAria');
      editBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openCustomModal();
      });
      slot.append(customCard, editBtn);
      packGrid.appendChild(slot);
    } else {
      const emptyCard = document.createElement('button');
      emptyCard.type = 'button';
      emptyCard.className = 'pack-card pack-card-custom-empty';
      emptyCard.setAttribute('aria-haspopup', 'dialog');
      const emoji = document.createElement('span');
      emoji.className = 'pack-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = '✨';
      const info = document.createElement('span');
      info.className = 'pack-info';
      const name = document.createElement('span');
      name.className = 'pack-name';
      name.textContent = u('customPackName');
      const desc = document.createElement('span');
      desc.className = 'pack-desc';
      desc.textContent = u('customPackEmpty');
      info.append(name, desc);
      emptyCard.append(emoji, info);
      emptyCard.addEventListener('click', openCustomModal);
      packGrid.appendChild(emptyCard);
    }
  }

  // ==================== MODALS ====================
  let lastRenameIdx = null;
  function openRenameModal(idx) {
    SFX.tap();
    lastRenameIdx = idx;
    state.editingNameIdx = idx;
    $('renameAvatar').textContent = AVATARS[idx];
    $('renameInput').value = getPlayerName(idx);
    $('renameModal').hidden = false;
    setTimeout(() => {
      $('renameInput').focus();
      $('renameInput').select();
    }, 60);
  }

  function closeRenameModal() {
    const idx = lastRenameIdx;
    $('renameModal').hidden = true;
    state.editingNameIdx = null;
    lastRenameIdx = null;
    if (idx !== null) {
      const chip = $('playerChips').children[idx];
      if (chip && typeof chip.focus === 'function') chip.focus();
    }
  }

  function openRestartModal() {
    if (currentScreen === 'setup' || currentScreen === 'result') {
      stopTimer();
      endPeek(true);
      renderSetup();
      showScreen('setup');
      return;
    }
    SFX.tap();
    $('restartModal').hidden = false;
    $('btnRestartCancel').focus();
  }

  function closeRestartModal() {
    $('restartModal').hidden = true;
  }

  function openCustomModal() {
    SFX.tap();
    renderCustomWordsUI(true);
    $('customModal').hidden = false;
    setTimeout(() => $('customInput').focus(), 60);
  }

  function closeCustomModal() {
    $('customModal').hidden = true;
  }

  // ==================== GAME FLOW ====================
  function startGame() {
    SFX.tap();
    stopTimer();
    endPeek(true);
    state.currentPair = pickWordPair();

    const indices = Array.from({ length: state.playerCount }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const spySet = new Set(indices.slice(0, state.spyCount));

    state.players = Array.from({ length: state.playerCount }, (_, i) => ({
      id: i,
      name: getPlayerName(i),
      avatar: AVATARS[i],
      isSpy: spySet.has(i),
      alive: true,
      outRound: null
    }));

    state.passIndex = 0;
    state.hasPeekedCurrent = false;
    state.round = 1;
    state.firstSpeakerId = -1;
    state.selectedVoteId = null;
    state.winner = null;

    renderPassScreen();
    showScreen('pass');
  }

  function renderPassScreen() {
    const p = state.players[state.passIndex];
    if (!p) return;
    const dots = $('passDots');
    dots.replaceChildren();
    state.players.forEach((_, idx) => {
      const d = document.createElement('div');
      d.className = 'p-dot' + (idx < state.passIndex ? ' done' : idx === state.passIndex ? ' current' : '');
      dots.appendChild(d);
    });

    $('passProgressText').textContent = `${state.passIndex + 1} / ${state.players.length}`;
    $('passAvatar').textContent = p.avatar;
    $('passPlayerName').textContent = p.name;

    const pair = state.currentPair[wordLocale()];
    $('secretWordDisplay').textContent = p.isSpy ? pair[1] : pair[0];
    $('secretCard').classList.remove('peeking');

    const isLast = state.passIndex === state.players.length - 1;
    $('btnNextPlayer').disabled = !state.hasPeekedCurrent;
    $('btnNextPlayerText').textContent = isLast ? u('allReady') : u('nextPlayer');

    const status = $('peekStatus');
    if (state.hasPeekedCurrent) {
      status.textContent = u('peekedReady');
      status.classList.add('ready');
    } else {
      status.textContent = u('mustPeekHint');
      status.classList.remove('ready');
    }
  }

  // Hold-to-Reveal Logic (250ms hold threshold prevents accidental 1ms brush-unlock)
  const secretCard = $('secretCard');
  let isHolding = false;
  let peekHoldTimer = null;

  function startPeek(e) {
    if (currentScreen !== 'pass') return;
    if (e && e.pointerType === 'mouse' && e.button !== 0) return;
    if (e) e.preventDefault();
    if (isHolding) return;
    isHolding = true;
    secretCard.classList.add('peeking');
    SFX.peek();
    if (navigator.vibrate) navigator.vibrate(15);

    if (!state.hasPeekedCurrent) {
      clearTimeout(peekHoldTimer);
      peekHoldTimer = setTimeout(() => {
        peekHoldTimer = null;
        if (!isHolding || currentScreen !== 'pass') return;
        state.hasPeekedCurrent = true;
        $('btnNextPlayer').disabled = false;
        const status = $('peekStatus');
        status.textContent = u('peekedReady');
        status.classList.add('ready');
        if (navigator.vibrate) navigator.vibrate(25);
      }, PEEK_HOLD_MS);
    }
  }

  function endPeek(silent = false) {
    if (!isHolding) return;
    isHolding = false;
    const releasedTooSoon = peekHoldTimer !== null && !state.hasPeekedCurrent;
    clearTimeout(peekHoldTimer);
    peekHoldTimer = null;
    secretCard.classList.remove('peeking');
    if (releasedTooSoon && !silent && currentScreen === 'pass') {
      const status = $('peekStatus');
      status.textContent = u('peekHoldLonger');
      status.classList.remove('ready');
    }
    if (!silent) SFX.hide();
  }

  secretCard.addEventListener('pointerdown', startPeek);
  secretCard.addEventListener('pointerleave', () => endPeek());
  secretCard.addEventListener('pointercancel', () => endPeek());
  secretCard.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerup', () => endPeek());
  window.addEventListener('pointercancel', () => endPeek());
  window.addEventListener('blur', () => endPeek(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') endPeek(true);
    else if (state.timerRunning) syncTimerTick();
  });

  secretCard.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (!e.repeat) startPeek(e);
      else e.preventDefault();
    }
  });
  secretCard.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') endPeek();
  });

  // ==================== DISCUSS & VOTE ====================
  function pickRandomSpeaker(avoidCurrent = false) {
    const alive = state.players.filter((p) => p.alive);
    if (alive.length === 0) return;
    let pool = alive;
    if (avoidCurrent && alive.length > 1) {
      pool = alive.filter((p) => p.id !== state.firstSpeakerId);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    state.firstSpeakerId = chosen.id;
  }

  function enterDiscussRound() {
    state.selectedVoteId = null;
    pickRandomSpeaker(false);
    resetTimer(120);
    renderDiscussScreen();
    showScreen('discuss');
  }

  function renderDiscussScreen() {
    const alivePlayers = state.players.filter((p) => p.alive);
    const aliveSpies = alivePlayers.filter((p) => p.isSpy).length;

    $('roundTitle').textContent = u('roundTitle', { n: state.round });
    $('roundStats').textContent = u('roundStats', { alive: alivePlayers.length, spies: aliveSpies });

    const speaker = state.players.find((p) => p.id === state.firstSpeakerId && p.alive) || alivePlayers[0];
    if (speaker) {
      $('firstSpeakerText').textContent = u('firstSpeaker', { av: speaker.avatar, name: speaker.name });
    }

    const grid = $('voteGrid');
    grid.replaceChildren();

    state.players.forEach((p) => {
      const card = document.createElement('button');
      card.type = 'button';
      const isSelected = state.selectedVoteId === p.id;
      card.className = 'vote-card' + (!p.alive ? ' eliminated' : isSelected ? ' selected' : '');
      card.disabled = !p.alive;
      if (p.alive) card.setAttribute('aria-pressed', String(isSelected));

      const av = document.createElement('span');
      av.className = 'vote-avatar';
      av.setAttribute('aria-hidden', 'true');
      av.textContent = p.avatar;

      const nm = document.createElement('span');
      nm.className = 'vote-name';
      nm.textContent = p.name;

      const badge = document.createElement('span');
      if (!p.alive) {
        badge.className = 'vote-badge ' + (p.isSpy ? 'out-spy' : 'out-civ');
        badge.textContent = p.isSpy ? u('outSpyTag') : u('outCivTag');
      } else if (isSelected) {
        badge.className = 'vote-badge';
        badge.textContent = u('suspectTag');
      } else {
        badge.className = 'vote-badge';
        badge.textContent = u('aliveTag');
      }

      card.append(av, nm, badge);
      if (p.alive) {
        card.addEventListener('click', () => {
          SFX.tap();
          state.selectedVoteId = isSelected ? null : p.id;
          renderDiscussScreen();
        });
      }
      grid.appendChild(card);
    });

    const selectedPlayer = state.players.find((p) => p.id === state.selectedVoteId && p.alive);
    $('selectedHint').textContent = selectedPlayer ? `${selectedPlayer.avatar} ${selectedPlayer.name}` : u('notSelected');
    $('btnExecute').disabled = !selectedPlayer;
    $('btnExecuteText').textContent = selectedPlayer ? u('executeTarget', { name: selectedPlayer.name }) : u('selectFirst');
  }

  // Real-time timestamp-based countdown timer
  function updateTimerUI() {
    const m = String(Math.floor(state.timerSec / 60)).padStart(2, '0');
    const s = String(state.timerSec % 60).padStart(2, '0');
    $('timerDisplay').textContent = `${m}:${s}`;
    $('btnTimerToggle').textContent = state.timerRunning ? '⏸' : '▶';
    $('btnTimerToggle').setAttribute('aria-label', state.timerRunning ? u('ariaTimerPause') : u('ariaTimerStart'));
    $('timerBox').classList.toggle('urgent', state.timerSec <= 15 && state.timerSec > 0 && state.timerRunning);
  }

  function stopTimer() {
    if (state.timerRunning && state.timerEndAt) {
      state.timerSec = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    }
    clearInterval(state.timerHandle);
    state.timerHandle = null;
    state.timerEndAt = null;
    state.timerRunning = false;
    state.lastTickSec = null;
    updateTimerUI();
  }

  function resetTimer(sec = 120) {
    stopTimer();
    state.timerSec = sec;
    updateTimerUI();
  }

  function syncTimerTick() {
    if (!state.timerRunning || !state.timerEndAt) return;
    const rem = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    state.timerSec = rem;
    if (rem <= 10 && rem > 0 && state.lastTickSec !== rem) {
      state.lastTickSec = rem;
      SFX.tick();
    }
    if (rem <= 0) {
      stopTimer();
      state.timerSec = 0;
      updateTimerUI();
      SFX.timeUp();
      showToast(u('toastTimeUp'));
      return;
    }
    updateTimerUI();
  }

  // ==================== RESULT & CANVAS 9:16 POSTER ====================
  function computeAward() {
    const spies = state.players.filter((p) => p.isSpy);
    const civs = state.players.filter((p) => !p.isSpy);

    if (state.winner === 'spy') {
      const mvp = spies.find((p) => p.alive) || spies[0];
      return { title: u('awardBestActor'), player: mvp };
    }
    const r1Spy = spies.find((p) => p.outRound === 1);
    if (r1Spy) return { title: u('awardWorstSpy'), player: r1Spy };
    const r1Civ = civs.find((p) => p.outRound === 1);
    if (r1Civ) return { title: u('awardScapegoat'), player: r1Civ };
    const survivor = civs.find((p) => p.alive) || civs[0];
    return { title: u('awardDetective'), player: survivor };
  }

  function renderResultScreen() {
    if (!state.currentPair || !state.players.length) return;
    const isSpyWin = state.winner === 'spy';
    $('winnerBanner').classList.toggle('spy-win', isSpyWin);
    $('winnerEmoji').textContent = isSpyWin ? '🕵️‍♂️' : '🎉';
    $('winnerTitle').textContent = isSpyWin ? u('spyWinTitle') : u('civWinTitle');
    $('winnerSub').textContent = isSpyWin ? u('spyWinSub') : u('civWinSub');

    const pair = state.currentPair[wordLocale()];
    $('resCivWord').textContent = pair[0];
    $('resSpyWord').textContent = pair[1];

    const award = computeAward();
    $('awardMiniTag').textContent = `${award.title}: ${award.player.name}`;
    const rosterDetails = $('resultRosterDetails');
    if (rosterDetails) rosterDetails.open = false;

    const roster = $('resultRoster');
    roster.replaceChildren();
    state.players.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'roster-row';

      const left = document.createElement('div');
      left.className = 'roster-left';
      const av = document.createElement('span');
      av.setAttribute('aria-hidden', 'true');
      av.textContent = p.avatar;
      const nm = document.createElement('span');
      nm.textContent = p.name;
      left.append(av, nm);
      if (p.id === award.player.id) {
        const star = document.createElement('span');
        star.style.color = '#FBBF24';
        star.setAttribute('aria-label', 'MVP');
        star.textContent = '★';
        left.appendChild(star);
      }

      const right = document.createElement('div');
      right.className = 'roster-right';
      const st = document.createElement('span');
      st.className = 'roster-status';
      st.textContent = p.alive ? u('survived') : u('outRound', { r: p.outRound });
      const tag = document.createElement('span');
      tag.className = 'role-tag ' + (p.isSpy ? 'spy' : 'civ');
      tag.textContent = p.isSpy ? u('roleSpy') : u('roleCiv');
      right.append(st, tag);

      row.append(left, right);
      roster.appendChild(row);
    });

    drawPosterCanvas(award);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth, startPx, minPx, weight = '900') {
    let size = startPx;
    while (size > minPx) {
      ctx.font = `${weight} ${size}px system-ui, "Noto Sans TC", sans-serif`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    }
    ctx.font = `${weight} ${minPx}px system-ui, "Noto Sans TC", sans-serif`;
    return minPx;
  }

  function drawClippedText(ctx, text, x, y, maxWidth, startPx, minPx, weight = '700') {
    fitText(ctx, text, maxWidth, startPx, minPx, weight);
    let out = text;
    if (ctx.measureText(out).width > maxWidth) {
      while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
        out = out.slice(0, -1);
      }
      out += '…';
    }
    ctx.fillText(out, x, y);
  }

  function drawPosterCanvas(award) {
    const canvas = $('posterCanvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const isSpyWin = state.winner === 'spy';
    const pair = state.currentPair[wordLocale()];
    if ('direction' in ctx) ctx.direction = state.lang === 'ar' ? 'rtl' : 'ltr';

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#13111C');
    bgGrad.addColorStop(0.5, '#1D1730');
    bgGrad.addColorStop(1, '#110E19');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 420);
    glow.addColorStop(0, isSpyWin ? 'rgba(244, 63, 94, 0.34)' : 'rgba(245, 158, 11, 0.32)');
    glow.addColorStop(1, 'rgba(19, 17, 28, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isSpyWin ? 'rgba(244, 63, 94, 0.55)' : 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 4;
    roundRect(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 23px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText(u('posterBadge'), W / 2, 96);

    ctx.font = '90px system-ui, sans-serif';
    ctx.fillText(isSpyWin ? '🕵️‍♂️' : '🎉', W / 2, 212);

    ctx.fillStyle = '#FFFFFF';
    drawClippedText(ctx, isSpyWin ? u('spyWinTitle') : u('civWinTitle'), W / 2, 288, W - 120, 42, 28, '900');

    // Award box
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    roundRect(ctx, 64, 336, W - 128, 180, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#FBBF24';
    drawClippedText(ctx, award.title, W / 2, 392, W - 168, 26, 20, '800');
    ctx.fillStyle = '#FFFFFF';
    drawClippedText(ctx, `${award.player.avatar} ${award.player.name}`, W / 2, 466, W - 168, 46, 26, '900');

    // Secret Words Comparison
    const boxW = (W - 148) / 2;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    roundRect(ctx, 64, 554, boxW, 148, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#6EE7B7';
    ctx.font = '700 22px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText(u('civWordLbl'), 64 + boxW / 2, 604);
    ctx.fillStyle = '#FFFFFF';
    drawClippedText(ctx, pair[0], 64 + boxW / 2, 662, boxW - 28, 34, 18, '900');

    const rightX = 64 + boxW + 20;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
    roundRect(ctx, rightX, 554, boxW, 148, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FDA4AF';
    ctx.font = '700 22px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText(u('spyWordLbl'), rightX + boxW / 2, 604);
    ctx.fillStyle = '#FFFFFF';
    drawClippedText(ctx, pair[1], rightX + boxW / 2, 662, boxW - 28, 34, 18, '900');

    // Roster (1 col up to 5 players, 2 cols up to 10 players)
    const startY = 758;
    const maxPerCol = 5;
    const twoCols = state.players.length > 5;
    const rowH = twoCols ? 68 : 74;
    const isRtl = state.lang === 'ar';

    state.players.forEach((p, i) => {
      const col = twoCols ? Math.floor(i / maxPerCol) : 0;
      const row = twoCols ? i % maxPerCol : i;
      const x = twoCols ? (col === 0 ? 64 : W / 2 + 10) : 64;
      const y = startY + row * rowH;
      const w = twoCols ? (W - 148) / 2 : W - 128;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      roundRect(ctx, x, y, w, 54, 14);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = isRtl ? 'right' : 'left';
      drawClippedText(ctx, `${p.avatar} ${p.name}`, isRtl ? x + w - 14 : x + 14, y + 35, w - 122, 21, 15, '700');

      ctx.fillStyle = p.isSpy ? '#FB7185' : '#6EE7B7';
      ctx.font = '800 17px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = isRtl ? 'left' : 'right';
      ctx.fillText(p.isSpy ? u('roleSpy') : u('roleCiv'), isRtl ? x + 14 : x + w - 14, y + 34);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#A39CBE';
    ctx.font = '600 19px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText(u('posterFooter'), W / 2, H - 72);
  }

  function downloadPoster() {
    SFX.tap();
    const canvas = $('posterCanvas');
    const filename = `undercover-pass-report-${Date.now()}.png`;
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = filename;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast(u('toastSaved'));
      }, 'image/png');
    } else {
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast(u('toastSaved'));
    }
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  async function shareUrlOnly() {
    const shareData = {
      title: u('brandName'),
      text: u('shareText'),
      url: PUBLIC_URL
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        showToast(u('toastShared'));
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(PUBLIC_URL);
        showToast(u('toastCopied'));
        return;
      }
    } catch { /* Fall through to execCommand fallback */ }
    if (fallbackCopyText(PUBLIC_URL)) showToast(u('toastCopied'));
    else showToast(u('toastCopyFail'), 3600);
  }

  async function sharePoster() {
    SFX.tap();
    const canvas = $('posterCanvas');
    if (navigator.share && navigator.canShare && canvas.toBlob) {
      try {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], 'undercover-pass-report.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: u('brandName'),
              text: u('shareText') + ' ' + PUBLIC_URL,
              files: [file]
            });
            showToast(u('toastShared'));
            return;
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await shareUrlOnly();
  }

  // ==================== EVENT WIRING ====================
  $('btnPMinus').addEventListener('click', () => {
    if (state.playerCount <= 4) return;
    SFX.tap();
    state.playerCount--;
    if (state.playerCount < 5 && state.spyCount > 1) {
      state.spyCount = 1;
      showToast(u('toastAuto1'));
    }
    saveSetup();
    renderSetup();
  });

  $('btnPPlus').addEventListener('click', () => {
    if (state.playerCount >= 10) return;
    SFX.tap();
    state.playerCount++;
    saveSetup();
    renderSetup();
  });

  $('btnSMinus').addEventListener('click', () => {
    if (state.spyCount <= 1) return;
    SFX.tap();
    state.spyCount--;
    saveSetup();
    renderSetup();
  });

  $('btnSPlus').addEventListener('click', () => {
    if (state.spyCount >= 2) return;
    SFX.tap();
    state.spyCount++;
    if (state.playerCount < 5) {
      state.playerCount = 5;
      showToast(u('toastAuto5'));
    }
    saveSetup();
    renderSetup();
  });

  $('btnStartGame').addEventListener('click', startGame);
  $('btnShareApp').addEventListener('click', () => { SFX.tap(); shareUrlOnly(); });
  $('btnTogglePlayers').addEventListener('click', () => {
    SFX.tap();
    state.playersExpanded = !state.playersExpanded;
    renderSetup();
  });
  $('btnToastUndo').addEventListener('click', () => {
    const fn = toastUndoHandler;
    hideToast();
    if (fn) fn();
  });

  $('btnNextPlayer').addEventListener('click', () => {
    SFX.tap();
    endPeek(true);
    if (state.passIndex < state.players.length - 1) {
      state.passIndex++;
      state.hasPeekedCurrent = false;
      renderPassScreen();
    } else {
      enterDiscussRound();
    }
  });

  $('btnRerollSpeaker').addEventListener('click', () => {
    SFX.tap();
    pickRandomSpeaker(true);
    renderDiscussScreen();
  });

  $('btnTimerToggle').addEventListener('click', () => {
    SFX.tap();
    if (state.timerRunning) {
      stopTimer();
    } else {
      if (state.timerSec <= 0) state.timerSec = 120;
      state.timerEndAt = Date.now() + state.timerSec * 1000;
      state.timerRunning = true;
      state.lastTickSec = null;
      updateTimerUI();
      state.timerHandle = setInterval(syncTimerTick, 250);
    }
  });

  $('btnTimerReset').addEventListener('click', () => {
    SFX.tap();
    resetTimer(120);
  });

  $('btnExecute').addEventListener('click', () => {
    const target = state.players.find((p) => p.id === state.selectedVoteId);
    if (!target || !target.alive) return;

    stopTimer();
    target.alive = false;
    target.outRound = state.round;

    const alivePlayers = state.players.filter((p) => p.alive);
    const aliveSpies = alivePlayers.filter((p) => p.isSpy).length;
    const aliveCivs = alivePlayers.length - aliveSpies;

    if (aliveSpies === 0) state.winner = 'civ';
    else if (aliveSpies >= aliveCivs || alivePlayers.length <= 2) state.winner = 'spy';

    $('revealModalCard').classList.toggle('is-spy', target.isSpy);
    $('revEmoji').textContent = target.isSpy ? '🕵️' : '😱';
    const pill = $('revRolePill');
    pill.className = 'reveal-role-pill ' + (target.isSpy ? 'spy' : 'civ');
    pill.textContent = target.isSpy ? u('revSpyPill') : u('revCivPill');
    $('revHeadline').textContent = u('revHeadline', { name: target.name });
    $('revSub').textContent = target.isSpy
      ? (aliveSpies > 0 ? u('revSpySubMore', { rem: aliveSpies }) : u('revSpySubLast'))
      : u('revCivSub', { rem: aliveSpies });
    $('btnModalContinue').textContent = state.winner ? u('seeResult') : u('continueNext');

    if (target.isSpy) SFX.catchSpy();
    else SFX.wrongCiv();

    $('revealModal').hidden = false;
    $('btnModalContinue').focus();
  });

  $('btnModalContinue').addEventListener('click', () => {
    $('revealModal').hidden = true;
    if (state.winner) {
      SFX.win();
      renderResultScreen();
      showScreen('result');
    } else {
      state.round++;
      enterDiscussRound();
    }
  });

  $('btnDownloadPoster').addEventListener('click', downloadPoster);
  $('btnSharePoster').addEventListener('click', sharePoster);
  $('btnPlayAgain').addEventListener('click', () => {
    showToast(u('toastNewRound'));
    startGame();
  });
  $('btnBackSetup').addEventListener('click', () => {
    SFX.tap();
    stopTimer();
    renderSetup();
    showScreen('setup');
  });

  $('btnRestartTop').addEventListener('click', openRestartModal);
  $('btnRestartCancel').addEventListener('click', closeRestartModal);
  $('btnRestartConfirm').addEventListener('click', () => {
    closeRestartModal();
    stopTimer();
    endPeek(true);
    renderSetup();
    showScreen('setup');
  });

  $('btnRenameCancel').addEventListener('click', closeRenameModal);
  $('btnRenameSave').addEventListener('click', () => {
    if (state.editingNameIdx !== null) {
      const val = $('renameInput').value.trim().slice(0, 12);
      if (val) state.customNames[state.editingNameIdx] = val;
      else delete state.customNames[state.editingNameIdx];
      saveSetup();
      renderSetup();
    }
    closeRenameModal();
  });
  $('renameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('btnRenameSave').click();
  });

  // Dismiss modals on Escape, open Help on '?' (when not typing in a field)
  $('renameModal').addEventListener('click', (e) => {
    if (e.target === $('renameModal')) closeRenameModal();
  });
  $('restartModal').addEventListener('click', (e) => {
    if (e.target === $('restartModal')) closeRestartModal();
  });
  $('customModal').addEventListener('click', (e) => {
    if (e.target === $('customModal')) closeCustomModal();
  });
  $('btnCustomClose').addEventListener('click', closeCustomModal);
  $('btnOpenCustomFromHelp').addEventListener('click', () => {
    if (helpDialog.open) helpDialog.close();
    openCustomModal();
  });
  $('btnErrorClose').addEventListener('click', () => {
    $('errorBoundary').hidden = true;
    errorShown = false;
  });
  $('btnErrorReload').addEventListener('click', () => {
    location.replace(location.href);
  });
  $('btnErrorReset').addEventListener('click', () => {
    removeStore(STORAGE_LANG);
    removeStore(STORAGE_SOUND);
    removeStore(STORAGE_SETUP);
    removeStore(STORAGE_CUSTOM);
    location.replace(location.href);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('renameModal').hidden) closeRenameModal();
      else if (!$('customModal').hidden) closeCustomModal();
      else if (!$('restartModal').hidden) closeRestartModal();
      else if (!$('revealModal').hidden) $('btnModalContinue').click();
      else if (!$('errorBoundary').hidden) {
        $('errorBoundary').hidden = true;
        errorShown = false;
      }
      return;
    }
    const target = e.target;
    const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '?') {
      if (!helpDialog.open && $('renameModal').hidden && $('customModal').hidden && $('restartModal').hidden && $('revealModal').hidden) {
        e.preventDefault();
        $('help').click();
      }
    }
  });

  $('btnSound').addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    writeStore(STORAGE_SOUND, state.soundEnabled ? '1' : '0');
    updateSoundUI();
    if (state.soundEnabled) SFX.tap();
  });

  $('language').addEventListener('change', (e) => {
    const val = e.target.value;
    if (!val) {
      removeStore(STORAGE_LANG);
      const detected = detectLanguage(navigator.languages, navigator.language);
      applyLanguage(detected, '');
    } else {
      writeStore(STORAGE_LANG, val);
      applyLanguage(val, val);
    }
  });

  $('btnCustomSave').addEventListener('click', () => {
    SFX.tap();
    const pairs = parseCustomPairs($('customInput').value);
    if (pairs.length === 0) {
      showToast(u('customInvalid'));
      return;
    }
    state.customPairs = pairs;
    state.selectedPack = 'custom';
    state.usedPairKeys = state.usedPairKeys.filter((k) => !k.startsWith('c:'));
    writeStore(STORAGE_CUSTOM, pairs.map(([a, b]) => `${a} / ${b}`).join('\n'));
    saveSetup();
    renderCustomWordsUI(true);
    renderSetup();
    closeCustomModal();
    showToast(u('customSaved', { n: pairs.length }));
  });

  $('btnCustomClear').addEventListener('click', () => {
    SFX.tap();
    const prevPairs = state.customPairs.slice();
    const prevPack = state.selectedPack;
    state.customPairs = [];
    if (state.selectedPack === 'custom') state.selectedPack = 'nightmarket';
    state.usedPairKeys = state.usedPairKeys.filter((k) => !k.startsWith('c:'));
    removeStore(STORAGE_CUSTOM);
    saveSetup();
    renderCustomWordsUI(true);
    renderSetup();
    if (prevPairs.length > 0) {
      showToast(u('customCleared'), 5000, {
        label: u('undo'),
        onUndo: () => {
          SFX.tap();
          state.customPairs = prevPairs;
          state.selectedPack = prevPack;
          writeStore(STORAGE_CUSTOM, prevPairs.map(([a, b]) => `${a} / ${b}`).join('\n'));
          saveSetup();
          renderCustomWordsUI(true);
          renderSetup();
          showToast(u('customRestored', { n: prevPairs.length }));
        }
      });
    } else {
      showToast(u('customCleared'));
    }
  });

  const helpDialog = $('helpDialog');
  $('help').addEventListener('click', () => {
    SFX.tap();
    renderCustomWordsUI(true);
    if (helpDialog.showModal) helpDialog.showModal();
    else helpDialog.setAttribute('open', '');
  });

  // ==================== INIT ====================
  if (typeof RELEASE !== 'undefined') {
    $('version').textContent = RELEASE;
  }
  loadPreferences();
  const initial = resolveInitialLang();
  applyLanguage(initial.lang, initial.manual);
  showScreen('setup');
})();
