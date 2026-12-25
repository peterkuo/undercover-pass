'use strict';

// Global app state read by site.js update guard.
let currentScreen = 'setup';

(() => {
  const STORAGE_LANG = 'undercover-pass:lang';
  const STORAGE_SOUND = 'undercover-pass:sound';
  const STORAGE_SETUP = 'undercover-pass:setup';
  const PUBLIC_URL = 'https://peterkuo.github.io/undercover-pass/';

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

  // ==================== WORD DATABASE (24 Bilingual Pairs) ====================
  const WORD_PACKS = {
    nightmarket: {
      emoji: '🍜',
      name: { 'zh-TW': '台灣夜市美食', en: 'Night Market' },
      desc: { 'zh-TW': '珍奶、臭豆腐、鹹酥雞', en: 'Boba, Stinky Tofu...' },
      pairs: [
        { 'zh-TW': ['珍珠奶茶', '芋圓鮮奶'], en: ['Boba Milk Tea', 'Taro Ball Milk'] },
        { 'zh-TW': ['臭豆腐', '榴槤'], en: ['Stinky Tofu', 'Durian'] },
        { 'zh-TW': ['鹹酥雞', '炸雞排'], en: ['Popcorn Chicken', 'Fried Chicken Cutlet'] },
        { 'zh-TW': ['蚵仔煎', '蛋餅'], en: ['Oyster Omelet', 'Egg Crepe'] },
        { 'zh-TW': ['滷肉飯', '火雞肉飯'], en: ['Braised Pork Rice', 'Turkey Rice'] },
        { 'zh-TW': ['芒果冰', '花生豆花'], en: ['Mango Shaved Ice', 'Tofu Pudding'] },
        { 'zh-TW': ['大腸包小腸', '熱狗堡'], en: ['Sausage Rice Bun', 'Hot Dog'] },
        { 'zh-TW': ['地瓜球', '章魚燒'], en: ['Sweet Potato Balls', 'Takoyaki'] }
      ]
    },
    party: {
      emoji: '🍻',
      name: { 'zh-TW': '喝酒聚會梗', en: 'Party & Drinks' },
      desc: { 'zh-TW': '宿醉、斷片、乾杯宵夜', en: 'Hangover, Blackout...' },
      pairs: [
        { 'zh-TW': ['宿醉', '失戀'], en: ['Hangover', 'Heartbreak'] },
        { 'zh-TW': ['生啤酒', '氣泡水'], en: ['Draft Beer', 'Sparkling Water'] },
        { 'zh-TW': ['喝到斷片', '失眠到天亮'], en: ['Blackout Drunk', 'All-Night Insomnia'] },
        { 'zh-TW': ['調酒師', '咖啡師'], en: ['Bartender', 'Barista'] },
        { 'zh-TW': ['微醺', '裝醉'], en: ['Tipsy', 'Fake Drunk'] },
        { 'zh-TW': ['半夜宵夜', '飯店早餐'], en: ['Midnight Snack', 'Hotel Breakfast'] },
        { 'zh-TW': ['KTV 麥霸', '浴室歌神'], en: ['Karaoke Hog', 'Shower Singer'] },
        { 'zh-TW': ['真心話', '大冒險'], en: ['Truth', 'Dare'] }
      ]
    },
    comedy: {
      emoji: '🎬',
      name: { 'zh-TW': '經典爆笑組', en: 'Classic Comedy' },
      desc: { 'zh-TW': '前任、蚊子、老闆鬧鐘', en: 'Ex, Mosquito, Boss...' },
      pairs: [
        { 'zh-TW': ['前任', '蚊子'], en: ['Your Ex', 'Mosquito'] },
        { 'zh-TW': ['老闆', '早上鬧鐘'], en: ['Your Boss', 'Morning Alarm'] },
        { 'zh-TW': ['月光族', '吸血鬼'], en: ['Broke Spender', 'Vampire'] },
        { 'zh-TW': ['社恐', '隱形人'], en: ['Social Anxiety', 'Invisible Man'] },
        { 'zh-TW': ['健身房', '刑場'], en: ['The Gym', 'Torture Chamber'] },
        { 'zh-TW': ['貓奴', '鏟屎官'], en: ['Cat Lover', 'Litter Scooper'] },
        { 'zh-TW': ['看牙醫', '逛鬼屋'], en: ['Dentist Visit', 'Haunted House'] },
        { 'zh-TW': ['已讀不回', '人間蒸發'], en: ['Left on Read', 'Ghosted Forever'] }
      ]
    },
    random: {
      emoji: '🎲',
      name: { 'zh-TW': '隨機混合', en: 'Random Mix' },
      desc: { 'zh-TW': '全題庫 24 組不重複輪播', en: 'All 24 pairs shuffled' },
      pairs: []
    }
  };

  const AVATARS = ['🦊', '🐻', '🦉', '🐱', '🐺', '🐼', '🦁', '🐸', '🦝', '🐙'];

  // ==================== BILINGUAL UI TEXT (Beta: zh-TW & en) ====================
  const UI = {
    'zh-TW': {
      brandName: '誰是臥底',
      pageTitle: '誰是臥底 — Undercover Pass',
      badge: '一機傳玩・防偷窺派對',
      subtitle: '3 秒開局，長按看詞放開即蓋',
      cfgPlayers: '人數與陣營配置',
      totalPlayers: '玩家人數 (4–10)',
      spyCount: '臥底人數 (1–2)',
      choosePack: '選擇爆笑題包',
      startBtn: '發牌開局',
      shareApp: '分享給朋友',
      passTo: '請將手機交給',
      holdTitle: '長按牌面查看秘密詞彙',
      holdSub: '確認旁邊沒有人偷看！手指一放開立刻自動蓋牌',
      yourWordTag: '你的秘密詞彙',
      releaseHint: '放開手指立刻隱藏',
      mustPeekHint: '請先長按上方卡片記住你的詞彙',
      peekedReady: '已查看！可以傳給下一位了',
      nextPlayer: '記住了，傳給下一位 →',
      allReady: '全員看完，開始討論！',
      reroll: '重抽',
      voteInstruction: '點選最可疑的玩家進行投票處決',
      notSelected: '尚未選擇',
      selectFirst: '請先選擇處決對象',
      executeTarget: (name) => `投票處決「${name}」`,
      roundTitle: (n) => `第 ${n} 輪發言討論`,
      roundStats: (alive, spies) => `存活 ${alive} 人｜潛伏臥底 ${spies} 人`,
      firstSpeaker: (av, name) => `本輪先手：${av} ${name}`,
      roleSummary: (civ, spy) => `${civ} 平民 vs ${spy} 臥底`,
      packCount: (n) => `${n} 組精選雙語詞庫`,
      playerDefault: (i) => `玩家 ${i}`,
      suspectTag: '鎖定嫌疑人',
      aliveTag: '存活中',
      outCivTag: '冤死平民',
      outSpyTag: '臥底出局',
      revCivPill: '冤死平民！',
      revSpyPill: '抓到臥底！',
      revHeadline: (name) => `「${name}」被處決出局`,
      revCivSub: (remSpy) => `大家投錯人了！他只是無辜平民，場上還有 ${remSpy} 位臥底偷笑中…`,
      revSpySub: (remSpy) => remSpy > 0
        ? `漂亮！成功揪出一名臥底，場上仍有 ${remSpy} 位臥底潛伏！`
        : '神準直覺！最後一位臥底已被當場逮捕！',
      continueNext: '進入下一輪討論 →',
      seeResult: '揭曉最終戰報 🏆',
      civWinTitle: '平民陣營大獲全勝！',
      civWinSub: '臥底全數落網，今晚誰也騙不了你們！',
      spyWinTitle: '臥底陣營逆轉勝利！',
      spyWinSub: '影帝級演技完美潛伏，平民全體被耍得團團轉！',
      civWordLbl: '🛡️ 平民詞',
      spyWordLbl: '🕵️ 臥底詞',
      fullRoster: '全員身分揭曉',
      posterTitle: '今晚影帝結算戰報卡',
      savePoster: '儲存戰報海報（IG 限動 PNG）',
      sharePoster: '分享戰報海報／邀請朋友',
      playAgain: '馬上再來一局（換新題）',
      backSetup: '調整人數與題包',
      renameTitle: '修改玩家暱稱',
      restartTitle: '確定結束目前這局？',
      restartSub: '目前的發言進度與已發詞彙會清除，並回到開局設定畫面。',
      restartConfirm: '回到設定',
      cancel: '取消',
      save: '儲存',
      roleSpy: '🕵️ 臥底',
      roleCiv: '🛡️ 平民',
      survived: '存活',
      outRound: (r) => `第 ${r} 輪出局`,
      awardBestActor: '🏆 今晚最佳影帝',
      awardWorstSpy: '🤡 今晚最雷臥底',
      awardScapegoat: '💀 最慘背鍋俠',
      awardDetective: '🔍 金牌神探',
      toastAuto5: '2 位臥底至少需 5 人，已自動調為 5 人',
      toastAuto1: '4 人局最多 1 位臥底，已自動調回 1 人',
      toastSaved: '戰報海報已下載！快去發限動',
      toastShared: '已分享！',
      toastCopied: '已複製遊戲連結，快傳給朋友吧！',
      toastCopyFail: '無法自動複製，請手動複製網址：' + PUBLIC_URL,
      toastTimeUp: '討論時間到！立刻開始投票',
      toastNewRound: '已換新題，重新發牌！',
      posterBadge: 'UNDERCOVER PASS · 派對戰報',
      posterFooter: '誰是臥底 一機傳玩 · peterkuo.github.io/undercover-pass/',
      shareText: '一機就能開局的「誰是臥底」！長按看詞防偷窺、內建倒數與 IG 戰報海報：',
      ariaSoundOn: '音效開啟（點擊靜音）',
      ariaSoundOff: '音效關閉（點擊開啟）',
      ariaRestart: '回到設定重新開局',
      ariaTimerStart: '開始倒數',
      ariaTimerPause: '暫停倒數',
      ariaTimerReset: '重置計時器',
      ariaMoreApps: '查看 TaiOne 的其他應用程式（另開分頁）',
      ariaHoldCard: '長按牌面查看秘密詞彙，放開立即隱藏',
      ariaEditPlayer: (name) => `修改 ${name} 的暱稱`,
      ariaDecPlayers: '減少玩家人數',
      ariaIncPlayers: '增加玩家人數',
      ariaDecSpies: '減少臥底人數',
      ariaIncSpies: '增加臥底人數',
      guide: [
        ['開局設定。', '選擇 4–10 人與 1–2 位臥底（4 人局自動鎖定 1 位臥底以防死局），點選頭像膠囊可修改玩家暱稱，再挑選喜歡的主題包後按「發牌開局」。'],
        ['長按防偷窺傳機。', '依畫面提示把手機交給下一位玩家，', '長按牌面', '查看秘密詞彙，', '放開手指瞬間自動蓋牌', '；切回主畫面或來電中斷也會立即隱藏。看過詞後才會解鎖「傳給下一位」按鈕。'],
        ['討論與投票處決。', '系統會隨機指定本輪先手（可重抽）並內建 02:00 討論倒數。公開發言後，點選嫌疑人卡片鎖定目標，再按底部紅色按鈕處決並揭曉身分。'],
        ['結算與 9:16 戰報海報。', '分出勝負後可查看雙詞對照與全員身分，自動頒發「最佳影帝／最雷臥底／最慘背鍋俠／金牌神探」，並以原生 Canvas 離線繪製 ', '720×1280 PNG 戰報海報', '供下載或直接分享至限時動態。'],
        ['音效、計時與裝置提醒。', '音效採 WebAudio 即時合成（不使用無聲音訊防休眠）。手機', '鎖屏、切換 App 或開啟靜音鍵', '時可能聽不到提示音；討論倒數以實際時間差計算，切回前景會顯示正確剩餘秒數。'],
        ['隱私與本機儲存。', '本遊戲全程離線運作，零帳號、零伺服器。本機僅保存語言偏好、音效開關與開局設定（人數、臥底數、題包、暱稱）；', '秘密詞彙只在記憶體中', '，重新整理即清空。分享按鈕只帶出乾淨網址或當次產生的海報圖片。'],
        ['安裝與捷徑。', '直接開啟即可 3 秒開局，無須額外設定 Siri 捷徑；若常在聚會現場遊玩，推薦依下方步驟', '加入主畫面', '離線使用。Beta 試作版目前優先完整提供繁體中文（台灣）與英文介面。']
      ]
    },
    en: {
      brandName: 'Undercover Pass',
      pageTitle: 'Undercover Pass',
      badge: 'Pass-and-Play Party Game',
      subtitle: '3-sec setup · Hold to peek, release to hide',
      cfgPlayers: 'Players & Roles',
      totalPlayers: 'Players (4–10)',
      spyCount: 'Undercovers (1–2)',
      choosePack: 'Pick a Word Pack',
      startBtn: 'Deal Cards',
      shareApp: 'Share with Friends',
      passTo: 'Pass the phone to',
      holdTitle: 'Hold Card to Peek Secret Word',
      holdSub: 'Make sure nobody is peeking! Release to hide immediately.',
      yourWordTag: 'YOUR SECRET WORD',
      releaseHint: 'Release finger to hide',
      mustPeekHint: 'Hold the card above to memorize your word first',
      peekedReady: 'Got it! Ready to pass',
      nextPlayer: 'Got it, Pass to Next →',
      allReady: 'Everyone Ready — Start Discussion!',
      reroll: 'Reroll',
      voteInstruction: 'Tap the most suspicious player to eliminate',
      notSelected: 'None selected',
      selectFirst: 'Select a suspect first',
      executeTarget: (name) => `Eliminate “${name}”`,
      roundTitle: (n) => `Round ${n} Discussion`,
      roundStats: (alive, spies) => `${alive} Alive · ${spies} Undercover left`,
      firstSpeaker: (av, name) => `First Speaker: ${av} ${name}`,
      roleSummary: (civ, spy) => `${civ} Civilians vs ${spy} Spy`,
      packCount: (n) => `${n} curated bilingual pairs`,
      playerDefault: (i) => `Player ${i}`,
      suspectTag: 'TARGET LOCKED',
      aliveTag: 'Alive',
      outCivTag: 'Innocent',
      outSpyTag: 'Caught Spy',
      revCivPill: 'INNOCENT CIVILIAN!',
      revSpyPill: 'UNDERCOVER CAUGHT!',
      revHeadline: (name) => `“${name}” Eliminated!`,
      revCivSub: (remSpy) => `Wrong guess! They were innocent. ${remSpy} undercover(s) still hiding...`,
      revSpySub: (remSpy) => remSpy > 0
        ? `Bullseye! One spy down, ${remSpy} still lurking!`
        : 'Nailed it! The last undercover has been busted!',
      continueNext: 'Next Discussion Round →',
      seeResult: 'Reveal Final Poster 🏆',
      civWinTitle: 'Civilians Win!',
      civWinSub: 'Every undercover was exposed. Justice served!',
      spyWinTitle: 'Undercover Wins!',
      spyWinSub: 'Oscar-worthy acting! The civilians got totally played.',
      civWordLbl: '🛡️ Civilian Word',
      spyWordLbl: '🕵️ Undercover Word',
      fullRoster: 'Full Identity Reveal',
      posterTitle: 'Tonight’s MVP Award Poster',
      savePoster: 'Save Poster (IG Story PNG)',
      sharePoster: 'Share Poster / Invite Friends',
      playAgain: 'Play Again (New Word)',
      backSetup: 'Change Players / Pack',
      renameTitle: 'Edit Player Name',
      restartTitle: 'End current round?',
      restartSub: 'Current progress and dealt words will be cleared and you’ll return to setup.',
      restartConfirm: 'Back to Setup',
      cancel: 'Cancel',
      save: 'Save',
      roleSpy: '🕵️ Spy',
      roleCiv: '🛡️ Civilian',
      survived: 'Survived',
      outRound: (r) => `Out R${r}`,
      awardBestActor: '🏆 Best Actor MVP',
      awardWorstSpy: '🤡 Clumsiest Spy',
      awardScapegoat: '💀 First Scapegoat',
      awardDetective: '🔍 Master Detective',
      toastAuto5: '2 Spies need at least 5 players — set to 5',
      toastAuto1: '4-player games allow 1 Spy — set back to 1',
      toastSaved: 'Poster downloaded! Ready for IG Story',
      toastShared: 'Shared!',
      toastCopied: 'Link copied! Send it to your friends.',
      toastCopyFail: 'Copy manually: ' + PUBLIC_URL,
      toastTimeUp: 'Time is up! Cast your votes now',
      toastNewRound: 'Fresh word dealt!',
      posterBadge: 'UNDERCOVER PASS · PARTY REPORT',
      posterFooter: 'Undercover Pass · peterkuo.github.io/undercover-pass/',
      shareText: 'One-phone pass-and-play Undercover party game — hold to peek, timer & IG Story poster:',
      ariaSoundOn: 'Sound on (tap to mute)',
      ariaSoundOff: 'Sound off (tap to unmute)',
      ariaRestart: 'Return to setup',
      ariaTimerStart: 'Start timer',
      ariaTimerPause: 'Pause timer',
      ariaTimerReset: 'Reset timer',
      ariaMoreApps: 'More apps by TaiOne (opens in a new tab)',
      ariaHoldCard: 'Hold card to reveal secret word, release to hide',
      ariaEditPlayer: (name) => `Edit name for ${name}`,
      ariaDecPlayers: 'Decrease players',
      ariaIncPlayers: 'Increase players',
      ariaDecSpies: 'Decrease undercovers',
      ariaIncSpies: 'Increase undercovers',
      guide: [
        ['Quick setup. ', 'Choose 4–10 players and 1–2 undercovers (4-player games lock to 1 spy to prevent instant ties). Tap any player chip to rename, pick a word pack, and press Deal Cards.'],
        ['Hold-to-peek handoff. ', 'Pass the phone to the named player. ', 'Hold the card', ' to view the secret word and ', 'release to hide it instantly', '. Switching apps or losing focus also hides the card immediately. The Next button unlocks only after peeking.'],
        ['Discussion & voting. ', 'Each round picks a random first speaker (with reroll) and offers a 02:00 discussion timer. Tap a suspect card to lock your choice, then press the red button to eliminate and reveal.'],
        ['9:16 MVP poster. ', 'After the match ends, compare both secret words, see everyone’s role, and download or share a ', '720×1280 PNG Story poster', ' generated offline with HTML5 Canvas.'],
        ['Audio & timer limits. ', 'Sound effects are synthesized on demand with WebAudio (no silent keep-alive audio). ', 'Screen lock, switching apps, or mute mode', ' can silence alerts. The countdown uses real clock timestamps so remaining time stays accurate when returning.'],
        ['Privacy & local storage. ', 'Everything runs offline with no accounts or servers. Only language, sound toggle, and setup options (counts, pack, nicknames) are saved locally. ', 'Secret words stay in memory only', ' and reset on reload. Shared links never contain private game data.'],
        ['Install & shortcuts. ', 'Ready in 3 seconds in any browser — no Siri shortcuts required. For frequent game nights, ', 'add it to your Home Screen', ' below for offline play. This Beta release ships with full English and Traditional Chinese (Taiwan) UI.']
      ]
    }
  };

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
    tick: () => playTone(880, 0.04, 'sine', 0.035)
  };

  // ==================== STATE ====================
  const state = {
    lang: 'en',       // 18-locale shell language for document/help/update strings
    uiLang: 'en',     // Beta game UI language: 'zh-TW' or 'en'
    soundEnabled: true,
    playerCount: 4,
    spyCount: 1,
    selectedPack: 'nightmarket',
    customNames: {},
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
    editingNameIdx: null
  };

  const $ = (id) => document.getElementById(id);
  const screens = {
    setup: $('screen-setup'),
    pass: $('screen-pass'),
    discuss: $('screen-discuss'),
    result: $('screen-result')
  };

  function u(key, ...args) {
    const val = UI[state.uiLang][key];
    return typeof val === 'function' ? val(...args) : val;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function loadPreferences() {
    const savedSound = readStore(STORAGE_SOUND);
    if (savedSound === '0') state.soundEnabled = false;
    const raw = readStore(STORAGE_SETUP);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Number.isInteger(parsed.playerCount) && parsed.playerCount >= 4 && parsed.playerCount <= 10) {
          state.playerCount = parsed.playerCount;
        }
        if (parsed.spyCount === 1 || parsed.spyCount === 2) {
          state.spyCount = parsed.spyCount;
        }
        if (state.playerCount < 5) state.spyCount = 1;
        if (parsed.selectedPack && Object.hasOwn(WORD_PACKS, parsed.selectedPack)) {
          state.selectedPack = parsed.selectedPack;
        }
        if (parsed.customNames && typeof parsed.customNames === 'object' && !Array.isArray(parsed.customNames)) {
          const clean = {};
          for (let i = 0; i < 10; i++) {
            const val = parsed.customNames[i];
            if (typeof val === 'string' && val.trim()) clean[i] = val.trim().slice(0, 12);
          }
          state.customNames = clean;
        }
      } catch { /* Ignore corrupted setup preference */ }
    }
  }

  function saveSetup() {
    writeStore(STORAGE_SETUP, JSON.stringify({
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
    const opts = [
      ['', t.auto],
      ['zh-TW', messages['zh-TW'].name],
      ['en', messages.en.name]
    ];
    for (const [val, label] of opts) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      select.appendChild(opt);
    }
    select.value = (manualVal === 'zh-TW' || manualVal === 'en') ? manualVal : '';
    select.setAttribute('aria-label', t.language);
  }

  function renderGuide() {
    const rows = u('guide');
    const ids = ['guideIntro', 'guideHold', 'guideVote', 'guidePoster', 'guideLimits', 'guidePrivacy', 'guideShortcuts'];
    ids.forEach((id, i) => {
      const p = $(id);
      p.replaceChildren();
      const parts = rows[i];
      parts.forEach((part, idx) => {
        if (idx % 2 === 1 || (i === 0 && idx === 0) || (i === 1 && idx === 0) || (i === 2 && idx === 0) || (i === 3 && idx === 0) || (i === 4 && idx === 0) || (i === 5 && idx === 0) || (i === 6 && idx === 0)) {
          const strong = document.createElement('strong');
          strong.textContent = part;
          p.appendChild(strong);
        } else {
          p.appendChild(document.createTextNode(part));
        }
      });
    });
  }

  function applyLanguage(lang, manualOverride) {
    state.lang = Object.hasOwn(messages, lang) ? lang : 'en';
    state.uiLang = state.lang === 'zh-TW' ? 'zh-TW' : 'en';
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
      if (UI[state.uiLang][key] && typeof UI[state.uiLang][key] === 'string') {
        el.textContent = u(key);
      }
    });

    $('brandName').textContent = u('brandName');
    $('close').setAttribute('aria-label', t.close);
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

    if (typeof manualOverride === 'string') {
      buildLanguageSelect(manualOverride);
    }

    renderGuide();
    renderSetup();
    if (currentScreen === 'pass') renderPassScreen();
    if (currentScreen === 'discuss') renderDiscussScreen();
    if (currentScreen === 'result') renderResultScreen();
  }

  function updateSoundUI() {
    $('btnSound').textContent = state.soundEnabled ? '🔊' : '🔇';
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
    return state.customNames[idx] || u('playerDefault', idx + 1);
  }

  function getAllPairs() {
    return [
      ...WORD_PACKS.nightmarket.pairs,
      ...WORD_PACKS.party.pairs,
      ...WORD_PACKS.comedy.pairs
    ];
  }

  function pickWordPair() {
    const pool = state.selectedPack === 'random'
      ? getAllPairs()
      : WORD_PACKS[state.selectedPack].pairs;

    let available = pool.filter((p) => !state.usedPairKeys.includes(p['zh-TW'][0]));
    if (available.length === 0) {
      state.usedPairKeys = [];
      available = pool;
    }
    const picked = available[Math.floor(Math.random() * available.length)];
    state.usedPairKeys.push(picked['zh-TW'][0]);

    const flip = Math.random() < 0.5;
    return {
      'zh-TW': flip ? [picked['zh-TW'][1], picked['zh-TW'][0]] : [picked['zh-TW'][0], picked['zh-TW'][1]],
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

    const civCount = state.playerCount - state.spyCount;
    $('roleSummaryHint').textContent = u('roleSummary', civCount, state.spyCount);
    $('packCountHint').textContent = u('packCount', getAllPairs().length);

    const chipsWrap = $('playerChips');
    chipsWrap.replaceChildren();
    for (let i = 0; i < state.playerCount; i++) {
      const name = getPlayerName(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'p-chip';
      btn.setAttribute('aria-label', u('ariaEditPlayer', name));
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

    const packGrid = $('packGrid');
    packGrid.replaceChildren();
    Object.keys(WORD_PACKS).forEach((key) => {
      const pack = WORD_PACKS[key];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pack-card' + (state.selectedPack === key ? ' selected' : '');
      card.setAttribute('aria-pressed', String(state.selectedPack === key));
      const emoji = document.createElement('span');
      emoji.className = 'pack-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = pack.emoji;
      const name = document.createElement('span');
      name.className = 'pack-name';
      name.textContent = pack.name[state.uiLang];
      const desc = document.createElement('span');
      desc.className = 'pack-desc';
      desc.textContent = pack.desc[state.uiLang];
      card.append(emoji, name, desc);
      card.addEventListener('click', () => {
        SFX.tap();
        state.selectedPack = key;
        saveSetup();
        renderSetup();
      });
      packGrid.appendChild(card);
    });
  }

  // ==================== MODALS ====================
  function openRenameModal(idx) {
    SFX.tap();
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
    $('renameModal').hidden = true;
    state.editingNameIdx = null;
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

    const pair = state.currentPair[state.uiLang];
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

  // Hold-to-Reveal Logic
  const secretCard = $('secretCard');
  let isHolding = false;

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
      state.hasPeekedCurrent = true;
      $('btnNextPlayer').disabled = false;
      const status = $('peekStatus');
      status.textContent = u('peekedReady');
      status.classList.add('ready');
    }
  }

  function endPeek(silent = false) {
    if (!isHolding) return;
    isHolding = false;
    secretCard.classList.remove('peeking');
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

    $('roundTitle').textContent = u('roundTitle', state.round);
    $('roundStats').textContent = u('roundStats', alivePlayers.length, aliveSpies);

    const speaker = state.players.find((p) => p.id === state.firstSpeakerId && p.alive) || alivePlayers[0];
    if (speaker) {
      $('firstSpeakerText').textContent = u('firstSpeaker', speaker.avatar, speaker.name);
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
    $('btnExecuteText').textContent = selectedPlayer ? u('executeTarget', selectedPlayer.name) : u('selectFirst');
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
      SFX.wrongCiv();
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

    const pair = state.currentPair[state.uiLang];
    $('resCivWord').textContent = pair[0];
    $('resSpyWord').textContent = pair[1];

    const award = computeAward();
    $('awardMiniTag').textContent = `${award.title}: ${award.player.name}`;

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
      st.textContent = p.alive ? u('survived') : u('outRound', p.outRound);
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
    const pair = state.currentPair[state.uiLang];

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
      ctx.textAlign = 'left';
      drawClippedText(ctx, `${p.avatar} ${p.name}`, x + 14, y + 35, w - 122, 21, 15, '700');

      ctx.fillStyle = p.isSpy ? '#FB7185' : '#6EE7B7';
      ctx.font = '800 17px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(p.isSpy ? u('roleSpy') : u('roleCiv'), x + w - 14, y + 34);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8D86A6';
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
      await navigator.clipboard.writeText(PUBLIC_URL);
      showToast(u('toastCopied'));
    } catch {
      showToast(u('toastCopyFail'));
    }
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
    $('revHeadline').textContent = u('revHeadline', target.name);
    $('revSub').textContent = target.isSpy ? u('revSpySub', aliveSpies) : u('revCivSub', aliveSpies);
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

  // Dismiss rename/restart modals on backdrop click or Escape
  $('renameModal').addEventListener('click', (e) => {
    if (e.target === $('renameModal')) closeRenameModal();
  });
  $('restartModal').addEventListener('click', (e) => {
    if (e.target === $('restartModal')) closeRestartModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('renameModal').hidden) closeRenameModal();
    else if (!$('restartModal').hidden) closeRestartModal();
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

  const helpDialog = $('helpDialog');
  $('help').addEventListener('click', () => {
    SFX.tap();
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
