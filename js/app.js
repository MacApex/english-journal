// Justin · 英语探索手记 — Core Application Controller
// Features: 6 Student Study Modules + Janice Teacher Desk + Supabase Real-time Sync + Speech + Inline Diff

(function () {
  const D = window.JOURNAL_DATA;
  const FEED = window.DAILY_FEED || {};
  const ISLAND = window.ISLAND_BANK;
  const Cloud = window.JournalCloud;
  const AUDIO_MAP = window.AUDIO_MANIFEST || {};

  // Merge automated daily feed (extra rules, curated 5-lesson playlist & daily quiz)
  if (FEED.extraRules && typeof FEED.extraRules === "object") {
    Object.assign(D.grammarTracker.rules, FEED.extraRules);
  }
  if (Array.isArray(FEED.activeLessons) && FEED.activeLessons.length) {
    D.lessons = FEED.activeLessons.slice(0, 5);
  } else if (Array.isArray(FEED.extraLessons) && FEED.extraLessons.length) {
    const existingTags = new Set(FEED.extraLessons.map((l) => l[0]));
    D.lessons = [...FEED.extraLessons, ...D.lessons.filter((l) => !existingTags.has(l[0]))].slice(0, 5);
  }
  if (Array.isArray(FEED.dailyQuiz) && FEED.dailyQuiz.length) {
    D.quiz = FEED.dailyQuiz;
  }

  const STORAGE_KEY = "justin-english-journal-v2";
  const QUEUE_KEY = STORAGE_KEY + ":pending";
  const START_DAY = "2026-12-10";
  const LAST_DAY = "2027-08-10";

  // Beijing Date helpers (UTC+8)
  const isoDay = (d) => d.toISOString().slice(0, 10);
  const nowDay = isoDay(new Date(Date.now() + 8 * 3600 * 1000));
  const asDay = (s) => new Date(s + "T00:00:00Z");
  const shiftDay = (s, n) => isoDay(new Date(+asDay(s) + n * 86400000));
  const limitDay = nowDay > LAST_DAY ? LAST_DAY : nowDay;

  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");

  // Phosphor-style crisp inline SVG icons (1.75px stroke)
  const ICONS = {
    speaker: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
    compass: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    book: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    map: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
    pen: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    calendar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    spark: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>`,
    teacher: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`
  };

  // Application State
  const state = {
    tab: "lesson", // 'lesson' | 'island' | 'journal' | 'grammar' | 'practice' | 'calendar' | 'teacher'
    // Local UI filter preferences
    q: "",
    dateFilter: "",
    topicFilter: "",
    fixFilter: "all", // 'all' | 'fixed' | 'perfect'
    vocabFilter: "all", // 'all' | 'todo' | 'learned'
    vocabQuery: "",
    openFolds: {},
    calSelected: limitDay,
    calMonth: limitDay.slice(0, 7),
    reportDate: "",
    eventFilter: "all",
    sfxEnabled: true,
    tourDone: false,

    // Synced learning progress (stored in Supabase learning_progress.progress)
    guide: {},
    draft: "",
    answers: {},
    checked: {},
    learnedWords: [],
    history: {},
    chosenLesson: null
  };

  // Cloud & Auth Runtime State
  const runtime = {
    user: null,
    profile: null, // { id, email, display_name, role: 'student' | 'teacher' }
    studentId: null,
    rev: -1,
    busy: false,
    reading: false,
    conflict: false,
    remoteRow: null,
    pending: null,
    realtimeStatus: "CONNECTING",
    entries: D.entries.slice().reverse(),
    customVocab: [],
    feedback: [],
    reports: [],
    recentEvents: [],
    draftTimer: null
  };

  // Load local UI prefs & pending queue
  function loadLocalCache() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved && typeof saved === "object") {
        Object.assign(state, {
          tab: saved.tab || state.tab,
          q: saved.q || "",
          dateFilter: saved.dateFilter || "",
          topicFilter: saved.topicFilter || "",
          fixFilter: saved.fixFilter || "all",
          vocabFilter: saved.vocabFilter || "all",
          openFolds: saved.openFolds || {},
          sfxEnabled: saved.sfxEnabled !== false,
          tourDone: Boolean(saved.tourDone),
          guide: saved.guide || {},
          draft: saved.draft || "",
          answers: saved.answers || {},
          checked: saved.checked || {},
          learnedWords: Array.isArray(saved.learnedWords) ? saved.learnedWords : [],
          history: saved.history || {}
        });
      }
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "null");
      if (q && typeof q === "object") runtime.pending = q;
    } catch {
      // Ignore storage errors
    }
    state.guide[nowDay] = state.guide[nowDay] || {};
  }

  function saveLocalCache() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        tab: state.tab,
        q: state.q,
        dateFilter: state.dateFilter,
        topicFilter: state.topicFilter,
        fixFilter: state.fixFilter,
        vocabFilter: state.vocabFilter,
        openFolds: state.openFolds,
        sfxEnabled: state.sfxEnabled,
        tourDone: state.tourDone,
        guide: state.guide,
        draft: state.draft,
        answers: state.answers,
        checked: state.checked,
        learnedWords: state.learnedWords,
        history: state.history
      }));
      if (runtime.pending) {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(runtime.pending));
      } else {
        localStorage.removeItem(QUEUE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }

  // Role helpers
  const isLoggedIn = () => Boolean(runtime.user && runtime.profile);
  const isTeacher = () => runtime.profile?.role === "teacher";
  const isStudent = () => runtime.profile?.role === "student";
  const canEditProgress = () => (isStudent() || isTeacher()) && runtime.rev >= 0 && !runtime.conflict;

  // Toast helper
  function toast(message, kind = "default") {
    const stack = $("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast" + (kind === "success" ? " toast-success" : kind === "warn" ? " toast-warn" : "");
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 220ms ease";
      setTimeout(() => el.remove(), 240);
    }, 2800);
  }

  // Sync status pill helper
  function setSyncPill(text, mode = "idle") {
    const pill = $("syncPill");
    const label = $("syncText");
    if (label) label.textContent = text;
    if (pill) pill.dataset.state = mode;
    const detail = $("modalSyncDetail");
    if (detail) detail.textContent = text;
  }

  // =========================================================================
  // Neural TTS Audio Engine (edge-tts M4A + Web Speech Fallback) & Game SFX
  // =========================================================================
  let currentAudio = null;
  let audioCtx = null;

  function normAudioKey(text) {
    return String(text || "")
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/（[^）]*）/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function clearSpeakingButtons() {
    document.querySelectorAll(".audio-btn.speaking").forEach((b) => b.classList.remove("speaking"));
  }

  function speakEnglish(text, btn, rate = 1.0) {
    const raw = String(text || "").trim();
    if (!raw) return;

    // Stop any previous audio or speech
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    clearSpeakingButtons();

    const key = normAudioKey(raw);
    const clipUrl = AUDIO_MAP[key] || AUDIO_MAP[raw.trim().toLowerCase()];

    if (clipUrl) {
      const audio = new Audio(clipUrl);
      audio.playbackRate = rate;
      currentAudio = audio;
      if (btn) btn.classList.add("speaking");
      audio.onended = () => {
        if (btn) btn.classList.remove("speaking");
        if (currentAudio === audio) currentAudio = null;
      };
      audio.onerror = () => {
        if (btn) btn.classList.remove("speaking");
        if (currentAudio === audio) currentAudio = null;
        speakWebSpeechFallback(raw, btn, rate);
      };
      audio.play().catch(() => {
        if (btn) btn.classList.remove("speaking");
        speakWebSpeechFallback(raw, btn, rate);
      });
      return;
    }

    speakWebSpeechFallback(raw, btn, rate);
  }

  function speakWebSpeechFallback(text, btn, rate = 1.0) {
    if (!("speechSynthesis" in window)) {
      toast("当前浏览器不支持语音朗读。", "warn");
      return;
    }
    const clean = String(text || "").replace(/_+/g, " blank ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-US";
    utter.rate = Math.max(0.6, Math.min(1.2, 0.92 * rate));
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en-US/i.test(v.lang) && /Samantha|Alex|Google US|Natural/i.test(v.name)) ||
      voices.find((v) => /en-US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    if (btn) btn.classList.add("speaking");
    utter.onend = () => btn && btn.classList.remove("speaking");
    utter.onerror = () => btn && btn.classList.remove("speaking");
    window.speechSynthesis.speak(utter);
  }

  function playSfx(kind) {
    if (!state.sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const tone = (freq, start, dur, type = "triangle", vol = 0.09) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.linearRampToValueAtTime(vol, now + start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };
      if (kind === "correct") {
        tone(523.25, 0, 0.14);
        tone(659.25, 0.08, 0.18);
        tone(783.99, 0.16, 0.24);
      } else if (kind === "wrong") {
        tone(310, 0, 0.12, "sine", 0.07);
        tone(250, 0.1, 0.16, "sine", 0.06);
      } else if (kind === "levelup") {
        tone(523.25, 0, 0.12);
        tone(659.25, 0.09, 0.12);
        tone(783.99, 0.18, 0.14);
        tone(1046.5, 0.28, 0.34);
      } else if (kind === "pop") {
        tone(620, 0, 0.08, "sine", 0.06);
      }
    } catch {
      // Non-critical SFX
    }
  }

  function cheerMascot() {
    const wrap = $("mascotWrap");
    if (!wrap) return;
    wrap.classList.remove("cheer");
    void wrap.offsetWidth;
    wrap.classList.add("cheer");
    setTimeout(() => wrap.classList.remove("cheer"), 600);
  }

  function burstStars(originEl) {
    const layer = $("fxLayer");
    if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = originEl?.getBoundingClientRect?.() || { left: window.innerWidth / 2, top: window.innerHeight / 3, width: 0, height: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ["#F59E0B", "#16A368", "#0EA5B7", "#F05A46", "#FBBF24"];
    const glyphs = ["★", "✦", "★", "●", "✦"];
    for (let i = 0; i < 9; i++) {
      const el = document.createElement("span");
      el.className = "fx-star";
      el.textContent = glyphs[i % glyphs.length];
      const angle = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.4;
      const dist = 48 + Math.random() * 58;
      el.style.left = `${cx}px`;
      el.style.top = `${cy}px`;
      el.style.color = colors[i % colors.length];
      el.style.setProperty("--dx", `${Math.round(Math.cos(angle) * dist)}px`);
      el.style.setProperty("--dy", `${Math.round(Math.sin(angle) * dist - 22)}px`);
      el.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 260)}deg`);
      layer.appendChild(el);
      setTimeout(() => el.remove(), 860);
    }
  }

  function computePlayerXP() {
    const entryXp = runtime.entries.length * 20;
    const vocabXp = state.learnedWords.length * 15;
    let lessonSteps = 0;
    for (const [d, dayMap] of Object.entries(state.guide || {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !dayMap) continue;
      for (const [k] of D.lessons) {
        lessonSteps += lessonScore(dayMap[k]);
      }
    }
    const allRuns = [...(arcade().voyages || []), arcade().island].filter(Boolean);
    let islandStars = 0;
    for (const r of allRuns) {
      islandStars += (r.tries || []).filter((t) => t?.[0]?.ok).length;
    }
    const quizOk = D.quiz.filter(([, exp], i) => state.checked[i] && (state.answers[i] || "").trim().toLowerCase() === exp.toLowerCase()).length;
    const totalXp = entryXp + vocabXp + lessonSteps * 25 + islandStars * 10 + quizOk * 20;
    const level = Math.floor(totalXp / 200) + 1;
    const inLevel = totalXp % 200;
    const titles = ["见习探险家", "词汇小水手", "句型航海家", "语法探险队长", "代词岛船长", "英语岛屿大师", "传奇英语领航员"];
    return {
      totalXp,
      level,
      inLevel,
      nextLevelXp: 200,
      pct: Math.min(100, Math.round((inLevel / 200) * 100)),
      title: titles[Math.min(titles.length - 1, level - 1)]
    };
  }

  function audioWavesMarkup() {
    return `<span class="audio-waves" aria-hidden="true"><i></i><i></i><i></i></span>`;
  }

  // Word-level inline diff renderer for Original vs Corrected sentences
  function renderSentenceDiff(original, corrected) {
    if (!corrected || corrected === original) return esc(corrected || original);
    const a = original.split(/(\s+)/);
    const b = corrected.split(/(\s+)/);
    const m = a.length;
    const n = b.length;
    // Small DP LCS on tokens
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    const out = [];
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) {
        out.push(esc(b[j]));
        i++;
        j++;
      } else if (j < n && (i === m || dp[i][j + 1] >= dp[i + 1][j])) {
        const tok = b[j];
        out.push(tok.trim() ? `<span class="diff-add">${esc(tok)}</span>` : esc(tok));
        j++;
      } else {
        i++;
      }
    }
    return out.join("");
  }

  // =========================================================================
  // Vocabulary & Grammar Aggregation Helpers
  // =========================================================================
  function allVocabWords() {
    const map = new Map();
    for (const [w, m] of D.words) map.set(w, { word: w, meaning: m, custom: false });
    for (const w of Object.values(D.vocab).flat()) {
      if (!map.has(w)) map.set(w, { word: w, meaning: "", custom: false });
    }
    for (const item of runtime.customVocab) {
      map.set(item.word, { word: item.word, meaning: item.meaning, addedDate: item.added_date, custom: true });
    }
    return [...map.values()];
  }

  function arcade() {
    state.guide.arcade = state.guide.arcade || {};
    return state.guide.arcade;
  }

  function islandEvidenceFromArcade(a = {}) {
    const events = new Map();
    const runs = [...(a.voyages || []), a.island, ...(a.drills || [])].filter(Boolean);
    for (const run of runs) {
      (run.tries || []).forEach((attempts, i) => {
        const q = run.route?.[i];
        if (!ISLAND.quests[q] || !attempts?.length) return;
        const [k, p, line, cn] = ISLAND.quests[q];
        const word = ISLAND.words[p][k];
        const okIdx = attempts.findIndex((t) => t.ok);
        const wrong = attempts.slice(0, okIdx < 0 ? attempts.length : okIdx);
        if (!wrong.length) return;
        const match = wrong.find((t) =>
          ISLAND.words[p].some((v) => v.toLowerCase() === t.word.trim().toLowerCase() && v !== word)
        );
        const t = match || wrong[0];
        const id = "island-" + (run.uid || run.round) + "-" + i + "-" + q;
        const fill = (x) =>
          line.replace("_", () => (line.startsWith("_") ? x.charAt(0).toUpperCase() + x.slice(1) : x));
        events.set(id, {
          id,
          date: t.date || run.day || nowDay,
          questionId: q,
          topic: "代词岛",
          original: fill(t.word.trim()),
          corrected: fill(word),
          answer: t.word,
          question: line,
          cn,
          note: cn + " " + ISLAND.hints[k],
          grammarErrors: match ? [ISLAND.rules[k]] : []
        });
      });
    }
    return [...events.values()].sort((x, y) => x.date.localeCompare(y.date));
  }

  function computeGrammarSnapshot() {
    const G = D.grammarTracker;
    const rules = { ...G.rules };
    const counts = {};
    // Base counts from entries (including newly added entries!)
    for (const [k, ids] of Object.entries(G.counts)) {
      counts[k] = new Set(ids);
    }
    for (const e of runtime.entries) {
      for (const tag of e.grammarErrors || []) {
        counts[tag] = counts[tag] || new Set();
        counts[tag].add(e.id);
      }
    }
    // Merge Pronoun Island evidence
    const evMap = new Map((G.islandEvidence || []).map((e) => [e.id, e]));
    for (const e of islandEvidenceFromArcade(arcade())) {
      evMap.set(e.id, e);
    }
    const islandEvents = [...evMap.values()].sort((a, b) => a.date.localeCompare(b.date));

    const archive = { ...G.archive };
    ISLAND.rules.forEach((key, k) => {
      rules[key] = "代词岛 · " + ISLAND.types[k];
      counts[key] = counts[key] || new Set();
      islandEvents
        .filter((e) => e.grammarErrors.includes(key))
        .forEach((e) => counts[key].add(e.id));
    });

    const finalCounts = {};
    for (const [k, set] of Object.entries(counts)) {
      const arr = [...set];
      if (!arr.length) continue;
      finalCounts[k] = arr;
      if (arr.length >= (G.threshold || 3)) {
        const prev = archive[k];
        if (!prev || arr.some((id) => !prev.evidenceIds?.includes(id))) {
          archive[k] = {
            ...prev,
            status: "待复盘",
            archivedOn: prev?.archivedOn || evMap.get(arr[2])?.date || nowDay,
            evidenceIds: arr
          };
        }
      }
    }
    return { rules, counts: finalCounts, archive, reviews: G.reviews || [], islandEvents, threshold: G.threshold || 3 };
  }

  // Lesson helpers
  const lessonScore = (a) => (a?.finished ? 3 : a?.pass ? 2 : a?.ok ? 1 : 0);
  const todayBank = () => {
    state.guide[nowDay] = state.guide[nowDay] || {};
    return state.guide[nowDay];
  };

  function getScheduledLessonIndex() {
    const g = computeGrammarSnapshot();
    const cycle = Math.max(0, Math.round((asDay(nowDay) - asDay("2026-12-16")) / 86400000));
    const rank = D.lessons
      .map((l, i) => ({ i, n: (g.counts[l[0]] || []).length, due: g.archive[l[0]]?.status === "待复盘" }))
      .sort((a, b) => Number(b.due) - Number(a.due) || b.n - a.n || a.i - b.i);
    const recent = Object.entries(state.guide)
      .filter(([d]) => d < nowDay && /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort(([a], [b]) => b.localeCompare(a));
    const retry = rank.find(({ i }) => {
      const k = D.lessons[i][0];
      const prev = recent.find(([, v]) => v?.[k]);
      return prev && prev[1][k].missed && !prev[1][k].pass;
    });
    return retry?.i ?? rank[cycle % rank.length].i;
  }

  function getActiveLessonIndex() {
    const maxIdx = Math.max(0, D.lessons.length - 1);
    if (typeof state.chosenLesson === "number" && state.chosenLesson <= maxIdx) return state.chosenLesson;
    if (typeof todayBank().selected === "number" && todayBank().selected <= maxIdx) return todayBank().selected;
    return Math.min(maxIdx, getScheduledLessonIndex());
  }

  function dayActivityCount(d) {
    const entryCount = runtime.entries.filter((e) => e.date === d).length;
    const draftCount = state.history?.[d]?.draft?.trim() ? 1 : 0;
    const lessonCount = D.lessons.filter(([k]) => state.guide?.[d]?.[k]?.text?.trim()).length;
    const islandCount = [
      ...(arcade().voyages || []),
      arcade().island
    ].filter((r) => r?.day === d && (r.tries || []).length > 0).length;
    return entryCount + draftCount + lessonCount + islandCount;
  }

  // =========================================================================
  // Supabase Real-time Sync Engine
  // =========================================================================
  function canonical(x) {
    if (Array.isArray(x)) return x.map(canonical);
    if (x && typeof x === "object") {
      return Object.fromEntries(Object.keys(x).sort().map((k) => [k, canonical(x[k])]));
    }
    return x;
  }

  function buildProgressSnapshot() {
    return {
      guide: structuredClone(state.guide),
      draft: state.draft,
      answers: { ...state.answers },
      checked: { ...state.checked },
      learned: [...state.learnedWords],
      history: structuredClone(state.history || {})
    };
  }

  function hydrateProgress(p) {
    const data = p && typeof p === "object" ? structuredClone(p) : {};
    state.guide = data.guide || {};
    state.guide[nowDay] = state.guide[nowDay] || {};
    state.draft = data.draft || "";
    state.answers = data.answers || {};
    state.checked = data.checked || {};
    state.learnedWords = Array.isArray(data.learned) ? data.learned : [];
    state.history = data.history || {};
    if (typeof state.guide[nowDay].selected === "number") {
      state.chosenLesson = state.guide[nowDay].selected;
    }
    saveLocalCache();
  }

  async function pullCloudProgress(silent = false) {
    if (runtime.reading || runtime.busy || runtime.conflict) return;
    runtime.reading = true;
    try {
      const row = await Cloud.fetchProgress();
      if (row.student_id) runtime.studentId = row.student_id;
      if (runtime.busy || row.version < runtime.rev) return;

      if (runtime.pending && isLoggedIn()) {
        if (runtime.rev < 0) hydrateProgress(runtime.pending.progress);
        if (row.version !== runtime.pending.version) {
          if (JSON.stringify(canonical(row.progress)) === JSON.stringify(canonical(runtime.pending.progress))) {
            runtime.rev = row.version;
            runtime.pending = null;
            hydrateProgress(row.progress);
            setSyncPill("已实时同步", "synced");
          } else {
            runtime.remoteRow = row;
            runtime.conflict = true;
            $("conflictBanner").hidden = false;
            setSyncPill("版本冲突", "error");
          }
          renderAll();
          return;
        }
        runtime.rev = row.version;
        renderAll();
        flushPendingSync();
        return;
      }

      if (row.version !== runtime.rev) {
        runtime.rev = row.version;
        hydrateProgress(row.progress);
        renderAll();
      }
      if (!silent) {
        const timeStr = row.updated_at ? new Date(row.updated_at).toTimeString().slice(0, 8) : "";
        setSyncPill(isLoggedIn() ? `已同步 ${timeStr}` : "云端只读", isLoggedIn() ? "synced" : "idle");
      }
    } catch {
      setSyncPill(runtime.pending ? "待同步 · 将重试" : "云端连接失败", "error");
    } finally {
      runtime.reading = false;
    }
  }

  async function flushPendingSync() {
    if (runtime.busy || !runtime.pending || !isLoggedIn() || runtime.conflict) return;
    runtime.busy = true;
    const sent = runtime.pending;
    let shouldRetry = false;
    try {
      setSyncPill("同步中…", "syncing");
      const res = await Cloud.saveProgressOptimistic(sent.version, sent.progress, runtime.user?.id);
      if (res.conflict) {
        setSyncPill("正在核对版本…", "syncing");
        runtime.busy = false;
        setTimeout(() => pullCloudProgress(false), 150);
        return;
      }
      runtime.rev = res.row.version;
      if (sent === runtime.pending) {
        runtime.pending = null;
        setSyncPill("已同步 " + new Date().toTimeString().slice(0, 8), "synced");
      } else {
        runtime.pending.version = runtime.rev;
        shouldRetry = true;
      }
      saveLocalCache();
    } catch {
      setSyncPill("同步重试中…", "error");
    } finally {
      runtime.busy = false;
      if (shouldRetry) flushPendingSync();
    }
  }

  function commitProgressChange(eventMeta) {
    if (!canEditProgress()) {
      toast("请先登录 Justin 账号后再保存修改。", "warn");
      openAuthModal();
      return false;
    }
    // Update daily snapshot history
    state.history = {
      ...state.history,
      [nowDay]: {
        draft: state.draft,
        answers: { ...state.answers },
        checked: { ...state.checked },
        learned: [...state.learnedWords],
        at: new Date().toISOString()
      }
    };
    const snap = buildProgressSnapshot();
    runtime.pending = { version: runtime.rev, progress: snap };
    saveLocalCache();
    setSyncPill("正在同步…", "syncing");
    flushPendingSync();

    // Also record granular event to practice_events for Janice's real-time feed
    if (eventMeta) {
      Cloud.logPracticeEvent({
        studentId: runtime.studentId || (isStudent() ? runtime.user.id : null),
        actorId: runtime.user.id,
        eventType: eventMeta.eventType,
        module: eventMeta.module,
        itemKey: eventMeta.itemKey || null,
        payload: eventMeta.payload || {},
        isCorrect: eventMeta.isCorrect
      });
    }
    return true;
  }

  async function refreshAuxiliaryTables() {
    const [entries, feedback, vocab, reports, events] = await Promise.all([
      Cloud.fetchJournalEntries(),
      Cloud.fetchTeacherFeedback(),
      Cloud.fetchCustomVocab(),
      Cloud.fetchDailyReports(30),
      isLoggedIn() ? Cloud.fetchRecentEvents(60) : Promise.resolve([])
    ]);
    if (Array.isArray(entries) && entries.length) {
      runtime.entries = entries;
    }
    runtime.feedback = feedback || [];
    runtime.customVocab = vocab || [];
    runtime.reports = reports || [];
    runtime.recentEvents = events || [];
    renderAll();
  }

  // =========================================================================
  // Pronoun Island Engine (600 A1 Prompts, Adaptive Weighted Voyages)
  // =========================================================================
  function shuffleList(arr) {
    const list = arr.slice();
    for (let j = list.length - 1; j > 0; j--) {
      const a = Math.floor(Math.random() * (j + 1));
      [list[a], list[j]] = [list[j], list[a]];
    }
    return list;
  }

  function islandFocusStats(history) {
    const stats = ISLAND.types.map((name, k) => ({ name, k, total: 0, wrong: 0, people: [] }));
    for (const run of (history || []).filter((r) => !r.review).slice(-6)) {
      (run.tries || []).forEach((t, i) => {
        if (!t?.length) return;
        const [k, p] = ISLAND.quests[run.route[i]];
        const s = stats[k];
        s.total++;
        if (!t[0].ok) {
          s.wrong++;
          s.people.push(p);
        }
      });
    }
    return stats
      .filter((s) => s.wrong >= 2 && s.wrong / s.total >= 0.25)
      .sort((a, b) => b.wrong / (b.total + 2) - a.wrong / (a.total + 2));
  }

  function createVoyage(reviewOf = null) {
    const history = arcade().voyages || [];
    const weak = islandFocusStats(history);
    const recent = new Map();
    const seen = new Map();
    history.forEach((run, j) =>
      (run.route || []).forEach((id) => {
        recent.set(ISLAND.quests[id][2], j);
        seen.set(id, j);
      })
    );

    const plan = [];
    if (reviewOf) {
      reviewOf.forEach((id) => plan.push(ISLAND.quests[id].slice(0, 2)));
    } else {
      for (let stage = 0; stage < 3; stage++) {
        const types = [0, 1, 2, 3];
        if (stage && weak.length) {
          const target = weak[(stage - 1) % weak.length];
          const other = shuffleList(types.filter((k) => !weak.some((s) => s.k === k))).sort(
            (a, b) => plan.filter((v) => v[0] === b).length - plan.filter((v) => v[0] === a).length
          )[0];
          if (other !== undefined) types[other] = target.k;
        }
        for (const k of shuffleList(types)) {
          const fav = weak.find((s) => s.k === k)?.people;
          plan.push([
            k,
            fav && plan.filter((v) => v[0] === k).length % 2 === 0
              ? fav[Math.floor(Math.random() * fav.length)]
              : null
          ]);
        }
      }
    }

    const used = new Set();
    const route = [];
    const orders = [];
    for (const [k, p] of plan) {
      const candidates = shuffleList(
        ISLAND.quests.map((_, j) => j).filter((j) => ISLAND.quests[j][0] === k && !used.has(ISLAND.quests[j][2]))
      );
      const rank = (j) => {
        const last = recent.get(ISLAND.quests[j][2]) ?? -100;
        return (
          (last >= history.length - 2 ? 10000 : 0) +
          (p != null && ISLAND.quests[j][1] !== p ? 1000 : 0) +
          (seen.has(j) ? 100 : 0) +
          Math.max(-10, last - history.length)
        );
      };
      candidates.sort((a, b) => rank(a) - rank(b));
      const id = candidates[0];
      used.add(ISLAND.quests[id][2]);
      route.push(id);
      orders.push(shuffleList([...new Set(ISLAND.words[ISLAND.quests[id][1]])]));
    }

    return {
      route,
      orders,
      focus: weak.slice(0, 2).map((s) => s.name),
      i: 0,
      tries: [],
      input: "",
      review: Boolean(reviewOf),
      round: history.length + 1,
      day: nowDay
    };
  }

  function startIslandDrill(typeIdx) {
    if (!canEditProgress()) {
      openAuthModal();
      return;
    }
    const g = computeGrammarSnapshot();
    const recent = g.islandEvents.filter((e) => e.grammarErrors.includes(ISLAND.rules[typeIdx])).at(-1);
    const a = arcade();
    const prevId = a.drills?.at(-1)?.route?.[0];
    const pool = ISLAND.quests
      .map((_, i) => i)
      .filter((i) => {
        if (ISLAND.quests[i][0] !== typeIdx) return false;
        if (recent && ISLAND.quests[i][1] !== ISLAND.quests[recent.questionId][1]) return false;
        if (recent && ISLAND.quests[i][2] === recent.question) return false;
        return i !== prevId;
      });
    const id = shuffleList(pool)[0] ?? ISLAND.quests.findIndex((q) => q[0] === typeIdx);
    const drill = { uid: "drill-" + crypto.randomUUID(), day: nowDay, route: [id], tries: [], input: "" };
    a.drills = [...(a.drills || []), drill];
    commitProgressChange({
      eventType: "island_drill_start",
      module: "pronoun_island",
      itemKey: ISLAND.rules[typeIdx],
      payload: { question: ISLAND.quests[id][2], cn: ISLAND.quests[id][3] }
    });
    renderView();
    setTimeout(() => $("drillForm")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  // =========================================================================
  // Top Chrome, Teacher Banner, Pulse KPI Strip & Tab Rail
  // =========================================================================
  function renderChrome() {
    const roleBadge = $("roleBadge");
    const authTrigger = $("authTrigger");

    // Update SFX toggle & first-visit tour hint dot
    const sfxBtn = $("sfxToggleBtn");
    const sfxIcon = $("sfxIcon");
    if (sfxBtn && sfxIcon) {
      sfxBtn.setAttribute("aria-pressed", String(state.sfxEnabled));
      sfxIcon.textContent = state.sfxEnabled ? "🔊" : "🔇";
    }
    const tourBtn = $("tourStartBtn");
    if (tourBtn) {
      tourBtn.classList.toggle("pulse-hint", !state.tourDone);
    }

    // Update compact Header Level, XP & Streak
    const xp = computePlayerXP();
    const allDays = [...new Set([...runtime.entries.map((e) => e.date), ...Object.keys(state.history || {})])].filter(
      (d) => d >= START_DAY && d <= limitDay && dayActivityCount(d) > 0
    );
    if ($("levelBadge")) $("levelBadge").textContent = `Lv.${xp.level}`;
    if ($("xpFill")) $("xpFill").style.width = `${Math.max(10, xp.pct)}%`;
    if ($("xpLabel")) $("xpLabel").textContent = `${xp.totalXp} XP`;
    if ($("headerXpPill")) $("headerXpPill").title = `Lv.${xp.level} ${xp.title} · 距升级还差 ${xp.nextLevelXp - xp.inLevel} XP`;
    if ($("headerStreak")) $("headerStreak").textContent = `🔥 ${allDays.length}天`;

    const quickAddBtn = $("quickAddEntryBtn");
    if (quickAddBtn) {
      quickAddBtn.hidden = !isLoggedIn();
      quickAddBtn.onclick = openEntryModal;
    }

    if (isTeacher()) {
      roleBadge.className = "role-badge role-teacher";
      roleBadge.textContent = "🎓 Janice";
      authTrigger.textContent = "Janice";
      authTrigger.className = "btn btn-amber btn-sm";
    } else if (isStudent()) {
      roleBadge.className = "role-badge role-student";
      roleBadge.textContent = "🧭 Justin";
      authTrigger.textContent = "Justin";
      authTrigger.className = "btn btn-soft btn-sm";
    } else {
      roleBadge.className = "role-badge role-guest";
      roleBadge.textContent = "只读预览";
      authTrigger.textContent = "登录账号";
      authTrigger.className = "btn btn-primary btn-sm";
    }

    // Primary Tab Rail
    const vocabList = allVocabWords();
    const learnedCount = vocabList.filter((v) => state.learnedWords.includes(v.word)).length;
    const finishedLessons = D.lessons.filter(([k]) => todayBank()[k]?.finished).length;
    const islandRun = arcade().island;
    const islandTotal = islandRun?.route?.length || 12;
    const g = computeGrammarSnapshot();
    const dueCount = Object.values(g.archive).filter((a) => a.status === "待复盘").length;
    const hasTodayReport = runtime.reports.some((r) => r.report_date === nowDay);
    const navItems = [
      { id: "lesson", label: "🎯 今日关卡", count: `${finishedLessons}/${D.lessons.length}` },
      { id: "island", label: "⛵ 代词岛", count: islandRun ? `${islandRun.i}/${islandTotal}` : "600题" },
      { id: "journal", label: "📖 冒险手记", count: String(runtime.entries.length) },
      { id: "grammar", label: "🗺️ 语法地图", count: dueCount ? `${dueCount}待复盘` : String(Object.keys(g.counts).length) },
      { id: "practice", label: "🎒 词汇与写作", count: `${learnedCount}/${vocabList.length}` },
      { id: "reports", label: "📋 每日反馈", count: hasTodayReport ? "今日新" : String(runtime.reports.length) },
      { id: "calendar", label: "📅 航海日历", count: `${allDays.length}天` }
    ];
    if (isTeacher()) {
      navItems.push({ id: "teacher", label: "🎓 教师指挥台", count: "Janice", teacher: true });
    }

    $("primaryNav").innerHTML = navItems
      .map(
        (item) => `
        <button type="button" class="tab-btn ${item.teacher ? "tab-teacher" : ""}" data-tab="${item.id}" role="tab" aria-selected="${state.tab === item.id}">
          <span>${item.label}</span>
          <span class="tab-count">${esc(item.count)}</span>
        </button>
      `
      )
      .join("");
    $("primaryNav").querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });
    const activeTabBtn = $("primaryNav").querySelector('[aria-selected="true"]');
    if (activeTabBtn) {
      activeTabBtn.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }

  function switchTab(tabId) {
    if (tabId === "teacher" && !isTeacher()) {
      toast("请使用 Janice 教师账号登录以访问教师工作台。", "warn");
      openAuthModal();
      return;
    }
    state.tab = tabId;
    saveLocalCache();
    history.replaceState(null, "", location.pathname + (tabId === "island" ? "#island" : ""));
    renderChrome();
    renderView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderLockBanner() {
    if (canEditProgress()) return "";
    if (runtime.conflict) {
      return `<div class="lock-notice"><span>请先处理页面顶部的版本冲突，再继续作答。</span></div>`;
    }
    if (!isLoggedIn()) {
      return `
        <div class="lock-notice">
          <span>当前为云端只读预览模式。登录后，每一次答题与修改都会实时同步保存到 Supabase。</span>
          <button type="button" class="btn btn-primary btn-sm" data-open-auth="1">立即登录账号</button>
        </div>
      `;
    }
    return `<div class="lock-notice"><span>正在拉取云端最新进度…</span></div>`;
  }

  function bindAuthButtons(root) {
    root.querySelectorAll("[data-open-auth]").forEach((btn) => {
      btn.onclick = openAuthModal;
    });
  }

  // =========================================================================
  // Tab 1: 今日练习 (Daily Guided 3-Step Lesson)
  // =========================================================================
  function renderLessonTab() {
    const view = $("view");
    const scheduled = getScheduledLessonIndex();
    const chosen = getActiveLessonIndex();
    const [tag, name, question, line, opts, ans, reason, gap, solution, hint, promptText, vocab, checklist] =
      D.lessons[chosen];

    const bank = todayBank();
    bank[tag] = bank[tag] || {};
    const log = bank[tag];
    const level = lessonScore(log);
    const step = log.step ?? Math.min(level, 2);
    const locked = !canEditProgress();
    const g = computeGrammarSnapshot();
    const srcEntry = runtime.entries.find((e) => (e.grammarErrors || []).includes(tag));

    const renderPromptBox = (text, speakText) => `
      <div class="prompt-stage">
        <div class="english-display">${esc(text).replace("___", '<span class="blank-slot">___</span>')}</div>
        <button type="button" class="audio-btn" data-speak="${esc(speakText || text)}">${ICONS.speaker} <span>听读音</span> ${audioWavesMarkup()}</button>
      </div>
    `;

    let stepContent = "";
    if (step === 0) {
      const resolvedLine = log.ok ? line.replace("___", opts[ans] === "不填" ? "" : opts[ans]) : line;
      stepContent = `
        <div class="stack-md">
          <h3 style="font-size:18px;line-height:28px">${esc(question)}</h3>
          ${renderPromptBox(line, resolvedLine)}
          <div class="choice-grid">
            ${opts
              .map(
                (o, i) => `
                <button type="button" class="choice-btn ${log.pick === i ? (i === ans ? "is-correct" : "is-wrong") : ""}"
                  data-choice="${i}" ${locked || log.ok ? "disabled" : ""}>
                  <span class="choice-key">${String.fromCharCode(65 + i)}</span>
                  <span>${esc(o)}</span>
                </button>`
              )
              .join("")}
          </div>
          <div role="status">
            ${
              log.pick === undefined
                ? `<p class="section-desc">按键盘 1 / 2 / 3 或点击选项作答，答错可以再试。</p>`
                : `<div class="callout ${log.ok ? "callout-success" : "callout-warn"}"><strong>${log.ok ? "选对了！" : "再想一想："}</strong> ${esc(reason)}</div>`
            }
          </div>
          ${log.ok ? `<div class="row"><button type="button" class="btn btn-primary" id="nextStepBtn">进入第 2 步：填一填 →</button></div>` : ""}
        </div>
      `;
    } else if (step === 1) {
      const resolvedGap = log.pass ? gap.replace("___", solution) : gap;
      stepContent = `
        <div class="stack-md">
          <h3 style="font-size:18px;line-height:28px">换个情境，补上缺少的英文词</h3>
          ${renderPromptBox(gap, resolvedGap)}
          <form id="gapForm" class="row">
            <input id="gapInput" style="flex:1;min-width:180px;min-height:44px" autocomplete="off" spellcheck="false"
              placeholder="输入一个英文单词…" value="${esc(log.input || "")}" ${locked || log.pass ? "disabled" : ""}>
            ${log.pass ? "" : `<button type="submit" class="btn btn-primary" ${locked ? "disabled" : ""}>检查答案</button>`}
          </form>
          <div id="gapMsg" role="status" class="stack-sm">
            ${
              log.pass
                ? `<div class="callout callout-success"><strong>答对了！</strong> ${esc(hint)}</div>
                   <div class="row"><button type="button" class="btn btn-primary" id="nextStepBtn">进入第 3 步：自己造句 →</button></div>`
                : log.missed
                  ? `<div class="callout callout-warn"><strong>提示：</strong> ${esc(hint)} 再试一次吧。</div>
                     <details class="card-subtle" style="padding:12px 16px"><summary style="cursor:pointer;font-weight:600;font-size:14px">查看参考答案</summary><p style="margin-top:8px;font-family:var(--font-mono);font-weight:700;color:var(--accent)">${esc(solution)}</p></details>`
                  : ""
            }
          </div>
        </div>
      `;
    } else {
      const wordCount = (log.text || "").trim() ? (log.text || "").trim().split(/\s+/).length : 0;
      stepContent = `
        <div class="stack-md">
          <div>
            <h3 style="font-size:18px;line-height:28px">${esc(promptText)}</h3>
            <p class="section-desc">可用词汇提示：${esc(vocab)}</p>
          </div>
          <div class="field">
            <textarea id="mineTextarea" rows="4" placeholder="用自己的真实经历写 1~2 句英文…" ${locked ? "disabled" : ""}>${esc(log.text || "")}</textarea>
            <div class="row-between">
              <span class="section-desc" style="margin:0;font-family:var(--font-mono)" id="mineWordCount">${wordCount} words</span>
              ${(log.text || "").trim() ? `<button type="button" class="audio-btn" id="speakMineBtn">${ICONS.speaker} 试听我的句子</button>` : ""}
            </div>
          </div>
          <label class="check-row">
            <input id="reviewedCheck" type="checkbox" ${log.reviewed ? "checked" : ""} ${locked ? "disabled" : ""}>
            <span>${esc(checklist)}</span>
          </label>
          <div id="finalMsg" role="status">
            ${
              log.finished
                ? `<div class="callout callout-success"><strong>已完成今日自查并实时同步！</strong> Janice 老师已可在教师工作台看到你的句子。</div>`
                : ""
            }
          </div>
          <div class="row">
            <button type="button" class="btn btn-primary" id="finishLessonBtn" ${locked ? "disabled" : ""}>
              ${log.finished ? "复制我的句子" : "完成自查并同步"}
            </button>
            ${log.finished ? `<button type="button" class="btn btn-secondary" id="nextLessonBtn">练下一个专项 →</button>` : ""}
          </div>
        </div>
      `;
    }

    view.innerHTML = `
      ${renderLockBanner()}
      ${FEED.summary ? `<div class="callout callout-success" style="margin-bottom:16px"><strong>✨ 每日智能更新（${esc(FEED.updatedDate || nowDay)}）：</strong>${esc(FEED.summary)}</div>` : ""}
      <div class="lesson-layout">
        <section class="card">
          <div class="row-between" style="margin-bottom:8px">
            <span class="tag ${chosen === scheduled ? "tag-accent" : ""}">${chosen === scheduled ? "今日推荐专项" : "专项练习"} · 约 5 分钟</span>
            <span class="tag tag-success" style="font-family:var(--font-mono)">进度 ${level} / 3</span>
          </div>
          <h2 style="font-size:24px;line-height:32px">${esc(name)}</h2>
          <div class="stepper" role="tablist" aria-label="练习步骤">
            ${["选一选", "填一填", "自己写"]
              .map(
                (label, i) => `
                <button type="button" class="step-btn ${step === i ? "current" : ""} ${i < level ? "passed" : ""}"
                  data-step="${i}" ${i > level ? "disabled" : ""}>
                  <span class="step-num">${i < level ? "✓ STEP 0" + (i + 1) : "STEP 0" + (i + 1)}</span>
                  <span class="step-label">${label}</span>
                </button>`
              )
              .join("")}
          </div>
          ${stepContent}
        </section>

        <aside class="stack-md">
          <div class="card card-compact stack-sm">
            <div class="row-between">
              <strong style="font-size:15px">为什么练这个？</strong>
              <span class="tag" style="font-family:var(--font-mono)">历史 ${((g.counts[tag] || []).length)} 次</span>
            </div>
            <p style="font-size:14px;line-height:22px;color:var(--ink)">${esc(g.rules[tag] || name)}</p>
            <p class="section-desc" style="margin:0">${g.archive[tag] ? "该知识点已进入复盘档案，建议换不同生活场景巩固。" : "换一个新场景练习，确认自己已经真正掌握。"}</p>
            ${
              srcEntry
                ? `<div class="card-subtle" style="padding:12px;margin-top:4px">
                    <span class="label-sm" style="display:block;margin-bottom:4px">回看你的原句 · ${esc(srcEntry.date)}</span>
                    <p style="font-size:14px;color:var(--ink-secondary);margin-bottom:4px">${esc(srcEntry.original)}</p>
                    <p style="font-size:14px;font-weight:600;color:var(--accent)">${renderSentenceDiff(srcEntry.original, srcEntry.corrected)}</p>
                  </div>`
                : ""
            }
          </div>

          <div class="card card-compact stack-sm">
            <div class="row-between">
              <strong style="font-size:15px">今日精选 ${D.lessons.length} 个专项</strong>
              <span class="section-desc" style="margin:0;font-family:var(--font-mono)">${D.lessons.filter(([k]) => bank[k]?.finished).length}/${D.lessons.length}</span>
            </div>
            <div class="lesson-playlist">
              ${D.lessons
                .map(([k, title], idx) => {
                  const s = lessonScore(bank[k]);
                  return `
                    <button type="button" class="playlist-item ${s === 3 ? "done" : ""}" data-lesson="${idx}" aria-pressed="${chosen === idx}">
                      <span>${esc(title)}</span>
                      <span class="playlist-score">${s === 3 ? "✓ 3/3" : `${s}/3`}</span>
                    </button>`;
                })
                .join("")}
            </div>
          </div>
        </aside>
      </div>
    `;

    bindAuthButtons(view);
    view.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speak, btn);
    });

    view.querySelectorAll("[data-lesson]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.lesson);
        state.chosenLesson = idx;
        if (canEditProgress()) {
          todayBank().selected = idx;
          commitProgressChange(null);
        }
        renderLessonTab();
      };
    });

    view.querySelectorAll("[data-step]").forEach((btn) => {
      btn.onclick = () => {
        log.step = Number(btn.dataset.step);
        if (canEditProgress()) commitProgressChange(null);
        renderLessonTab();
      };
    });

    view.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.onclick = () => {
        if (locked) return;
        const pick = Number(btn.dataset.choice);
        log.step = 0;
        log.pick = pick;
        log.ok = pick === ans;
        if (log.ok) {
          playSfx("correct");
          cheerMascot();
          burstStars(btn);
        } else {
          playSfx("wrong");
        }
        commitProgressChange({
          eventType: "lesson_choice",
          module: "daily_lesson",
          itemKey: tag,
          payload: { lesson: name, question: line, choice: opts[pick], expected: opts[ans] },
          isCorrect: log.ok
        });
        renderChrome();
        renderLessonTab();
      };
    });

    if ($("nextStepBtn")) {
      $("nextStepBtn").onclick = () => {
        log.step = step + 1;
        if (canEditProgress()) commitProgressChange(null);
        renderLessonTab();
      };
    }

    if ($("gapForm")) {
      const input = $("gapInput");
      input.oninput = () => {
        log.input = input.value;
        saveLocalCache();
      };
      $("gapForm").onsubmit = (e) => {
        e.preventDefault();
        if (locked) return;
        const val = (input.value || "").trim();
        if (!val) {
          toast("请先输入你的英文答案。", "warn");
          input.focus();
          return;
        }
        log.step = 1;
        log.input = val;
        log.pass = val.toLowerCase() === solution.toLowerCase();
        log.missed = !log.pass;
        if (log.pass) {
          playSfx("correct");
          cheerMascot();
          burstStars(input);
        } else {
          playSfx("wrong");
        }
        commitProgressChange({
          eventType: "lesson_gap",
          module: "daily_lesson",
          itemKey: tag,
          payload: { lesson: name, question: gap, answer: val, expected: solution },
          isCorrect: log.pass
        });
        renderChrome();
        renderLessonTab();
      };
    }

    if ($("mineTextarea")) {
      const ta = $("mineTextarea");
      ta.oninput = () => {
        log.text = ta.value;
        log.finished = false;
        log.reviewed = false;
        const wc = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
        if ($("mineWordCount")) $("mineWordCount").textContent = `${wc} words`;
        if ($("reviewedCheck")) $("reviewedCheck").checked = false;
        if ($("finishLessonBtn")) $("finishLessonBtn").textContent = "完成自查并同步";
        clearTimeout(runtime.draftTimer);
        runtime.draftTimer = setTimeout(() => {
          if (canEditProgress()) {
            commitProgressChange({
              eventType: "lesson_write_draft",
              module: "daily_lesson",
              itemKey: tag,
              payload: { lesson: name, text: ta.value }
            });
          }
        }, 700);
      };
      if ($("speakMineBtn")) {
        $("speakMineBtn").onclick = () => speakEnglish(ta.value, $("speakMineBtn"));
      }
      $("reviewedCheck").onchange = (e) => {
        log.reviewed = e.target.checked;
        if (!log.reviewed) log.finished = false;
        if (canEditProgress()) commitProgressChange(null);
        renderLessonTab();
      };
      $("finishLessonBtn").onclick = async () => {
        if (log.finished) {
          try {
            await navigator.clipboard.writeText(log.text || "");
            toast("已复制你的英文句子！", "success");
          } catch {
            ta.select();
            toast("已选中句子，请按 Command+C 复制。");
          }
          return;
        }
        if (!/[a-z]+\s+[a-z]+/i.test(log.text || "") || !log.reviewed) {
          toast("请先写下完整英文句子，并勾选自查清单。", "warn");
          return;
        }
        log.finished = true;
        playSfx("levelup");
        cheerMascot();
        burstStars($("finishLessonBtn"));
        commitProgressChange({
          eventType: "lesson_complete",
          module: "daily_lesson",
          itemKey: tag,
          payload: { lesson: name, sentence: log.text.trim() },
          isCorrect: true
        });
        toast("🎉 通关成功！+25 XP，已实时同步到云端。", "success");
        renderChrome();
        renderLessonTab();
      };
      if ($("nextLessonBtn")) {
        $("nextLessonBtn").onclick = () => {
          const nextIdx = D.lessons.findIndex(([k]) => lessonScore(bank[k]) < 3);
          state.chosenLesson = nextIdx < 0 ? scheduled : nextIdx;
          if (canEditProgress()) {
            bank.selected = state.chosenLesson;
            commitProgressChange(null);
          }
          renderLessonTab();
        };
      }
    }
  }

  // =========================================================================
  // Tab 2: 代词岛 (Pronoun Island Sailing Game)
  // =========================================================================
  function renderIslandTab(justSailed = false) {
    const view = $("view");
    const locked = !canEditProgress();
    const a = arcade();
    if (!a.island) {
      a.island = createVoyage();
      if (!locked) commitProgressChange(null);
    }
    const r = a.island;
    const i = r.i;
    const n = r.route.length;
    const done = i >= n;
    const qIdx = r.route[Math.min(i, n - 1)];
    const [type, person, line, cn] = ISLAND.quests[qIdx];
    const answer = ISLAND.words[person][type];
    const tries = r.tries[i] || [];
    const won = tries.some((t) => t.ok);
    const stage = Math.min(2, Math.floor(i / 4));
    const stars = (r.tries || []).filter((t) => t?.[0]?.ok).length;
    const count = i + Number(won);
    const pos = 12 + (count / n) * 78;
    const options = r.orders?.[i] || [...new Set(ISLAND.words[person])];
    const missed = r.route.filter((_, j) => r.tries[j]?.length && !r.tries[j][0].ok);
    const nextFocus = done ? islandFocusStats([...(a.voyages || []), r])[0] : null;
    const completedSentence = line.replace("_", line.startsWith("_") ? answer.charAt(0).toUpperCase() + answer.slice(1) : answer);

    const stageNames = ["选词启航", "看中文填词", "独立拼写"];

    view.innerHTML = `
      ${renderLockBanner()}
      <section class="island-shell">
        <div class="island-hud">
          <div class="island-hud-title">
            ${ICONS.compass}
            <strong>代词岛航行记 · 第 ${r.round || 1} 航程</strong>
          </div>
          <div class="island-hud-stats">
            <span>航程 ${count} / ${n}</span>
            <span class="island-star">★ ${stars}</span>
          </div>
        </div>

        <div class="sea-stage" aria-hidden="true">
          <svg viewBox="0 0 720 156" preserveAspectRatio="none" width="100%" height="100%">
            <defs>
              <linearGradient id="islandSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#CBEFF7"/>
                <stop offset="100%" stop-color="#FDF4D7"/>
              </linearGradient>
              <g id="islePalm">
                <path fill="#EAB25E" d="M0 0q38-22 76 0l-6 6H6z"/>
                <path fill="#FCE59B" d="M4 0q34-20 68 0z"/>
                <path d="M35-4q11-18 3-38" fill="none" stroke="#854B2E" stroke-width="5.5" stroke-linecap="round"/>
                <path fill="#147A61" d="M38-38Q14-54 8-29l22-5-10 15 21-15 19 13-6-11 18 3q-10-21-28-12Q37-61 22-54z"/>
              </g>
            </defs>
            <rect width="720" height="96" fill="url(#islandSky)"/>
            <circle cx="564" cy="40" r="24" fill="#FFF7C7"/>
            <path fill="#FFFFFFCC" d="M52 38q6-12 20-10a18 18 0 0 1 35 0q14-2 18 10zM360 28q8-9 15-8a13 13 0 0 1 24 0q14-1 17 8z"/>
            <path fill="#7AC3BF" d="M0 88L0 68 62 78 130 52 190 84 345 84 426 52 490 78 552 68 632 84 720 60V94z"/>
            <rect y="88" width="720" height="68" fill="#1293A6"/>
            <path stroke="#6BE0DE" stroke-width="3" stroke-dasharray="22 14 8 24" opacity="0.65" d="M0 98h720M18 138h720M8 114h720"/>
            <use href="#islePalm" x="200" y="96"/>
            <use href="#islePalm" x="415" y="96"/>
            <use href="#islePalm" x="625" y="96"/>
            <path d="M54 122H664" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="5 9" opacity="0.85"/>
            <path stroke="#633C29" stroke-width="3" d="M676 92V40"/>
            <path fill="#E3623A" d="M676 40h28l-7 9 7 9h-28z"/>
          </svg>
          <svg class="boat-sprite ${justSailed ? "sailing" : ""}" style="left:${pos}%" width="62" height="66" viewBox="0 0 66 70">
            <path fill="#FFF6DC" d="M8 42L42 2v40z"/>
            <path fill="#E3623A" d="M10 41l30-15v15z"/>
            <path stroke="#633C29" stroke-width="3" d="M43 2v51"/>
            <path fill="#F39B45" stroke="#472E2A" stroke-width="2" d="M19 48V24l9 6h11l8-6v24z"/>
            <path fill="#FFF3CF" d="M20 39l13 4 13-4v10H20z"/>
            <path stroke="#232234" stroke-width="3" stroke-linecap="round" d="M26 35v4m14-4v4m-9 3h4"/>
            <path fill="#8E3D27" d="M2 48h62L50 62H14z"/>
            <path stroke="#F7B34B" stroke-width="4.5" d="M2 49h62"/>
            <path stroke="#ECFFFF" stroke-width="2.5" d="M10 63h46"/>
          </svg>
        </div>

        <div class="island-body">
          ${
            done
              ? `
                <span class="island-stage-pill">航程完成 · 抵达宝藏岛</span>
                <h2 class="island-prompt">首次答对 ${stars} / ${n} 题</h2>
                <p class="island-cn">重试后答对 ${n - stars} 题 · 所有记录已实时同步至云端与语法地图</p>
                <div class="island-summary-grid">
                  ${ISLAND.types
                    .map((tName, k) => {
                      const idxs = r.route.map((q, j) => (ISLAND.quests[q][0] === k ? j : -1)).filter((j) => j >= 0);
                      if (!idxs.length) return "";
                      const okCount = idxs.filter((j) => r.tries[j]?.[0]?.ok).length;
                      const pct = Math.round((okCount / idxs.length) * 100);
                      return `
                        <div class="island-cat-card">
                          <div class="row-between" style="margin-bottom:6px">
                            <strong style="font-size:14px">${esc(tName)}</strong>
                            <span style="font-family:var(--font-mono);font-size:13px;font-weight:700">${okCount}/${idxs.length}</span>
                          </div>
                          <div class="progress-track"><div class="progress-fill ${pct < 70 ? "amber" : "sea"}" style="width:${pct}%"></div></div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
                ${
                  nextFocus
                    ? `<div class="callout callout-warn" style="max-width:560px;margin:0 auto 20px;text-align:left">
                        <strong>下轮重点加强：${esc(nextFocus.name)}</strong><br>
                        最近常规航程中，${nextFocus.total} 题里有 ${nextFocus.wrong} 题首次答错。提示：${esc(ISLAND.hints[nextFocus.k])}
                      </div>`
                    : ""
                }
                <div class="row" style="justify-content:center">
                  ${missed.length ? `<button type="button" class="btn btn-amber" id="islandRetryBtn" ${locked ? "disabled" : ""}>换句重练错题（${missed.length} 题）</button>` : ""}
                  <button type="button" class="btn btn-primary" id="islandAgainBtn" ${locked ? "disabled" : ""}>开启新航程 →</button>
                </div>
              `
              : `
                <div class="row" style="justify-content:center;margin-bottom:4px">
                  <span class="island-stage-pill">${r.review ? "错题同类新题" : `第 ${stage + 1} 关 · ${stageNames[stage]}`} · 第 ${i + 1} 题</span>
                  ${!r.review && r.focus?.length && i === 0 ? `<span class="tag tag-amber">本轮加强：${esc(r.focus.join("、"))}</span>` : ""}
                </div>
                <h2 class="island-prompt">
                  ${esc(line).replace("_", `<span class="island-blank ${won ? "solved" : ""}">${won ? esc(line.startsWith("_") ? answer.charAt(0).toUpperCase() + answer.slice(1) : answer) : "____"}</span>`)}
                </h2>
                <div class="row" style="justify-content:center;margin-bottom:20px">
                  <span class="island-cn" style="margin:0">${esc(cn)}</span>
                  ${won ? `<button type="button" class="audio-btn" data-speak="${esc(completedSentence)}">${ICONS.speaker} 听整句</button>` : ""}
                </div>

                ${
                  won
                    ? ""
                    : stage === 0 && !r.review
                      ? `<div class="island-picks">
                          ${options.map((w) => `<button type="button" class="island-pick-btn" data-guess="${esc(w)}" ${locked ? "disabled" : ""}>${esc(w)}</button>`).join("")}
                        </div>`
                      : `
                        ${stage === 1 && !r.review ? `<div class="word-bank-bar"><span>候选词库：</span>${options.map((w) => `<span class="word-bank-chip">${esc(w)}</span>`).join("")}</div>` : ""}
                        <form id="islandFillForm" class="island-fill-form">
                          <input id="islandInput" maxlength="20" autocomplete="off" spellcheck="false"
                            aria-label="填写英文代词" placeholder="输入英文代词…" value="${esc(r.input || "")}" ${locked ? "disabled" : ""}>
                          <button type="submit" class="btn btn-primary" ${locked ? "disabled" : ""}>检查</button>
                        </form>
                      `
                }

                <div class="callout ${won ? "callout-success" : tries.length ? "callout-warn" : ""}" style="max-width:540px;margin:0 auto 16px" aria-live="polite">
                  ${
                    won
                      ? `<strong>${tries.length === 1 ? "★ 首次答对！" : "✓ 修正成功！"}</strong> ${esc(ISLAND.types[type])} · ${esc(ISLAND.hints[type])}`
                      : tries.length
                        ? `<strong>再试试：</strong> ${esc(ISLAND.hints[type])}${tries.length >= 2 ? `（参考答案：<strong>${esc(answer)}</strong>）` : ""}`
                        : "答对前进一步，一次答对获得一颗星。"
                  }
                </div>

                ${
                  won
                    ? `<button type="button" class="btn btn-primary" id="islandNextBtn" style="min-width:220px" ${locked ? "disabled" : ""}>
                        ${count === n ? "查看本轮成绩" : !r.review && count % 4 === 0 ? "进入下一关 →" : "下一题 →"}
                      </button>`
                    : ""
                }
              `
          }
        </div>
      </section>
    `;

    bindAuthButtons(view);
    view.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speak, btn);
    });

    if (locked) return;

    function submitGuess(word) {
      const clean = (word || "").trim();
      if (!clean || won) return;
      const ok = clean.toLowerCase() === answer.toLowerCase();
      r.tries[i] = r.tries[i] || [];
      r.tries[i].push({ word: clean, ok, date: nowDay });
      r.input = "";
      r.day = nowDay;
      if (ok) {
        playSfx(i + 1 >= n ? "levelup" : "correct");
        cheerMascot();
        burstStars(view.querySelector(".island-prompt"));
      } else {
        playSfx("wrong");
      }
      commitProgressChange({
        eventType: "island_answer",
        module: "pronoun_island",
        itemKey: ISLAND.rules[type],
        payload: {
          round: r.round,
          questionIndex: i + 1,
          question: line,
          cn,
          answer: clean,
          expected: answer,
          category: ISLAND.types[type]
        },
        isCorrect: ok
      });
      renderChrome();
      renderIslandTab(ok);
      $("islandInput")?.focus();
    }

    view.querySelectorAll("[data-guess]").forEach((btn) => {
      btn.onclick = () => submitGuess(btn.dataset.guess);
    });

    if ($("islandFillForm")) {
      const inp = $("islandInput");
      inp.oninput = () => {
        r.input = inp.value;
        saveLocalCache();
      };
      $("islandFillForm").onsubmit = (e) => {
        e.preventDefault();
        submitGuess(inp.value);
      };
    }

    if ($("islandNextBtn")) {
      $("islandNextBtn").onclick = () => {
        r.i++;
        r.day = nowDay;
        commitProgressChange(null);
        renderChrome();
        renderIslandTab(false);
        $("islandInput")?.focus();
      };
    }

    function restartVoyage(reviewMissed) {
      a.voyages = [...(a.voyages || []), structuredClone(r)];
      a.island = createVoyage(reviewMissed ? missed : null);
      commitProgressChange({
        eventType: reviewMissed ? "island_review_start" : "island_new_voyage",
        module: "pronoun_island",
        payload: { prevRound: r.round, prevStars: stars, total: n }
      });
      renderChrome();
      renderIslandTab(false);
    }

    if ($("islandRetryBtn")) $("islandRetryBtn").onclick = () => restartVoyage(true);
    if ($("islandAgainBtn")) $("islandAgainBtn").onclick = () => restartVoyage(false);
  }

  // =========================================================================
  // Tab 3: 学习手记 (Editorial Journal + Inline Diff + Teacher Comments)
  // =========================================================================
  function renderEntryCardHtml(e, options = {}) {
    const isPerfect = e.corrected === e.original;
    const g = computeGrammarSnapshot();
    const comments = runtime.feedback.filter((f) => f.target_type === "entry" && f.target_id === e.id);
    const showTeacherControls = isTeacher() && !options.compact;

    return `
      <article class="entry-card" data-entry-id="${esc(e.id)}">
        <div class="row-between">
          <div class="row" style="gap:6px">
            <span class="tag" style="font-family:var(--font-mono)">${esc(e.date)}</span>
            <span class="tag">${esc(e.topic)}</span>
            ${isPerfect ? `<span class="tag tag-success">原句正确</span>` : `<span class="tag tag-accent">已优化对照</span>`}
            ${(e.grammarErrors || [])
              .map(
                (code) =>
                  `<button type="button" class="tag tag-amber tag-btn" data-jump-rule="${esc(code)}">${esc(g.rules[code] || code)}</button>`
              )
              .join("")}
          </div>
          <div class="audio-group">
            <button type="button" class="audio-btn" data-speak="${esc(e.corrected || e.original)}">${ICONS.speaker} <span>听读音</span> ${audioWavesMarkup()}</button>
            <button type="button" class="audio-btn audio-slow" data-speak-slow="${esc(e.corrected || e.original)}">🐢 慢速 ${audioWavesMarkup()}</button>
          </div>
        </div>

        <div class="entry-sentence-block">
          <div class="sentence-line">
            <p class="sentence-original ${isPerfect ? "" : "has-fix"}">${esc(e.original)}</p>
          </div>
          ${
            !isPerfect
              ? `<div class="sentence-corrected">
                  <span>${renderSentenceDiff(e.original, e.corrected)}</span>
                </div>`
              : ""
          }
        </div>

        ${e.note ? `<p class="entry-note">${esc(e.note)}</p>` : ""}

        ${
          comments.length
            ? comments
                .map(
                  (c) => `
                  <div class="teacher-comment-box">
                    <div class="row-between">
                      <strong style="font-size:13px;color:var(--amber)">${esc(c.author_name || "Janice")} 老师点评</strong>
                      <span class="event-time">${new Date(c.created_at).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                    <p>${esc(c.content)}</p>
                  </div>`
                )
                .join("")
            : ""
        }

        ${
          showTeacherControls
            ? `<form class="inline-comment-form" data-entry-comment="${esc(e.id)}">
                <input type="text" placeholder="Janice 老师快捷点评这条句子…" aria-label="给这条记录写教师点评">
                <button type="submit" class="btn btn-amber btn-sm">发送点评</button>
              </form>`
            : ""
        }
      </article>
    `;
  }

  function renderJournalRowsOnly() {
    const entries = runtime.entries;
    const q = state.q.trim().toLowerCase();
    const filtered = entries.filter((e) => {
      if (state.dateFilter && e.date !== state.dateFilter) return false;
      if (state.topicFilter && e.topic !== state.topicFilter) return false;
      if (state.fixFilter === "fixed" && e.corrected === e.original) return false;
      if (state.fixFilter === "perfect" && e.corrected !== e.original) return false;
      if (q) {
        const hay = [e.original, e.corrected, e.note, e.topic, ...(D.vocab[e.date] || [])].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const groupedDates = [...new Set(filtered.map((e) => e.date))].sort().reverse();
    const countEl = $("journalCount");
    if (countEl) countEl.innerHTML = `共找到 <strong>${filtered.length}</strong> 条学习记录`;
    const rowsEl = $("journalRows");
    if (!rowsEl) return;
    rowsEl.innerHTML = groupedDates.length
      ? groupedDates
          .map((d) => {
            const dayRows = filtered.filter((e) => e.date === d);
            const dayVocab = D.vocab[d] || [];
            return `
              <section class="date-group">
                <div class="date-group-head">
                  <span class="date-group-title">${esc(d)}</span>
                  <div class="row" style="gap:6px">
                    ${dayVocab.map((w) => `<span class="tag tag-accent">${esc(w)}</span>`).join("")}
                  </div>
                </div>
                ${dayRows.map((e) => renderEntryCardHtml(e)).join("")}
              </section>
            `;
          })
          .join("")
      : `<div class="empty-state"><strong>没有匹配的记录</strong><p>试试清空搜索词或切换筛选条件。</p></div>`;
    bindCommonEntryActions(rowsEl);
  }

  function renderJournalTab() {
    const view = $("view");
    const entries = runtime.entries;
    const allDates = [...new Set(entries.map((e) => e.date))].sort().reverse();
    const allTopics = [...new Set(entries.map((e) => e.topic))];

    view.innerHTML = `
      <div class="section-head">
        <div>
          <h2>学习手记 · 双语句子对照档案</h2>
          <p class="section-desc">保留 Justin 的每一句真实表达，黄色高亮显示具体修改点，点击喇叭可收听地道读音。</p>
        </div>
      </div>

      <div class="filter-bar">
        <div class="filter-controls">
          <input id="journalSearch" class="filter-search" type="search" placeholder="搜索英文原句、修改句、词汇或提示…" value="${esc(state.q)}">
          <select id="journalDateSel" aria-label="按日期筛选">
            <option value="">全部日期 (${allDates.length})</option>
            ${allDates.map((d) => `<option value="${esc(d)}" ${state.dateFilter === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
          </select>
          <select id="journalFixSel" aria-label="按修改状态筛选">
            <option value="all" ${state.fixFilter === "all" ? "selected" : ""}>全部状态</option>
            <option value="fixed" ${state.fixFilter === "fixed" ? "selected" : ""}>仅看有修改</option>
            <option value="perfect" ${state.fixFilter === "perfect" ? "selected" : ""}>仅看原句正确</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" id="resetFilterBtn" ${state.q || state.dateFilter || state.topicFilter || state.fixFilter !== "all" ? "" : "hidden"}>重置筛选</button>
        </div>

        <div class="pill-filter-row" role="group" aria-label="按主题筛选">
          <button type="button" class="filter-pill" data-topic="" aria-pressed="${!state.topicFilter}">全部主题 (${entries.length})</button>
          ${allTopics
            .map((t) => {
              const c = entries.filter((e) => e.topic === t).length;
              return `<button type="button" class="filter-pill" data-topic="${esc(t)}" aria-pressed="${state.topicFilter === t}">${esc(t)} (${c})</button>`;
            })
            .join("")}
        </div>
      </div>

      <p class="section-desc" id="journalCount" style="margin:0 0 16px"></p>
      <div id="journalRows"></div>
    `;

    renderJournalRowsOnly();

    const syncResetBtn = () => {
      const btn = $("resetFilterBtn");
      if (btn) btn.hidden = !(state.q || state.dateFilter || state.topicFilter || state.fixFilter !== "all");
    };

    if ($("journalSearch")) {
      $("journalSearch").oninput = (e) => {
        state.q = e.target.value;
        saveLocalCache();
        syncResetBtn();
        renderJournalRowsOnly();
      };
    }
    $("journalDateSel").onchange = (e) => {
      state.dateFilter = e.target.value;
      saveLocalCache();
      syncResetBtn();
      renderJournalRowsOnly();
    };
    $("journalFixSel").onchange = (e) => {
      state.fixFilter = e.target.value;
      saveLocalCache();
      syncResetBtn();
      renderJournalRowsOnly();
    };
    $("resetFilterBtn").onclick = () => {
      state.q = "";
      state.dateFilter = "";
      state.topicFilter = "";
      state.fixFilter = "all";
      saveLocalCache();
      renderJournalTab();
    };
    view.querySelectorAll("[data-topic]").forEach((btn) => {
      btn.onclick = () => {
        state.topicFilter = btn.dataset.topic;
        saveLocalCache();
        view.querySelectorAll("[data-topic]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === state.topicFilter)));
        syncResetBtn();
        renderJournalRowsOnly();
      };
    });
  }

  function bindCommonEntryActions(container) {
    container.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speak, btn, 1.0);
    });
    container.querySelectorAll("[data-speak-slow]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speakSlow, btn, 0.72);
    });
    container.querySelectorAll("[data-jump-rule]").forEach((btn) => {
      btn.onclick = () => {
        const rule = btn.dataset.jumpRule;
        const lessonIdx = D.lessons.findIndex((l) => l[0] === rule);
        if (lessonIdx >= 0) {
          state.chosenLesson = lessonIdx;
          switchTab("lesson");
        } else {
          state.openFolds["g" + rule] = true;
          switchTab("grammar");
        }
      };
    });
    container.querySelectorAll("[data-entry-comment]").forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const entryId = form.dataset.entryComment;
        const input = form.querySelector("input");
        const content = (input.value || "").trim();
        if (!content) return;
        try {
          await Cloud.upsertTeacherFeedback({
            targetType: "entry",
            targetId: entryId,
            authorId: runtime.user.id,
            authorName: runtime.profile.display_name || "Janice",
            content
          });
          await Cloud.logPracticeEvent({
            studentId: runtime.studentId,
            actorId: runtime.user.id,
            eventType: "teacher_feedback",
            module: "teacher",
            itemKey: entryId,
            payload: { targetType: "entry", content }
          });
          input.value = "";
          toast("教师点评已实时同步！", "success");
          await refreshAuxiliaryTables();
        } catch (err) {
          toast(err.message || "发送点评失败", "warn");
        }
      };
    });
  }

  // =========================================================================
  // Tab 4: 语法地图 (Grammar Tracker & Targeted Drills)
  // =========================================================================
  function renderGrammarTab() {
    const view = $("view");
    const g = computeGrammarSnapshot();
    const locked = !canEditProgress();
    const sortedRules = Object.entries(g.counts).sort((a, b) => b[1].length - a[1].length);
    const dueCount = Object.values(g.archive).filter((x) => x.status === "待复盘").length;
    const otherGame = g.islandEvents.filter((e) => !e.grammarErrors.length);

    // Inline Pronoun Island quick drill panel if active
    const lastDrill = arcade().drills?.at(-1);
    let drillHtml = "";
    if (lastDrill) {
      const [k, p, line, cn] = ISLAND.quests[lastDrill.route[0]];
      const tries = lastDrill.tries?.[0] || [];
      const ok = tries.at(-1)?.ok;
      const ans = ISLAND.words[p][k];
      drillHtml = `
        <section class="card" style="border-color:var(--sea-border);background:var(--sea-soft);margin-bottom:20px">
          <div class="row-between" style="margin-bottom:8px">
            <span class="tag tag-accent">代词岛 · 专项换句练习</span>
            <span class="tag">${esc(ISLAND.types[k])}</span>
          </div>
          <div class="english-display" style="margin-bottom:6px">${esc(line).replace("_", ok ? `<span class="diff-add">${esc(ans)}</span>` : '<span class="blank-slot">____</span>')}</div>
          <p class="section-desc" style="margin:0 0 12px">${esc(cn)}</p>
          ${
            ok
              ? `<div class="callout callout-success"><strong>答对了！</strong> ${esc(ISLAND.hints[k])}</div>`
              : `<form id="drillForm" class="row">
                  <input id="drillInput" style="flex:1;min-width:180px" maxlength="20" autocomplete="off" placeholder="填写英文代词…" value="${esc(lastDrill.input || "")}" ${locked ? "disabled" : ""}>
                  <button type="submit" class="btn btn-primary" ${locked ? "disabled" : ""}>检查答案</button>
                </form>
                ${tries.length ? `<p class="section-desc" style="color:var(--amber);margin-top:8px">再试一次：${esc(ISLAND.hints[k])}${tries.length >= 2 ? `（参考答案：${esc(ans)}）` : ""}</p>` : ""}`
          }
        </section>
      `;
    }

    view.innerHTML = `
      ${renderLockBanner()}
      <div class="section-head">
        <div>
          <h2>语法诊断地图</h2>
          <p class="section-desc">同一语法点累计出现 ${g.threshold} 次自动进入「待复盘」档案；代词岛同一题重试只计一次，支持一键定向强化。</p>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:20px">
        <div class="kpi-card">
          <span class="kpi-top">追踪知识点</span>
          <span class="kpi-value">${sortedRules.length}</span>
          <span class="kpi-sub">含句子手记与代词岛</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">待复盘项 (≥${g.threshold}次)</span>
          <span class="kpi-value" style="color:${dueCount ? "var(--amber)" : "var(--accent)"}">${dueCount}</span>
          <span class="kpi-sub">周日复盘优先练习</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">代词岛错题证据</span>
          <span class="kpi-value">${g.islandEvents.length}</span>
          <span class="kpi-sub">实时联动代词岛记录</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">正式复盘记录</span>
          <span class="kpi-value">${g.reviews.length}</span>
          <span class="kpi-sub">隔周独立检验掌握度</span>
        </div>
      </div>

      ${drillHtml}

      <div class="stack-sm">
        ${sortedRules
          .map(([ruleKey, ids]) => {
            const count = ids.length;
            const status = g.archive[ruleKey]?.status || "观察中";
            const pct = Math.min(100, Math.round((count / g.threshold) * 100));
            const hasLesson = D.lessons.some((l) => l[0] === ruleKey);
            const pronounIdx = ISLAND.rules.indexOf(ruleKey);
            const matchedEntries = [...g.islandEvents.slice().reverse(), ...runtime.entries].filter((e) =>
              ids.includes(e.id)
            );
            const isOpen = Boolean(state.openFolds["g" + ruleKey]);
            return `
              <div class="rule-card">
                <div class="rule-summary">
                  <div class="rule-info">
                    <div class="row" style="gap:8px">
                      <span class="rule-title">${esc(g.rules[ruleKey] || ruleKey)}</span>
                      <span class="tag ${status === "待复盘" ? "tag-amber" : "tag-accent"}">${esc(status)}</span>
                    </div>
                    <div class="rule-bar-wrap">
                      <div class="progress-track"><div class="progress-fill ${status === "待复盘" ? "amber" : ""}" style="width:${pct}%"></div></div>
                      <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-secondary)">${count} / ${g.threshold} 次</span>
                    </div>
                  </div>
                  <div class="row" style="gap:8px">
                    ${hasLesson ? `<button type="button" class="btn btn-soft btn-sm" data-train-rule="${esc(ruleKey)}">专项练习 →</button>` : ""}
                    ${pronounIdx >= 0 ? `<button type="button" class="btn btn-secondary btn-sm" data-drill-rule="${pronounIdx}" ${locked ? "disabled" : ""}>换句练习 →</button>` : ""}
                    <button type="button" class="btn btn-secondary btn-sm" data-toggle-rule="${esc(ruleKey)}" aria-expanded="${isOpen}">
                      ${isOpen ? "收起例句" : `查看例句 (${matchedEntries.length})`}
                    </button>
                  </div>
                </div>
                ${
                  isOpen
                    ? `<div class="rule-details">${matchedEntries.map((e) => renderEntryCardHtml(e, { compact: true })).join("")}</div>`
                    : ""
                }
              </div>
            `;
          })
          .join("")}
      </div>

      ${
        otherGame.length
          ? `<details class="card" style="margin-top:16px">
              <summary style="cursor:pointer;font-weight:700">代词岛 · 其他拼写/人称错题（${otherGame.length} 条，不计入格位次数）</summary>
              <div style="margin-top:12px">${otherGame.map((e) => renderEntryCardHtml(e, { compact: true })).join("")}</div>
            </details>`
          : ""
      }
    `;

    bindAuthButtons(view);
    bindCommonEntryActions(view);

    view.querySelectorAll("[data-toggle-rule]").forEach((btn) => {
      btn.onclick = () => {
        const k = "g" + btn.dataset.toggleRule;
        state.openFolds[k] = !state.openFolds[k];
        saveLocalCache();
        renderGrammarTab();
      };
    });
    view.querySelectorAll("[data-train-rule]").forEach((btn) => {
      btn.onclick = () => {
        const idx = D.lessons.findIndex((l) => l[0] === btn.dataset.trainRule);
        if (idx >= 0) {
          state.chosenLesson = idx;
          switchTab("lesson");
        }
      };
    });
    view.querySelectorAll("[data-drill-rule]").forEach((btn) => {
      btn.onclick = () => startIslandDrill(Number(btn.dataset.drillRule));
    });

    if ($("drillForm") && lastDrill) {
      const inp = $("drillInput");
      const [k, p, line, cn] = ISLAND.quests[lastDrill.route[0]];
      inp.oninput = () => {
        lastDrill.input = inp.value;
        saveLocalCache();
      };
      $("drillForm").onsubmit = (e) => {
        e.preventDefault();
        if (locked) return;
        const val = (inp.value || "").trim();
        if (!val) return;
        const ok = val.toLowerCase() === ISLAND.words[p][k].toLowerCase();
        lastDrill.tries[0] = lastDrill.tries[0] || [];
        lastDrill.tries[0].push({ word: val, ok, date: nowDay });
        lastDrill.input = "";
        commitProgressChange({
          eventType: "island_drill_answer",
          module: "pronoun_island",
          itemKey: ISLAND.rules[k],
          payload: { question: line, cn, answer: val, expected: ISLAND.words[p][k] },
          isCorrect: ok
        });
        renderChrome();
        renderGrammarTab();
      };
    }
  }

  // =========================================================================
  // Tab 5: 词汇与写作 (Vocabulary + Free Writing + Self-Quiz)
  // =========================================================================
  function renderPracticeTab() {
    const view = $("view");
    const locked = !canEditProgress();
    const vocabList = allVocabWords();
    const learnedCount = vocabList.filter((v) => state.learnedWords.includes(v.word)).length;
    const vq = state.vocabQuery.trim().toLowerCase();
    const shownVocab = vocabList.filter((v) => {
      const isLearned = state.learnedWords.includes(v.word);
      if (state.vocabFilter === "learned" && !isLearned) return false;
      if (state.vocabFilter === "todo" && isLearned) return false;
      if (vq && !`${v.word} ${v.meaning}`.toLowerCase().includes(vq)) return false;
      return true;
    });

    const draftWords = state.draft.trim() ? state.draft.trim().split(/\s+/).length : 0;
    const draftComments = runtime.feedback.filter((f) => f.target_type === "draft" && f.target_id === nowDay);
    const quizCheckedCount = D.quiz.filter((_, i) => state.checked[i]).length;

    view.innerHTML = `
      ${renderLockBanner()}
      <div class="stack-lg">
        <!-- Section A: Free Writing Desk -->
        <section class="card stack-md">
          <div class="row-between">
            <div>
              <p class="eyebrow">DAILY FREE WRITING</p>
              <h2 style="font-size:20px;line-height:28px">今日自由写作</h2>
              <p class="section-desc">用英文记录今天发生的一件事（1～5 句即可），输入时自动实时同步到云端。</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="exportPracticeBtn">${ICONS.download} 导出草稿与答案</button>
          </div>
          <div class="field">
            <textarea id="draftTextarea" rows="4" placeholder="Today, I ..." ${locked ? "disabled" : ""}>${esc(state.draft)}</textarea>
            <div class="row-between">
              <span class="section-desc" style="margin:0;font-family:var(--font-mono)" id="draftWordCounter">${draftWords} words · 自动同步已开启</span>
              ${state.draft.trim() ? `<button type="button" class="audio-btn" id="speakDraftBtn">${ICONS.speaker} 朗读草稿</button>` : ""}
            </div>
          </div>

          ${
            draftComments.length
              ? draftComments
                  .map(
                    (c) => `
                    <div class="teacher-comment-box">
                      <div class="row-between">
                        <strong style="font-size:13px;color:var(--amber)">${esc(c.author_name || "Janice")} 老师对今日写作的批改</strong>
                        <span class="event-time">${new Date(c.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <p>${esc(c.content)}</p>
                    </div>`
                  )
                  .join("")
              : ""
          }
          ${
            isTeacher()
              ? `<form id="draftTeacherForm" class="inline-comment-form">
                  <input type="text" id="draftTeacherInput" placeholder="Janice 老师在此直接批改或鼓励 Justin 的今日写作…">
                  <button type="submit" class="btn btn-amber btn-sm">发布批改</button>
                </form>`
              : ""
          }
        </section>

        <!-- Section B: Fill-in-the-blank Self-Quiz -->
        <section class="stack-md">
          <div class="row-between">
            <div>
              <h2 style="font-size:20px;line-height:28px">填空自测</h2>
              <p class="section-desc">已检查 ${quizCheckedCount} / ${D.quiz.length} 题，每次提交自动同步记录。</p>
            </div>
          </div>
          <div class="grid-2">
            ${D.quiz
              .map(([qText, expected, explanation], i) => {
                const ans = state.answers[i] || "";
                const checked = Boolean(state.checked[i]);
                const isRight = ans.trim().toLowerCase() === expected.toLowerCase();
                return `
                  <div class="quiz-card">
                    <div class="row-between">
                      <span class="tag" style="font-family:var(--font-mono)">Q0${i + 1}</span>
                      <button type="button" class="audio-btn" data-speak="${esc(checked && isRight ? qText.replace("___", expected) : qText)}">${ICONS.speaker} 朗读</button>
                    </div>
                    <p class="english-display" style="font-size:20px;line-height:28px">${esc(qText).replace("___", '<span class="blank-slot">___</span>')}</p>
                    <form class="row" data-quiz-form="${i}">
                      <input style="flex:1;min-width:120px" id="quizInput${i}" value="${esc(ans)}" autocomplete="off" spellcheck="false"
                        placeholder="输入答案…" ${locked ? "disabled" : ""}>
                      <button type="submit" class="btn btn-primary btn-sm" ${locked ? "disabled" : ""}>检查</button>
                    </form>
                    ${
                      checked
                        ? `<div class="callout ${isRight ? "callout-success" : "callout-warn"}">
                            <strong>${isRight ? "✓ 答对了！" : `参考答案：${esc(expected)}`}</strong><br>${esc(explanation)}
                          </div>`
                        : ""
                    }
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>

        <!-- Section C: Vocabulary Backpack + Neural TTS Shadowing Player -->
        <section class="card stack-md">
          <div class="row-between">
            <div>
              <p class="eyebrow">NEURAL TTS VOCAB BACKPACK</p>
              <h2 style="font-size:21px;line-height:28px">🎒 词汇背包 · 真人语音跟读</h2>
              <p class="section-desc">已收入背包 ${learnedCount} / ${vocabList.length} 个核心词汇（由 Edge Neural TTS 预制清晰人声）</p>
            </div>
            <div class="row" style="gap:8px">
              <div class="pill-filter-row">
                <button type="button" class="filter-pill" data-vfilter="all" aria-pressed="${state.vocabFilter === "all"}">全部</button>
                <button type="button" class="filter-pill" data-vfilter="todo" aria-pressed="${state.vocabFilter === "todo"}">待收集</button>
                <button type="button" class="filter-pill" data-vfilter="learned" aria-pressed="${state.vocabFilter === "learned"}">已收入</button>
              </div>
            </div>
          </div>

          <div class="progress-track"><div class="progress-fill" style="width:${Math.round((learnedCount / Math.max(1, vocabList.length)) * 100)}%"></div></div>

          ${
            AUDIO_MAP.__vocab_shadowing__
              ? `<div class="shadow-player">
                  <div class="shadow-player-info">
                    <span class="shadow-badge" aria-hidden="true">🎧</span>
                    <div>
                      <strong style="font-size:15px;display:block">全词库连播跟读训练（33 词 · 带 1.8s 跟读停顿）</strong>
                      <span class="section-desc" style="margin:0;font-size:12.5px">由 tts-pipeline 合成，听完一词跟着大声读一遍</span>
                    </div>
                  </div>
                  <div class="shadow-player-controls">
                    <audio id="shadowAudioPlayer" controls preload="none" src="${esc(AUDIO_MAP.__vocab_shadowing__)}"></audio>
                    <button type="button" class="btn btn-secondary btn-sm" id="shadowSpeedBtn" data-speed="1">1.0x 原速</button>
                  </div>
                </div>`
              : ""
          }

          <div class="row">
            <input id="vocabSearch" type="search" style="flex:1;min-width:180px" placeholder="搜索词汇或中文释义…" value="${esc(state.vocabQuery)}">
            ${
              isLoggedIn()
                ? `<form id="addVocabForm" class="row" style="gap:6px">
                    <input id="newVocabWord" type="text" placeholder="新英文词…" style="width:140px" required>
                    <input id="newVocabMeaning" type="text" placeholder="中文释义…" style="width:140px" required>
                    <button type="submit" class="btn btn-soft btn-sm">${ICONS.plus} 添加词汇</button>
                  </form>`
                : ""
            }
          </div>

          <div class="grid-3" id="vocabGrid"></div>
        </section>
      </div>
    `;

    if ($("shadowSpeedBtn") && $("shadowAudioPlayer")) {
      $("shadowSpeedBtn").onclick = () => {
        const btn = $("shadowSpeedBtn");
        const audio = $("shadowAudioPlayer");
        const next = btn.dataset.speed === "1" ? "0.78" : "1";
        btn.dataset.speed = next;
        audio.playbackRate = Number(next);
        btn.textContent = next === "1" ? "1.0x 原速" : "0.78x 慢速";
      };
    }

    function renderVocabGridOnly() {
      const grid = $("vocabGrid");
      if (!grid) return;
      const vq2 = state.vocabQuery.trim().toLowerCase();
      const filteredV = allVocabWords().filter((v) => {
        const isL = state.learnedWords.includes(v.word);
        if (state.vocabFilter === "learned" && !isL) return false;
        if (state.vocabFilter === "todo" && isL) return false;
        if (vq2 && !`${v.word} ${v.meaning}`.toLowerCase().includes(vq2)) return false;
        return true;
      });
      grid.innerHTML = filteredV.length
        ? filteredV
            .map((v) => {
              const learned = state.learnedWords.includes(v.word);
              return `
                <div class="vocab-card ${learned ? "learned" : ""}">
                  <div class="stack-sm" style="gap:4px">
                    <span class="vocab-word">${esc(v.word)}</span>
                    <div class="vocab-meaning">${esc(v.meaning || "核心表达")}</div>
                  </div>
                  <div class="row-between" style="gap:6px">
                    <div class="audio-group">
                      <button type="button" class="audio-btn" data-speak="${esc(v.word)}" aria-label="正常速度朗读 ${esc(v.word)}">${ICONS.speaker} <span>发音</span> ${audioWavesMarkup()}</button>
                      <button type="button" class="audio-btn audio-slow" data-speak-slow="${esc(v.word)}" aria-label="慢速朗读 ${esc(v.word)}">🐢 ${audioWavesMarkup()}</button>
                    </div>
                    <button type="button" class="btn ${learned ? "btn-primary" : "btn-secondary"} btn-sm"
                      data-toggle-word="${esc(v.word)}" aria-pressed="${learned}" ${locked ? "disabled" : ""}>
                      ${learned ? "✓ 已收入" : "+ 收入"}
                    </button>
                  </div>
                </div>
              `;
            })
            .join("")
        : `<div class="empty-state" style="grid-column:1/-1;padding:24px"><strong>没有匹配的词汇</strong></div>`;
      grid.querySelectorAll("[data-speak]").forEach((btn) => {
        btn.onclick = () => speakEnglish(btn.dataset.speak, btn, 1.0);
      });
      grid.querySelectorAll("[data-speak-slow]").forEach((btn) => {
        btn.onclick = () => speakEnglish(btn.dataset.speakSlow, btn, 0.72);
      });
      grid.querySelectorAll("[data-toggle-word]").forEach((btn) => {
        btn.onclick = () => {
          if (locked) return;
          const word = btn.dataset.toggleWord;
          const exists = state.learnedWords.includes(word);
          state.learnedWords = exists
            ? state.learnedWords.filter((w) => w !== word)
            : [...state.learnedWords, word];
          if (!exists) {
            playSfx("pop");
            cheerMascot();
            burstStars(btn);
          }
          commitProgressChange({
            eventType: "vocab_toggle",
            module: "vocabulary",
            itemKey: word,
            payload: { word, learned: !exists },
            isCorrect: !exists
          });
          renderChrome();
          renderPracticeTab();
        };
      });
    }
    renderVocabGridOnly();

    bindAuthButtons(view);
    view.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speak, btn);
    });

    // Draft handlers
    const draftEl = $("draftTextarea");
    if (draftEl) {
      draftEl.oninput = () => {
        state.draft = draftEl.value;
        const wc = state.draft.trim() ? state.draft.trim().split(/\s+/).length : 0;
        if ($("draftWordCounter")) $("draftWordCounter").textContent = `${wc} words · 正在同步…`;
        clearTimeout(runtime.draftTimer);
        runtime.draftTimer = setTimeout(() => {
          if (canEditProgress()) {
            commitProgressChange({
              eventType: "draft_update",
              module: "free_practice",
              itemKey: nowDay,
              payload: { draft: state.draft, wordCount: wc }
            });
            if ($("draftWordCounter")) $("draftWordCounter").textContent = `${wc} words · 已实时同步`;
          }
        }, 650);
      };
      if ($("speakDraftBtn")) {
        $("speakDraftBtn").onclick = () => speakEnglish(state.draft, $("speakDraftBtn"));
      }
    }

    if ($("draftTeacherForm")) {
      $("draftTeacherForm").onsubmit = async (e) => {
        e.preventDefault();
        const val = $("draftTeacherInput").value.trim();
        if (!val) return;
        try {
          await Cloud.upsertTeacherFeedback({
            targetType: "draft",
            targetId: nowDay,
            authorId: runtime.user.id,
            authorName: runtime.profile.display_name || "Janice",
            content: val
          });
          toast("今日写作批改已实时同步！", "success");
          await refreshAuxiliaryTables();
        } catch (err) {
          toast(err.message || "保存失败", "warn");
        }
      };
    }

    $("exportPracticeBtn").onclick = () => {
      const content = [
        `=== Justin 英语探索手记导出 (${nowDay}) ===`,
        "",
        "【今日自由写作】",
        state.draft || "（暂无）",
        "",
        "【填空自测】",
        ...D.quiz.map(([q], i) => `${i + 1}. ${q}  ->  ${state.answers[i] || "未作答"}`),
        "",
        "【已掌握词汇】",
        state.learnedWords.join(", ") || "（暂无）"
      ].join("\n");
      const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `Justin-English-Practice-${nowDay}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    // Quiz handlers
    view.querySelectorAll("[data-quiz-form]").forEach((form) => {
      const i = Number(form.dataset.quizForm);
      const inp = $("quizInput" + i);
      inp.oninput = () => {
        state.answers[i] = inp.value;
        state.checked[i] = false;
        saveLocalCache();
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        if (locked) return;
        const val = (inp.value || "").trim();
        if (!val) {
          inp.focus();
          return;
        }
        state.answers[i] = val;
        state.checked[i] = true;
        const isRight = val.toLowerCase() === D.quiz[i][1].toLowerCase();
        if (isRight) {
          playSfx("correct");
          cheerMascot();
          burstStars(inp);
        } else {
          playSfx("wrong");
        }
        commitProgressChange({
          eventType: "quiz_answer",
          module: "free_practice",
          itemKey: `quiz-${i}`,
          payload: { question: D.quiz[i][0], answer: val, expected: D.quiz[i][1] },
          isCorrect: isRight
        });
        renderPracticeTab();
      };
    });

    // Vocab handlers
    view.querySelectorAll("[data-vfilter]").forEach((btn) => {
      btn.onclick = () => {
        state.vocabFilter = btn.dataset.vfilter;
        saveLocalCache();
        renderPracticeTab();
      };
    });
    $("vocabSearch").oninput = (e) => {
      state.vocabQuery = e.target.value;
      renderVocabGridOnly();
    };

    if ($("addVocabForm")) {
      $("addVocabForm").onsubmit = async (e) => {
        e.preventDefault();
        const word = $("newVocabWord").value.trim();
        const meaning = $("newVocabMeaning").value.trim();
        if (!word || !meaning) return;
        try {
          await Cloud.addCustomVocab({ word, meaning, addedDate: nowDay, userId: runtime.user.id });
          await Cloud.logPracticeEvent({
            studentId: runtime.studentId,
            actorId: runtime.user.id,
            eventType: "vocab_added",
            module: "vocabulary",
            itemKey: word,
            payload: { word, meaning }
          });
          toast(`已添加新词汇「${word}」并同步云端！`, "success");
          await refreshAuxiliaryTables();
        } catch (err) {
          toast(err.message || "添加词汇失败", "warn");
        }
      };
    }
  }

  // =========================================================================
  // Tab 6: 日历与周报 (Calendar + 7-Day Chart + Weekly Summaries)
  // =========================================================================
  function renderCloudDaySummary(d) {
    const games = [...(arcade().voyages || []), arcade().island].filter((r) => r?.day === d && (r.tries || []).length);
    const islandHtml = games
      .map(
        (r) => `
        <div class="card-subtle" style="padding:12px 14px">
          <strong style="font-size:14px">代词岛航行 · ${r.tries.filter((t) => t?.some((x) => x.ok)).length} / ${r.route.length} 题通过</strong>
          <div style="margin-top:6px;font-size:13px;color:var(--ink-secondary)">
            ${r.tries
              .map((t, idx) =>
                t?.length
                  ? `<div>${esc(ISLAND.quests[r.route[idx]][2])} → ${t.map((x) => esc(x.word) + (x.ok ? " ✓" : " ×")).join(" → ")}</div>`
                  : ""
              )
              .join("")}
          </div>
        </div>`
      )
      .join("");

    const lessonHtml = D.lessons
      .map(([k, t]) => {
        const a = state.guide?.[d]?.[k];
        if (!a || !Object.keys(a).length) return "";
        return `
          <div class="card-subtle" style="padding:12px 14px">
            <strong style="font-size:14px">专项自练 · ${esc(t)}（${lessonScore(a)}/3）</strong>
            ${a.text ? `<p style="margin-top:4px;font-size:15px;font-weight:600">${esc(a.text)}</p>` : ""}
          </div>
        `;
      })
      .join("");

    const hist = state.history?.[d];
    const draftHtml =
      hist && (hist.draft?.trim() || Object.keys(hist.answers || {}).length)
        ? `
        <div class="card-subtle" style="padding:12px 14px">
          <strong style="font-size:14px">自由写作与自测 · ${esc(d)}</strong>
          ${hist.draft ? `<p style="margin-top:6px;font-size:15px;font-weight:600">${esc(hist.draft)}</p>` : ""}
        </div>`
        : "";

    return islandHtml + lessonHtml + draftHtml;
  }

  function renderCalendarTab() {
    const view = $("view");
    const first = state.calMonth + "-01";
    const offset = (asDay(first).getUTCDay() + 6) % 7;
    let cells = "<span></span>".repeat(offset);
    for (let d = first; d.startsWith(state.calMonth); d = shiftDay(d, 1)) {
      const n = dayActivityCount(d);
      const out = d < START_DAY || d > limitDay;
      cells += `
        <button type="button" class="cal-cell ${n ? "active-day" : ""} ${d === nowDay ? "is-today" : ""}"
          data-cal-day="${d}" ${out ? "disabled" : ""} aria-pressed="${d === state.calSelected}">
          <span>${Number(d.slice(-2))}</span>
          <small>${out ? "—" : n ? `${n}条` : ""}</small>
        </button>`;
    }

    const week7 = Array.from({ length: 7 }, (_, idx) => shiftDay(limitDay, idx - 6));
    const counts7 = week7.map(dayActivityCount);
    const max7 = Math.max(...counts7, 1);
    const elapsedDays = Math.max(1, Math.round((asDay(limitDay) - asDay(START_DAY)) / 86400000) + 1);
    const activeDaysTotal = [
      ...new Set([...runtime.entries.map((e) => e.date), ...Object.keys(state.history || {})])
    ].filter((d) => d >= START_DAY && d <= limitDay && dayActivityCount(d) > 0).length;

    const sel = state.calSelected;
    const selEntries = runtime.entries.filter((e) => e.date === sel);
    const selCloud = renderCloudDaySummary(sel);
    const g = computeGrammarSnapshot();

    view.innerHTML = `
      <div class="cal-layout">
        <!-- Left: Interactive Monthly Calendar -->
        <section class="card">
          <div class="row-between">
            <button type="button" class="icon-btn" id="calPrevBtn" aria-label="上一个月" ${state.calMonth <= START_DAY.slice(0, 7) ? "disabled" : ""}>‹</button>
            <strong style="font-size:16px;font-family:var(--font-mono)">${state.calMonth.replace("-", " 年 ")} 月</strong>
            <button type="button" class="icon-btn" id="calNextBtn" aria-label="下一个月" ${state.calMonth >= limitDay.slice(0, 7) ? "disabled" : ""}>›</button>
          </div>
          <div class="cal-grid">
            ${[..."一二三四五六日"].map((w) => `<span class="cal-weekday">${w}</span>`).join("")}
            ${cells}
          </div>
          <p class="section-desc" style="margin-top:12px">绿色表示当天有英语练习，橙色底边表示今天。点击任意日期查看当天详情。</p>
        </section>

        <!-- Right: 7-Day Trend & Cumulative Progress -->
        <section class="card stack-md">
          <div>
            <p class="eyebrow">LEARNING MOMENTUM</p>
            <h2 style="font-size:18px;line-height:26px">计划至今 · ${activeDaysTotal} / ${elapsedDays} 天有练习</h2>
            <div class="progress-track" style="margin-top:10px">
              <div class="progress-fill" style="width:${Math.min(100, Math.round((activeDaysTotal / elapsedDays) * 100))}%"></div>
            </div>
          </div>

          <div>
            <div class="row-between">
              <strong style="font-size:14px">近 7 天活跃度</strong>
              <span class="tag tag-accent">${counts7.filter(Boolean).length} / 7 天达标</span>
            </div>
            <div class="chart-bars">
              ${week7
                .map(
                  (d, idx) => `
                  <div class="chart-col">
                    <span class="chart-val">${counts7[idx]}</span>
                    <div class="chart-bar ${counts7[idx] === 0 ? "empty" : ""}" style="height:${Math.max(8, Math.round((counts7[idx] / max7) * 86))}px"></div>
                    <span class="chart-date">${d.slice(5).replace("-", "/")}</span>
                  </div>`
                )
                .join("")}
            </div>
          </div>
        </section>
      </div>

      <!-- Selected Day Detail Panel -->
      <section class="card stack-sm" style="margin-bottom:28px">
        <div class="row-between">
          <h3 style="font-size:18px;line-height:26px">${esc(sel)} 学习详情</h3>
          <span class="tag tag-accent" style="font-family:var(--font-mono)">${dayActivityCount(sel)} 条活动</span>
        </div>
        ${(D.vocab[sel] || []).length ? `<div class="row" style="gap:6px">${D.vocab[sel].map((w) => `<span class="tag">${esc(w)}</span>`).join("")}</div>` : ""}
        ${selEntries.map((e) => renderEntryCardHtml(e, { compact: true })).join("")}
        ${selCloud}
        ${!selEntries.length && !selCloud ? `<p class="section-desc">当天暂无记录，无记录日期无需补交。</p>` : ""}
      </section>

      <!-- Weekly Summaries -->
      <div class="section-head">
        <div>
          <h2>每周学习总结</h2>
          <p class="section-desc">北京时间 · 周一至周日 · 按实际有练习的日期自动汇总</p>
        </div>
      </div>

      <div class="stack-md">
        ${Object.keys(D.weeks)
          .sort()
          .reverse()
          .map((wk) => {
            const w = D.weeks[wk];
            const rows = runtime.entries.filter((e) => e.date >= wk && e.date <= w.end);
            const isleMistakes = g.islandEvents.filter((e) => e.date >= wk && e.date <= w.end);
            const weekHistDays = Object.keys(state.history || {}).filter((d) => d >= wk && d <= w.end);
            return `
              <section class="card stack-md">
                <div class="row-between">
                  <div>
                    <span class="tag" style="font-family:var(--font-mono)">${esc(wk)} — ${esc(w.end)}</span>
                    <span class="tag ${w.end >= D.updated ? "tag-accent" : ""}">${w.end >= D.updated ? "本周进行中" : "已结束"}</span>
                  </div>
                  <strong style="font-family:var(--font-mono);font-size:14px">${w.days} 天 · ${rows.length} 条记录</strong>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round((w.days / 7) * 100))}%"></div></div>
                <div class="row" style="gap:6px">${w.words.map((word) => `<span class="tag">${esc(word)}</span>`).join("")}</div>
                <div class="card-subtle stack-sm">
                  <strong style="font-size:14px">下一步学习建议</strong>
                  ${w.tips.map((t) => `<p style="font-size:14px;line-height:22px;color:var(--ink-secondary)">${esc(t)}</p>`).join("")}
                </div>
                ${weekHistDays.map(renderCloudDaySummary).join("")}
                ${
                  isleMistakes.length
                    ? `<details class="card-subtle"><summary style="cursor:pointer;font-weight:600;font-size:14px">代词岛本周错题与提示（${isleMistakes.length}）</summary><div style="margin-top:12px">${isleMistakes.map((e) => renderEntryCardHtml(e, { compact: true })).join("")}</div></details>`
                    : ""
                }
                <details class="card-subtle">
                  <summary style="cursor:pointer;font-weight:600;font-size:14px">展开本周全部原句与修改（${rows.length} 条）</summary>
                  <div style="margin-top:12px">${rows.map((e) => renderEntryCardHtml(e, { compact: true })).join("") || "<p>暂无记录</p>"}</div>
                </details>
              </section>
            `;
          })
          .join("")}
      </div>
    `;

    $("calPrevBtn").onclick = () => {
      state.calMonth = shiftDay(first, -1).slice(0, 7);
      state.calSelected = state.calMonth + "-01";
      renderCalendarTab();
    };
    $("calNextBtn").onclick = () => {
      state.calMonth = shiftDay(first, 32).slice(0, 7);
      state.calSelected = state.calMonth + "-01";
      renderCalendarTab();
    };
    view.querySelectorAll("[data-cal-day]").forEach((btn) => {
      btn.onclick = () => {
        state.calSelected = btn.dataset.calDay;
        renderCalendarTab();
      };
    });
    bindCommonEntryActions(view);
  }

  // =========================================================================
  // Tab: 每日反馈报告 (Student Daily Feedback Report)
  // =========================================================================
  function renderReportsTab() {
    const view = $("view");
    const reports = runtime.reports || [];
    if (!reports.length) {
      view.innerHTML = `
        <div class="empty-state">
          <strong style="font-size:18px">📋 暂无每日反馈报告</strong>
          <p>每晚 19:00（工作日）自动批改当天练习后，这里会实时生成专属的当日反馈报告与提升建议。</p>
          <button type="button" class="btn btn-primary btn-sm" id="goLessonFromEmpty">先去闯「🎯 今日关卡」</button>
        </div>
      `;
      if ($("goLessonFromEmpty")) $("goLessonFromEmpty").onclick = () => switchTab("lesson");
      return;
    }

    const activeDate = reports.some((r) => r.report_date === state.reportDate)
      ? state.reportDate
      : reports[0].report_date;
    state.reportDate = activeDate;
    const rep = reports.find((r) => r.report_date === activeDate) || reports[0];
    const st = rep.stats || {};
    const items = Array.isArray(rep.graded_items) ? rep.graded_items : [];
    const strengths = Array.isArray(rep.strengths) ? rep.strengths : [];
    const improvements = Array.isArray(rep.improvements) ? rep.improvements : [];
    const teacherNotes = runtime.feedback.filter((f) => f.target_type === "weekly" && f.target_id === rep.report_date);

    view.innerHTML = `
      <div class="stack-lg">
        <div class="row-between">
          <div>
            <p class="eyebrow">DAILY GRADING &amp; COACHING REPORT</p>
            <h2 style="font-size:22px;line-height:30px">📋 每日学习批改与反馈报告</h2>
            <p class="section-desc">每晚 19:00 自动批改当天练习记录，同步给出亮点总结、错题解析与明天提升建议。</p>
          </div>
          <div class="pill-filter-row" role="group" aria-label="切换报告日期">
            ${reports
              .slice(0, 7)
              .map(
                (r) =>
                  `<button type="button" class="filter-pill" data-report-date="${esc(r.report_date)}" aria-pressed="${r.report_date === activeDate}">${esc(r.report_date)}</button>`
              )
              .join("")}
          </div>
        </div>

        <section class="report-hero">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="tag tag-accent" style="font-family:var(--font-mono)">${esc(rep.report_date)}</span>
              <span class="tag">${esc(rep.author_name || "AI 学习助教")}</span>
            </div>
            <span class="report-score-pill">🌟 ${esc(rep.score_label || "稳步进步")}</span>
          </div>
          <h3 style="font-size:22px;line-height:30px">${esc(rep.headline)}</h3>
          <p style="font-size:15px;line-height:24px;color:var(--ink-secondary)">${esc(rep.summary)}</p>

          <div class="kpi-grid">
            <div class="kpi-card theme-green">
              <span class="kpi-top">今日关卡</span>
              <span class="kpi-value">${esc(st.lessonProgress ?? "—")}</span>
              <span class="kpi-sub">3 步专项练习</span>
            </div>
            <div class="kpi-card theme-sea">
              <span class="kpi-top">代词岛表现</span>
              <span class="kpi-value">${esc(st.islandAccuracy ?? "—")}</span>
              <span class="kpi-sub">首次正确率</span>
            </div>
            <div class="kpi-card theme-amber">
              <span class="kpi-top">句子与写作</span>
              <span class="kpi-value">${esc(st.entriesCount ?? "—")}</span>
              <span class="kpi-sub">当天有效英文产出</span>
            </div>
            <div class="kpi-card theme-coral">
              <span class="kpi-top">词汇掌握</span>
              <span class="kpi-value">${esc(st.vocabProgress ?? "—")}</span>
              <span class="kpi-sub">核心词汇背包</span>
            </div>
          </div>
        </section>

        ${
          items.length
            ? `<section class="stack-sm">
                <h3 style="font-size:18px;line-height:26px">✍️ 当日练习逐项批改</h3>
                <div class="stack-sm">
                  ${items
                    .map((it) => {
                      const vTag =
                        it.verdict === "correct"
                          ? `<span class="tag tag-success">✓ 做得对</span>`
                          : it.verdict === "improve"
                            ? `<span class="tag tag-amber">💡 可更地道</span>`
                            : `<span class="tag tag-danger">⚠ 需重点巩固</span>`;
                      return `
                        <div class="report-item">
                          <div class="row-between">
                            <div class="row" style="gap:6px">
                              <span class="tag">${esc(it.module || "练习")}</span>
                              ${vTag}
                            </div>
                            ${it.suggested ? `<button type="button" class="audio-btn" data-speak="${esc(it.suggested)}">${ICONS.speaker} <span>听地道表达</span> ${audioWavesMarkup()}</button>` : ""}
                          </div>
                          ${it.prompt ? `<p style="font-size:13.5px;color:var(--ink-muted);font-weight:600">${esc(it.prompt)}</p>` : ""}
                          ${it.student_answer ? `<div class="report-item-answer">你的作答：${esc(it.student_answer)}</div>` : ""}
                          ${it.suggested ? `<div class="sentence-corrected" style="font-size:16px;padding:9px 12px">推荐表达：${esc(it.suggested)}</div>` : ""}
                          ${it.feedback ? `<p class="entry-note">${esc(it.feedback)}</p>` : ""}
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              </section>`
            : ""
        }

        <div class="grid-2">
          <section class="report-box strengths">
            <h3 style="font-size:17px;color:var(--accent-lip)">✨ 今天做得特别棒</h3>
            <ul>
              ${strengths.map((s) => `<li>${esc(s)}</li>`).join("") || "<li>坚持打开英语冒险手记，保持每日英文接触！</li>"}
            </ul>
          </section>

          <section class="report-box improvements">
            <h3 style="font-size:17px;color:var(--amber-lip)">🚀 提升建议与改进方向</h3>
            <ul>
              ${improvements.map((s) => `<li>${esc(s)}</li>`).join("") || "<li>继续用英语描述今天的一件小事，练完顺手点喇叭跟读两遍。</li>"}
            </ul>
          </section>
        </div>

        ${
          rep.next_step
            ? `<section class="next-step-card">
                <div style="flex:1;min-width:220px">
                  <strong style="font-size:15px;color:var(--sea-dark);display:block;margin-bottom:4px">🎯 下一步行动小目标</strong>
                  <p style="font-size:14.5px;color:var(--ink)">${esc(rep.next_step)}</p>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="reportGoLessonBtn">马上去练一关 →</button>
              </section>`
            : ""
        }

        ${
          teacherNotes.length || isTeacher()
            ? `<section class="card card-compact stack-sm">
                <strong style="font-size:15px">🎓 Janice 老师补充寄语</strong>
                ${teacherNotes.map((n) => `<div class="teacher-comment-box"><strong>${esc(n.author_name || "Janice")}：</strong>${esc(n.content)}</div>`).join("")}
                ${
                  isTeacher()
                    ? `<form id="reportTeacherForm" class="inline-comment-form">
                        <input id="reportTeacherInput" type="text" placeholder="Janice 老师对这份当日反馈报告补充一句点评…">
                        <button type="submit" class="btn btn-amber btn-sm">补充发送</button>
                      </form>`
                    : ""
                }
              </section>`
            : ""
        }
      </div>
    `;

    view.querySelectorAll("[data-report-date]").forEach((btn) => {
      btn.onclick = () => {
        state.reportDate = btn.dataset.reportDate;
        renderReportsTab();
      };
    });
    view.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => speakEnglish(btn.dataset.speak, btn, 1.0);
    });
    if ($("reportGoLessonBtn")) {
      $("reportGoLessonBtn").onclick = () => switchTab("lesson");
    }
    if ($("reportTeacherForm")) {
      $("reportTeacherForm").onsubmit = async (e) => {
        e.preventDefault();
        const content = $("reportTeacherInput").value.trim();
        if (!content) return;
        try {
          await Cloud.upsertTeacherFeedback({
            targetType: "weekly",
            targetId: rep.report_date,
            authorId: runtime.user.id,
            authorName: runtime.profile.display_name || "Janice",
            content
          });
          toast("教师补充点评已实时同步！", "success");
          await refreshAuxiliaryTables();
        } catch (err) {
          toast(err.message || "发送失败", "warn");
        }
      };
    }
  }

  // =========================================================================
  // Tab 7: 教师工作台 (Janice Teacher Desk)
  // =========================================================================
  function formatEventSummary(ev) {
    const p = ev.payload || {};
    switch (ev.event_type) {
      case "lesson_choice":
        return `今日练习「${p.lesson || ev.item_key}」选择题：选了 "${p.choice}"（答案：${p.expected}）`;
      case "lesson_gap":
        return `今日练习「${p.lesson || ev.item_key}」填空：填了 "${p.answer}"（答案：${p.expected}）`;
      case "lesson_write_draft":
        return `今日练习「${p.lesson || ev.item_key}」造句草稿：${p.text || "（空）"}`;
      case "lesson_complete":
        return `完成今日专项「${p.lesson || ev.item_key}」自查：${p.sentence || ""}`;
      case "island_answer":
        return `代词岛第 ${p.round || 1} 轮（${p.category || ""}）：${p.question || ""} → 填了 "${p.answer}"（答案：${p.expected}）`;
      case "island_drill_answer":
        return `语法地图换句练：${p.question || ""} → 填了 "${p.answer}"（答案：${p.expected}）`;
      case "quiz_answer":
        return `填空自测：${p.question || ""} → 填了 "${p.answer}"（答案：${p.expected}）`;
      case "draft_update":
        return `更新今日自由写作（${p.wordCount || 0} 词）：${(p.draft || "").slice(0, 100)}`;
      case "vocab_toggle":
        return `${p.learned ? "标为已掌握" : "取消掌握"}词汇：${p.word || ev.item_key}`;
      case "vocab_added":
        return `添加新词汇：${p.word} — ${p.meaning}`;
      case "entry_added":
        return `新增学习手记：${p.original || ""}`;
      case "teacher_feedback":
        return `Janice 发布了教师点评：${(p.content || "").slice(0, 80)}`;
      default:
        return `${ev.event_type} · ${ev.item_key || ""}`;
    }
  }

  function renderTeacherTab() {
    const view = $("view");
    if (!isTeacher()) {
      view.innerHTML = `<div class="empty-state"><strong>仅限教师账号访问</strong><p>请使用 Janice 教师账号登录。</p></div>`;
      return;
    }

    const events = runtime.recentEvents.filter((ev) => state.eventFilter === "all" || ev.module === state.eventFilter);
    const answeredEvents = runtime.recentEvents.filter((ev) => typeof ev.is_correct === "boolean");
    const rightRate = answeredEvents.length
      ? Math.round((answeredEvents.filter((ev) => ev.is_correct).length / answeredEvents.length) * 100)
      : 100;

    // Pronoun Island category accuracy across all runs
    const allRuns = [...(arcade().voyages || []), arcade().island].filter(Boolean);
    const catStats = ISLAND.types.map((name, k) => {
      let total = 0;
      let firstOk = 0;
      for (const run of allRuns) {
        (run.tries || []).forEach((t, idx) => {
          const q = run.route?.[idx];
          if (!t?.length || !ISLAND.quests[q] || ISLAND.quests[q][0] !== k) return;
          total++;
          if (t[0].ok) firstOk++;
        });
      }
      return { name, total, firstOk, pct: total ? Math.round((firstOk / total) * 100) : null };
    });

    const draftFeedback = runtime.feedback.filter((f) => f.target_type === "draft" && f.target_id === nowDay);

    view.innerHTML = `
      <div class="section-head">
        <div>
          <p class="eyebrow">JANICE TEACHER DESK</p>
          <h2>Janice 教师督学与实时批改台</h2>
          <p class="section-desc">实时监听 Justin 的每一次答题、造句与词汇更新，支持直接批改写作和补充学习手记。</p>
        </div>
        <div class="row" style="gap:8px">
          <button type="button" class="btn btn-secondary btn-sm" id="teacherRefreshBtn">刷新动态</button>
          <button type="button" class="btn btn-primary btn-sm" id="teacherAddEntryBtn">${ICONS.plus} 录入新学习手记</button>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:20px">
        <div class="kpi-card">
          <span class="kpi-top">实时记录操作</span>
          <span class="kpi-value">${runtime.recentEvents.length}</span>
          <span class="kpi-sub">最近 60 条云端事件</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">近期答题正确率</span>
          <span class="kpi-value">${answeredEvents.length ? rightRate + "%" : "—"}</span>
          <span class="kpi-sub">共统计 ${answeredEvents.length} 次答题</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">今日专项完成</span>
          <span class="kpi-value">${D.lessons.filter(([k]) => todayBank()[k]?.finished).length} / ${D.lessons.length}</span>
          <span class="kpi-sub">同步版本号 v${Math.max(1, runtime.rev)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-top">已发教师点评</span>
          <span class="kpi-value">${runtime.feedback.length}</span>
          <span class="kpi-sub">实时触达学生端</span>
        </div>
      </div>

      <div class="teacher-grid">
        <!-- Left: Live Practice Events Feed -->
        <section class="card stack-md">
          <div class="row-between">
            <strong style="font-size:16px">Justin 实时操作与答题流</strong>
            <select id="eventFilterSel" aria-label="按模块筛选动态" style="font-size:13px;padding:6px 10px">
              <option value="all" ${state.eventFilter === "all" ? "selected" : ""}>全部模块</option>
              <option value="daily_lesson" ${state.eventFilter === "daily_lesson" ? "selected" : ""}>今日练习</option>
              <option value="pronoun_island" ${state.eventFilter === "pronoun_island" ? "selected" : ""}>代词岛</option>
              <option value="free_practice" ${state.eventFilter === "free_practice" ? "selected" : ""}>自由写作与自测</option>
              <option value="vocabulary" ${state.eventFilter === "vocabulary" ? "selected" : ""}>词汇手记</option>
            </select>
          </div>
          <div class="event-feed">
            ${
              events.length
                ? events
                    .map(
                      (ev) => `
                      <div class="event-item">
                        <div class="row-between">
                          <div class="row" style="gap:6px">
                            <span class="tag">${esc(ev.module)}</span>
                            ${
                              ev.is_correct === true
                                ? `<span class="tag tag-success">✓ 答对</span>`
                                : ev.is_correct === false
                                  ? `<span class="tag tag-danger">× 需辅导</span>`
                                  : `<span class="tag tag-accent">已同步</span>`
                            }
                          </div>
                          <span class="event-time">${new Date(ev.created_at).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                        </div>
                        <p style="font-size:14px;line-height:20px;color:var(--ink)">${esc(formatEventSummary(ev))}</p>
                      </div>`
                    )
                    .join("")
                : `<div class="empty-state" style="padding:28px 16px"><strong>暂无实时操作事件</strong><p>Justin 登录后开始答题或写作，这里会自动实时刷新。</p></div>`
            }
          </div>
        </section>

        <!-- Right: Draft Grading + Pronoun Diagnostics + Quick Vocab -->
        <aside class="stack-md">
          <section class="card card-compact stack-sm">
            <strong style="font-size:15px">Justin 今日自由写作（实时）</strong>
            <div class="card-subtle" style="padding:12px">
              <p style="font-size:15px;line-height:24px;white-space:pre-wrap">${esc(state.draft || "Justin 今天还没有在自由写作区输入内容。")}</p>
            </div>
            ${draftFeedback.map((c) => `<div class="teacher-comment-box"><strong>已发批改：</strong>${esc(c.content)}</div>`).join("")}
            <form id="teacherDraftForm" class="stack-sm">
              <textarea id="teacherDraftText" rows="2" placeholder="写下给 Justin 今日写作的鼓励或修改建议…"></textarea>
              <button type="submit" class="btn btn-amber btn-sm">同步发送给 Justin</button>
            </form>
          </section>

          <section class="card card-compact stack-sm">
            <strong style="font-size:15px">代词岛四类格位诊断</strong>
            ${catStats
              .map(
                (c) => `
                <div>
                  <div class="row-between" style="margin-bottom:4px">
                    <span style="font-size:13px;font-weight:600">${esc(c.name)}</span>
                    <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-secondary)">${c.total ? `${c.firstOk}/${c.total} (${c.pct}%)` : "暂无数据"}</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill ${c.pct !== null && c.pct < 70 ? "amber" : "sea"}" style="width:${c.pct ?? 0}%"></div></div>
                </div>`
              )
              .join("")}
          </section>

          <section class="card card-compact stack-sm">
            <strong style="font-size:15px">快速布置新词汇</strong>
            <form id="teacherVocabForm" class="stack-sm">
              <input id="tVocabWord" type="text" placeholder="英文单词或短语，例如 curious" required>
              <input id="tVocabMeaning" type="text" placeholder="中文释义，例如 好奇的" required>
              <button type="submit" class="btn btn-primary btn-sm">同步加入 Justin 词库</button>
            </form>
          </section>
        </aside>
      </div>
    `;

    $("teacherRefreshBtn").onclick = () => refreshAuxiliaryTables();
    $("teacherAddEntryBtn").onclick = openEntryModal;
    $("eventFilterSel").onchange = (e) => {
      state.eventFilter = e.target.value;
      renderTeacherTab();
    };
    $("teacherDraftForm").onsubmit = async (e) => {
      e.preventDefault();
      const content = $("teacherDraftText").value.trim();
      if (!content) return;
      try {
        await Cloud.upsertTeacherFeedback({
          targetType: "draft",
          targetId: nowDay,
          authorId: runtime.user.id,
          authorName: runtime.profile.display_name || "Janice",
          content
        });
        toast("写作批改已实时同步！", "success");
        await refreshAuxiliaryTables();
      } catch (err) {
        toast(err.message || "发送失败", "warn");
      }
    };
    $("teacherVocabForm").onsubmit = async (e) => {
      e.preventDefault();
      const word = $("tVocabWord").value.trim();
      const meaning = $("tVocabMeaning").value.trim();
      if (!word || !meaning) return;
      try {
        await Cloud.addCustomVocab({ word, meaning, addedDate: nowDay, userId: runtime.user.id });
        toast(`已将「${word}」同步至 Justin 词汇手记！`, "success");
        $("tVocabWord").value = "";
        $("tVocabMeaning").value = "";
        await refreshAuxiliaryTables();
      } catch (err) {
        toast(err.message || "添加失败", "warn");
      }
    };
  }

  // =========================================================================
  // Modals: Auth Modal & Add Entry Modal
  // =========================================================================
  function openAuthModal() {
    const dlg = $("authDialog");
    const loginForm = $("loginForm");
    const accountPanel = $("accountPanel");
    const loginErr = $("loginError");
    loginErr.hidden = true;

    if (isLoggedIn()) {
      $("authDialogTitle").textContent = "当前登录账号";
      loginForm.hidden = true;
      accountPanel.hidden = false;
      $("accountSummary").innerHTML = `
        <div>
          <strong style="font-size:16px;display:block">${esc(runtime.profile.display_name)}</strong>
          <span style="font-size:13px;color:var(--ink-secondary);font-family:var(--font-mono)">${esc(runtime.profile.email)}</span>
        </div>
        <span class="role-badge ${isTeacher() ? "role-teacher" : "role-student"}">${isTeacher() ? "教师端 · Janice" : "学生端 · Justin"}</span>
      `;
    } else {
      $("authDialogTitle").textContent = "登录学习或教师账号";
      loginForm.hidden = false;
      accountPanel.hidden = true;
    }
    if (!dlg.open) dlg.showModal();
  }

  function openEntryModal() {
    if (!isLoggedIn()) {
      openAuthModal();
      return;
    }
    const dlg = $("entryDialog");
    $("entryDate").value = nowDay;
    $("entryOriginal").value = "";
    $("entryCorrected").value = "";
    $("entryNote").value = "";
    $("entryError").hidden = true;
    const rules = Object.entries(D.grammarTracker.rules).filter(([k]) => !ISLAND.rules.includes(k));
    $("entryRuleChecks").innerHTML = rules
      .map(
        ([k, label]) => `
        <label class="check-pill">
          <input type="checkbox" name="entryRules" value="${esc(k)}">
          <span>${esc(label)}</span>
        </label>`
      )
      .join("");
    if (!dlg.open) dlg.showModal();
  }

  function bindStaticControls() {
    $("brandHome").onclick = (e) => {
      e.preventDefault();
      switchTab("lesson");
    };
    $("tourStartBtn").onclick = () => startGuidedTour(0);
    $("sfxToggleBtn").onclick = () => {
      state.sfxEnabled = !state.sfxEnabled;
      saveLocalCache();
      renderChrome();
      if (state.sfxEnabled) playSfx("pop");
    };
    $("authTrigger").onclick = openAuthModal;
    bindTourControls();
    $("syncPill").onclick = () => {
      if (!isLoggedIn()) {
        openAuthModal();
        return;
      }
      if (runtime.pending) flushPendingSync();
      else {
        pullCloudProgress(false);
        refreshAuxiliaryTables();
      }
    };

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.onclick = () => $(btn.dataset.closeDialog)?.close();
    });

    $("togglePwdBtn").onclick = () => {
      const inp = $("loginPassword");
      const isPwd = inp.type === "password";
      inp.type = isPwd ? "text" : "password";
      $("togglePwdBtn").textContent = isPwd ? "隐藏" : "显示";
    };

    $("loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const email = $("loginEmail").value.trim();
      const password = $("loginPassword").value;
      const errEl = $("loginError");
      const submitBtn = $("loginSubmitBtn");
      errEl.hidden = true;
      if (!email || !password) {
        errEl.textContent = "请输入账号邮箱和密码。";
        errEl.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "正在验证…";
      try {
        const res = await Cloud.signIn(email, password);
        runtime.user = res.user;
        runtime.profile = res.profile || {
          id: res.user.id,
          email: res.user.email,
          display_name: res.user.user_metadata?.display_name || res.user.email.split("@")[0],
          role: res.user.user_metadata?.role || "student"
        };
        $("loginPassword").value = "";
        $("authDialog").close();
        if (isTeacher()) {
          state.tab = "teacher";
          toast(`欢迎 ${runtime.profile.display_name} 老师！已解锁教师工作台与实时批改。`, "success");
        } else {
          toast(`欢迎回来 ${runtime.profile.display_name}！所有修改将实时同步到云端。`, "success");
        }
        runtime.rev = -1;
        await pullCloudProgress(false);
        await refreshAuxiliaryTables();
        setupRealtime();
      } catch (err) {
        errEl.textContent = err.message || "登录失败，请检查账号密码。";
        errEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "登录并开启实时同步";
      }
    };

    $("logoutBtn").onclick = async () => {
      if (runtime.pending) {
        toast("还有未完成的同步队列，请稍候两秒再退出。", "warn");
        return;
      }
      await Cloud.signOut();
      runtime.user = null;
      runtime.profile = null;
      if (state.tab === "teacher") state.tab = "lesson";
      $("authDialog").close();
      setSyncPill("云端只读", "idle");
      toast("已退出账号，切换为只读预览。");
      renderAll();
    };

    $("modalSyncBtn").onclick = async () => {
      if (runtime.pending) await flushPendingSync();
      else await pullCloudProgress(false);
      await refreshAuxiliaryTables();
      toast("已与 Supabase 云端完成核对。", "success");
    };

    $("useCloudBtn").onclick = () => {
      if (!runtime.remoteRow) return;
      runtime.rev = runtime.remoteRow.version;
      runtime.pending = null;
      runtime.conflict = false;
      $("conflictBanner").hidden = true;
      hydrateProgress(runtime.remoteRow.progress);
      setSyncPill("已采用云端版", "synced");
      renderAll();
    };

    $("useLocalBtn").onclick = () => {
      if (!runtime.remoteRow) return;
      runtime.rev = runtime.remoteRow.version;
      runtime.pending.version = runtime.rev;
      runtime.conflict = false;
      $("conflictBanner").hidden = true;
      saveLocalCache();
      flushPendingSync();
      renderAll();
    };

    $("entryForm").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = $("entryError");
      const btn = $("entrySubmitBtn");
      errEl.hidden = true;
      const original = $("entryOriginal").value.trim();
      const corrected = $("entryCorrected").value.trim() || original;
      const note = $("entryNote").value.trim();
      const date = $("entryDate").value || nowDay;
      const topic = $("entryTopic").value;
      const grammarErrors = [...document.querySelectorAll('input[name="entryRules"]:checked')].map((i) => i.value);
      if (!original) {
        errEl.textContent = "请填写原始英文句子。";
        errEl.hidden = false;
        return;
      }
      btn.disabled = true;
      btn.textContent = "保存中…";
      try {
        const added = await Cloud.addJournalEntry(
          { date, original, corrected, note, topic, grammarErrors },
          runtime.user.id
        );
        await Cloud.logPracticeEvent({
          studentId: runtime.studentId,
          actorId: runtime.user.id,
          eventType: "entry_added",
          module: "journal",
          itemKey: added.id,
          payload: { original, corrected, topic }
        });
        $("entryDialog").close();
        toast("新手记已实时保存到 Supabase！", "success");
        await refreshAuxiliaryTables();
      } catch (err) {
        errEl.textContent = err.message || "保存失败，请重试。";
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = "保存到云端手记";
      }
    };

    // Keyboard shortcuts for Guided Tour & 今日练习 Step 1 (keys 1/2/3)
    document.addEventListener("keydown", (e) => {
      if (tourRuntime.active) {
        if (e.key === "Escape") {
          e.preventDefault();
          endGuidedTour(false);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          advanceTour(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          advanceTour(-1);
        }
        return;
      }
      if (state.tab !== "lesson") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (["1", "2", "3"].includes(e.key)) {
        const btn = document.querySelector(`[data-choice="${Number(e.key) - 1}"]`);
        if (btn && !btn.disabled) btn.click();
      }
    });

    window.addEventListener("online", () => {
      if (runtime.pending) flushPendingSync();
      else pullCloudProgress(false);
    });
    window.addEventListener("focus", () => pullCloudProgress(true));
    window.addEventListener("beforeunload", (e) => {
      if (runtime.pending && isLoggedIn()) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
    window.addEventListener("hashchange", () => {
      if (location.hash === "#island") switchTab("island");
    });
  }

  // =========================================================================
  // Interactive 6-Step Guided Onboarding Tour
  // =========================================================================
  const tourRuntime = {
    active: false,
    index: 0
  };

  const TOUR_STEPS = [
    {
      tab: "lesson",
      selector: ".brand-group",
      title: "欢迎来到英语冒险手记！",
      body: "我是你的探险狐狸向导！顶部紧凑栏实时记录着你的真实等级、XP 经验条和坚持天数——每完成 1 步闯关、收集 1 个单词、在代词岛拿 1 颗星都会涨经验升级！",
      interactive: () => `
        <span>点一下试试狐狸队长的互动反馈：</span>
        <button type="button" class="btn btn-amber btn-sm" id="tourHiFoxBtn">🦊 和狐狸队长击掌</button>
      `,
      bindInteractive: () => {
        const btn = $("tourHiFoxBtn");
        if (btn) {
          btn.onclick = () => {
            playSfx("correct");
            cheerMascot();
            burstStars(btn);
            btn.textContent = "✨ 击掌成功！准备出发";
          };
        }
      }
    },
    {
      tab: "lesson",
      selector: ".topbar-actions",
      title: "第 1 步：登录通行证 & 实时同步",
      body: "点击右上角「登录账号」，使用 Justin 学生账号登录后，你的每一次答题、造句和词汇打卡都会自动实时保存到 Supabase 云端；绿点亮起表示已同步，Janice 老师也能同步看到你的进步！",
      interactive: () =>
        isLoggedIn()
          ? `<span>✓ 当前已登录 ${esc(runtime.profile.display_name)}，云端实时同步已开启！</span>`
          : `
            <span>想现在就登录你的学习账号吗？</span>
            <button type="button" class="btn btn-primary btn-sm" id="tourLoginNowBtn">🔐 打开登录窗</button>
          `,
      bindInteractive: () => {
        const btn = $("tourLoginNowBtn");
        if (btn) {
          btn.onclick = () => {
            endGuidedTour(false);
            openAuthModal();
          };
        }
      }
    },
    {
      tab: "lesson",
      selector: ".lesson-layout > .card",
      title: "第 2 步：每天 5 分钟「🎯 今日关卡」",
      body: "系统会根据你的历史易错语法，每天推荐 1 个 5 分钟小关卡：先「选一选」（支持键盘 1/2/3 快捷键），再「填一填」，最后「自己写」一句真实经历，三步通关拿满 +75 XP！",
      interactive: () => `
        <span>点击试听本关的神经网络真人英语发音：</span>
        <button type="button" class="audio-btn" id="tourSampleSpeakBtn">${ICONS.speaker} <span>试听例句</span> ${audioWavesMarkup()}</button>
      `,
      bindInteractive: () => {
        const btn = $("tourSampleSpeakBtn");
        if (btn) {
          btn.onclick = () => {
            speakEnglish("I tried a new game yesterday.", btn, 1.0);
          };
        }
      }
    },
    {
      tab: "island",
      selector: ".island-shell",
      title: "第 3 步：扬帆闯关「⛵ 代词岛」",
      body: "内置 600 道 A1 代词实战题！一轮 12 题分为三关：选词启航 → 看中文填词 → 独立拼写。一次答对小船前进一步并点亮金星 ★；答错的题会自动归入「🗺️ 语法地图」帮你针对性巩固。",
      interactive: null
    },
    {
      tab: "practice",
      selector: ".shadow-player",
      title: "第 4 步：真人发音 & 「🎒 词汇背包」",
      body: "这里有专属的「全词库连播跟读训练」播放器（每词自动留 1.8 秒停顿供大声跟读），下方每张单词卡都能切换「🔊 正常发音」与「🐢 0.72x 慢速」，学会了就点「+ 收入」装进背包！",
      interactive: () => `
        <span>马上试听一个核心单词（attitude 态度）：</span>
        <div class="audio-group">
          <button type="button" class="audio-btn" id="tourWordFastBtn">${ICONS.speaker} <span>正常</span> ${audioWavesMarkup()}</button>
          <button type="button" class="audio-btn audio-slow" id="tourWordSlowBtn">🐢 慢速 ${audioWavesMarkup()}</button>
        </div>
      `,
      bindInteractive: () => {
        if ($("tourWordFastBtn")) {
          $("tourWordFastBtn").onclick = (e) => {
            speakEnglish("attitude", e.currentTarget, 1.0);
            burstStars(e.currentTarget);
          };
        }
        if ($("tourWordSlowBtn")) {
          $("tourWordSlowBtn").onclick = (e) => {
            speakEnglish("attitude", e.currentTarget, 0.72);
          };
        }
      }
    },
    {
      tab: "journal",
      selector: ".filter-bar",
      title: "第 5 步：复盘「📖 冒险手记」与查日历",
      body: "「冒险手记」保存了你的每一句真实英文，黄色高亮直观标出修改点；随时可以按日期/主题搜索，或点右上角「记录新句子」。在「📅 航海日历」里还能看到坚持天数与每周成长报告！",
      interactive: () => `
        <span>你已经掌握全部玩法啦，随时可以再点顶部「🧭 新手指引」重温！</span>
      `,
      bindInteractive: null
    }
  ];

  function positionTourElements() {
    if (!tourRuntime.active) return;
    const step = TOUR_STEPS[tourRuntime.index];
    const spot = $("tourSpotlight");
    const card = $("tourCard");
    if (!spot || !card) return;

    const target = document.querySelector(step.selector);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let rect;
    if (target) {
      const raw = target.getBoundingClientRect();
      const pad = 6;
      const top = Math.max(8, raw.top - pad);
      const left = Math.max(8, raw.left - pad);
      const right = Math.min(vw - 8, raw.right + pad);
      const bottom = Math.min(vh - 8, raw.bottom + pad);
      rect = {
        top,
        left,
        width: Math.max(40, right - left),
        height: Math.max(36, Math.min(vh * 0.56, bottom - top))
      };
    } else {
      rect = { top: vh * 0.2, left: vw * 0.1, width: vw * 0.8, height: 120 };
    }

    spot.style.top = `${rect.top}px`;
    spot.style.left = `${rect.left}px`;
    spot.style.width = `${rect.width}px`;
    spot.style.height = `${rect.height}px`;

    // Measure card and place cleanly inside viewport without clipping
    const cardRect = card.getBoundingClientRect();
    const cw = cardRect.width || Math.min(390, vw - 28);
    const ch = cardRect.height || 240;

    let cardLeft = rect.left + rect.width / 2 - cw / 2;
    cardLeft = Math.max(14, Math.min(vw - cw - 14, cardLeft));

    let cardTop;
    const spaceBelow = vh - (rect.top + rect.height) - 16;
    const spaceAbove = rect.top - 16;
    if (spaceBelow >= ch + 10) {
      cardTop = rect.top + rect.height + 14;
    } else if (spaceAbove >= ch + 10) {
      cardTop = rect.top - ch - 14;
    } else {
      cardTop = Math.max(14, vh - ch - 16);
    }

    card.style.left = `${Math.round(cardLeft)}px`;
    card.style.top = `${Math.round(cardTop)}px`;
  }

  function renderTourStep() {
    const step = TOUR_STEPS[tourRuntime.index];
    if (!step) return;

    if (step.tab && state.tab !== step.tab) {
      state.tab = step.tab;
      saveLocalCache();
      renderChrome();
      renderView();
    }

    const total = TOUR_STEPS.length;
    $("tourStepPill").textContent = `STEP ${tourRuntime.index + 1} / ${total}`;
    $("tourTitle").textContent = step.title;
    $("tourBody").textContent = step.body;

    const interBox = $("tourInteractive");
    if (typeof step.interactive === "function") {
      interBox.hidden = false;
      interBox.innerHTML = step.interactive();
      if (typeof step.bindInteractive === "function") step.bindInteractive();
    } else {
      interBox.hidden = true;
      interBox.innerHTML = "";
    }

    $("tourDots").innerHTML = TOUR_STEPS.map(
      (_, i) => `<span class="tour-dot ${i === tourRuntime.index ? "active" : i < tourRuntime.index ? "done" : ""}"></span>`
    ).join("");

    $("tourPrevBtn").hidden = tourRuntime.index === 0;
    $("tourNextBtn").textContent = tourRuntime.index === total - 1 ? "🎉 开始英语冒险！" : "下一步 →";

    const target = document.querySelector(step.selector);
    if (target) {
      target.scrollIntoView({ behavior: "instant", block: "center" });
    }
    requestAnimationFrame(() => {
      positionTourElements();
      // Re-run once after any layout settle
      setTimeout(positionTourElements, 80);
    });
  }

  function startGuidedTour(startIndex = 0) {
    tourRuntime.active = true;
    tourRuntime.index = Math.max(0, Math.min(TOUR_STEPS.length - 1, startIndex));
    $("tourOverlay").hidden = false;
    playSfx("pop");
    renderTourStep();
  }

  function advanceTour(delta) {
    if (!tourRuntime.active) return;
    const next = tourRuntime.index + delta;
    if (next < 0) return;
    if (next >= TOUR_STEPS.length) {
      endGuidedTour(true);
      return;
    }
    tourRuntime.index = next;
    playSfx("pop");
    renderTourStep();
  }

  function endGuidedTour(completed) {
    tourRuntime.active = false;
    $("tourOverlay").hidden = true;
    state.tourDone = true;
    saveLocalCache();
    if (completed) {
      playSfx("levelup");
      cheerMascot();
      burstStars($("tourStartBtn"));
      switchTab("lesson");
      toast("🎉 新手指引完成！开始你的英语冒险吧！", "success");
    } else {
      renderChrome();
    }
  }

  function bindTourControls() {
    $("tourCloseBtn").onclick = () => endGuidedTour(false);
    $("tourSkipBtn").onclick = () => endGuidedTour(false);
    $("tourPrevBtn").onclick = () => advanceTour(-1);
    $("tourNextBtn").onclick = () => advanceTour(1);
    window.addEventListener("resize", () => {
      if (tourRuntime.active) positionTourElements();
    });
    window.addEventListener(
      "scroll",
      () => {
        if (tourRuntime.active) positionTourElements();
      },
      { passive: true }
    );
  }

  function setupRealtime() {
    Cloud.subscribeRealtime({
      onProgressChange: () => pullCloudProgress(false),
      onEntriesChange: () => refreshAuxiliaryTables(),
      onFeedbackChange: () => refreshAuxiliaryTables(),
      onVocabChange: () => refreshAuxiliaryTables(),
      onReportsChange: () => {
        refreshAuxiliaryTables();
        toast("📋 收到新的每日学习反馈报告！", "success");
      },
      onEventsChange: () => {
        if (isTeacher()) refreshAuxiliaryTables();
      },
      onStatus: (status) => {
        runtime.realtimeStatus = status;
      }
    });
  }

  function renderView() {
    switch (state.tab) {
      case "lesson":
        renderLessonTab();
        break;
      case "island":
        renderIslandTab(false);
        break;
      case "journal":
        renderJournalTab();
        break;
      case "grammar":
        renderGrammarTab();
        break;
      case "practice":
        renderPracticeTab();
        break;
      case "reports":
        renderReportsTab();
        break;
      case "calendar":
        renderCalendarTab();
        break;
      case "teacher":
        renderTeacherTab();
        break;
      default:
        state.tab = "lesson";
        renderLessonTab();
    }
  }

  function renderAll() {
    renderChrome();
    renderView();
  }

  // Bootstrap Application
  async function boot() {
    loadLocalCache();
    if (location.hash === "#island") state.tab = "island";
    bindStaticControls();
    renderAll();
    setSyncPill("连接云端…", "syncing");

    try {
      const auth = await Cloud.getCurrentAuth();
      runtime.user = auth.user;
      runtime.profile = auth.profile;
      if (state.tab === "teacher" && !isTeacher()) state.tab = "lesson";
    } catch {
      // Proceed as guest
    }

    await Promise.all([pullCloudProgress(false), refreshAuxiliaryTables()]);
    setupRealtime();

    // Gentle background safety poll in case WebSocket sleeps on mobile
    setInterval(() => {
      if (!document.hidden || runtime.pending) {
        pullCloudProgress(true);
      }
    }, 15000);
  }

  boot();
})();
