// Supabase real-time sync, Auth, and collaborative data client for english-journal
// Project: english-journal (zhqbwalnnknkozsqiapt)

(function () {
  const SUPABASE_URL = "https://zhqbwalnnknkozsqiapt.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpocWJ3YWxubmtua296c3FpYXB0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MTYwMzAsImV4cCI6MjExMjk5MjAzMH0.fyX4Vvv_pgR-5qfkfgauGI6Wcrjsu6mM_XMP7L28qaw";
  const PROGRESS_ROW_ID = "justin-main";

  let client = null;
  let realtimeChannel = null;

  function initClient() {
    if (!client && window.supabase && typeof window.supabase.createClient === "function") {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: "justin-english-journal-v2-auth"
        },
        realtime: {
          params: { eventsPerSecond: 10 }
        }
      });
    }
    return client;
  }

  async function signIn(email, password) {
    const sb = initClient();
    if (!sb) throw new Error("Supabase SDK 尚未加载，请检查网络连接。");
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password
    });
    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        throw new Error("邮箱或密码不正确，请核对后再试。");
      }
      throw new Error(error.message || "登录失败，请稍后重试。");
    }
    const profile = await fetchProfile(data.user.id);
    return { session: data.session, user: data.user, profile };
  }

  async function signOut() {
    const sb = initClient();
    if (!sb) return;
    await sb.auth.signOut({ scope: "local" });
  }

  async function getCurrentAuth() {
    const sb = initClient();
    if (!sb) return { session: null, user: null, profile: null };
    const { data: { session } } = await sb.auth.getSession();
    if (!session || !session.user) {
      return { session: null, user: null, profile: null };
    }
    const profile = await fetchProfile(session.user.id);
    return { session, user: session.user, profile };
  }

  async function fetchProfile(userId) {
    const sb = initClient();
    if (!sb || !userId) return null;
    const { data, error } = await sb
      .from("profiles")
      .select("id, email, display_name, role")
      .eq("id", userId)
      .maybeSingle();
    if (error) return null;
    return data;
  }

  async function fetchProgress() {
    const sb = initClient();
    if (!sb) throw new Error("离线状态");
    const { data, error } = await sb
      .from("learning_progress")
      .select("id, student_id, version, progress, updated_by, updated_at")
      .eq("id", PROGRESS_ROW_ID)
      .single();
    if (error) throw error;
    return data;
  }

  async function saveProgressOptimistic(expectedVersion, progressObj, userId) {
    const sb = initClient();
    if (!sb) throw new Error("离线状态");
    const nextVersion = expectedVersion + 1;
    const { data, error } = await sb
      .from("learning_progress")
      .update({
        version: nextVersion,
        progress: progressObj,
        updated_by: userId || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", PROGRESS_ROW_ID)
      .eq("version", expectedVersion)
      .select("id, version, progress, updated_at");
    if (error) throw error;
    if (!data || !data.length) {
      return { conflict: true };
    }
    return { conflict: false, row: data[0] };
  }

  async function logPracticeEvent({ studentId, actorId, eventType, module, itemKey, payload, isCorrect }) {
    const sb = initClient();
    if (!sb || !actorId) return;
    try {
      await sb.from("practice_events").insert({
        student_id: studentId || null,
        actor_id: actorId,
        event_type: eventType,
        module,
        item_key: itemKey || null,
        payload: payload || {},
        is_correct: typeof isCorrect === "boolean" ? isCorrect : null
      });
    } catch {
      // Non-blocking audit event
    }
  }

  async function fetchRecentEvents(limit = 60) {
    const sb = initClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("practice_events")
      .select("id, event_type, module, item_key, payload, is_correct, created_at, actor_id")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) return [];
    return data || [];
  }

  async function fetchJournalEntries() {
    const sb = initClient();
    if (!sb) return null;
    const { data, error } = await sb
      .from("journal_entries")
      .select("id, entry_date, original, corrected, note, topic, grammar_errors, created_at")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) return null;
    return (data || []).map(row => ({
      id: row.id,
      date: row.entry_date,
      original: row.original,
      corrected: row.corrected,
      note: row.note || "",
      topic: row.topic || "日常交流",
      grammarErrors: Array.isArray(row.grammar_errors) ? row.grammar_errors : []
    }));
  }

  async function addJournalEntry(entry, userId) {
    const sb = initClient();
    if (!sb) throw new Error("未连接云端");
    const id = entry.id || `entry-${entry.date}-${Date.now().toString(36)}`;
    const row = {
      id,
      entry_date: entry.date,
      original: entry.original.trim(),
      corrected: (entry.corrected || entry.original).trim(),
      note: (entry.note || "").trim(),
      topic: entry.topic || "日常交流",
      grammar_errors: Array.isArray(entry.grammarErrors) ? entry.grammarErrors : [],
      created_by: userId || null
    };
    const { data, error } = await sb
      .from("journal_entries")
      .insert(row)
      .select("id, entry_date, original, corrected, note, topic, grammar_errors")
      .single();
    if (error) throw error;
    return {
      id: data.id,
      date: data.entry_date,
      original: data.original,
      corrected: data.corrected,
      note: data.note || "",
      topic: data.topic || "日常交流",
      grammarErrors: data.grammar_errors || []
    };
  }

  async function deleteJournalEntry(id) {
    const sb = initClient();
    if (!sb) throw new Error("未连接云端");
    const { error } = await sb.from("journal_entries").delete().eq("id", id);
    if (error) throw error;
  }

  async function fetchTeacherFeedback() {
    const sb = initClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("teacher_feedback")
      .select("id, target_type, target_id, author_id, author_name, content, rating, created_at, updated_at")
      .order("created_at", { ascending: false });
    if (error) return [];
    return data || [];
  }

  async function upsertTeacherFeedback({ id, targetType, targetId, authorId, authorName, content, rating }) {
    const sb = initClient();
    if (!sb) throw new Error("未连接云端");
    if (id) {
      const { data, error } = await sb
        .from("teacher_feedback")
        .update({
          content: content.trim(),
          rating: rating || null,
          updated_at: new Date().toISOString()
        })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await sb
      .from("teacher_feedback")
      .insert({
        target_type: targetType,
        target_id: targetId,
        author_id: authorId || null,
        author_name: authorName || "Janice",
        content: content.trim(),
        rating: rating || null
      })
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteTeacherFeedback(id) {
    const sb = initClient();
    if (!sb) throw new Error("未连接云端");
    const { error } = await sb.from("teacher_feedback").delete().eq("id", id);
    if (error) throw error;
  }

  async function fetchCustomVocab() {
    const sb = initClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("custom_vocab")
      .select("id, word, meaning, added_date, created_at")
      .order("created_at", { ascending: false });
    if (error) return [];
    return data || [];
  }

  async function addCustomVocab({ word, meaning, addedDate, userId }) {
    const sb = initClient();
    if (!sb) throw new Error("未连接云端");
    const { data, error } = await sb
      .from("custom_vocab")
      .insert({
        word: word.trim(),
        meaning: meaning.trim(),
        added_date: addedDate,
        added_by: userId || null
      })
      .select("id, word, meaning, added_date")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("这个词汇已经在词库里了。");
      throw error;
    }
    return data;
  }

  async function fetchDailyReports(limit = 30) {
    const sb = initClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("daily_reports")
      .select("*")
      .order("report_date", { ascending: false })
      .limit(limit);
    if (error) return [];
    return data || [];
  }

  function subscribeRealtime(handlers) {
    const sb = initClient();
    if (!sb) return null;
    if (realtimeChannel) {
      sb.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    realtimeChannel = sb
      .channel("english-journal-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "learning_progress", filter: `id=eq.${PROGRESS_ROW_ID}` },
        () => handlers.onProgressChange && handlers.onProgressChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "journal_entries" },
        () => handlers.onEntriesChange && handlers.onEntriesChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teacher_feedback" },
        () => handlers.onFeedbackChange && handlers.onFeedbackChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "custom_vocab" },
        () => handlers.onVocabChange && handlers.onVocabChange()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "daily_reports" },
        () => handlers.onReportsChange && handlers.onReportsChange()
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "practice_events" },
        () => handlers.onEventsChange && handlers.onEventsChange()
      )
      .subscribe((status) => {
        if (handlers.onStatus) handlers.onStatus(status);
      });
    return realtimeChannel;
  }

  window.JournalCloud = {
    SUPABASE_URL,
    initClient,
    signIn,
    signOut,
    getCurrentAuth,
    fetchProfile,
    fetchProgress,
    saveProgressOptimistic,
    logPracticeEvent,
    fetchRecentEvents,
    fetchJournalEntries,
    addJournalEntry,
    deleteJournalEntry,
    fetchTeacherFeedback,
    upsertTeacherFeedback,
    deleteTeacherFeedback,
    fetchCustomVocab,
    addCustomVocab,
    fetchDailyReports,
    subscribeRealtime
  };
})();
