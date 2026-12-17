#!/usr/bin/env bash
# Mac Mini 一键部署脚本：安装早 9:00（每日新内容生成）与晚 19:00（每日批改反馈报告）两个 Antigravity 定时自动化
# 用法：在 Mac Mini 的 english-journal 仓库根目录运行：bash automation/setup-mac-mini.sh
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG_DIR="${HOME}/.gemini/config/sidecars"

# URL-encode REPO_DIR for file:// URI
REPO_URI="$(python3 -c 'import sys, urllib.parse; print("file://" + urllib.parse.quote(sys.argv[1]))' "$REPO_DIR")"

echo "检测到当前仓库路径: $REPO_DIR"
echo "将生成定时任务配置到: $CONFIG_DIR"

# 1. Morning 09:00 Mon-Fri: Generate tailored daily content + TTS audio + push
MORNING_DIR="$CONFIG_DIR/justin-daily-english-update"
mkdir -p "$MORNING_DIR"
python3 - "$REPO_DIR" "$REPO_URI" "$MORNING_DIR/sidecar.json" <<'PY'
import json, sys
repo_dir, repo_uri, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
prompt = (
    f"你是 Justin 英语冒险手记的每日学习内容自动更新助手。请在本地仓库 `{repo_dir}` 与 Supabase 项目 `zhqbwalnnknkozsqiapt`（english-journal）之间完成今日个性化学习内容更新：\n\n"
    "1. **读取 Justin 最新学习数据（使用 `supabase_mcp/execute_sql`）**：\n"
    "   - 一次性查询 `public.learning_progress`（`id = 'justin-main'`）、`public.practice_events`（最近 72 小时）、`public.journal_entries`（最近 15 条）、`public.custom_vocab`（全部）、`public.daily_reports`（最近 3 份）以及 `public.teacher_feedback`（最近点评）。\n"
    f"   - 读取本地 `{repo_dir}/js/daily-feed.js` 与 `js/data.js`，避免重复出题或重复词汇。\n\n"
    "2. **生成今日定制学习包（适合青少年 A1-A2 英语水平，中文讲解简洁友好）**：\n"
    "   - 若 Justin 在 `draft` 或近期 `lesson_complete` 中写了尚未收录到 `journal_entries` 的完整英文句子，为其整理原句、润色修正句、中文语法解析与语法标签，通过 `INSERT ... ON CONFLICT DO NOTHING` 写入 `public.journal_entries`。\n"
    "   - 挑选 3 个紧扣 Justin 近期主题或薄弱语法的新增核心英文词/短语，写入 `public.custom_vocab`（`ON CONFLICT (word) DO NOTHING`）。\n"
    f"   - 更新 `{repo_dir}/js/daily-feed.js`（`window.DAILY_FEED = {{ updatedDate, summary, extraRules, extraLessons, dailyQuiz }}`）：包含 1 个全新 3 步微课与 4 道定制填空自测题。\n\n"
    "3. **生成增量神经网络真人语音并更新缓存版本号**：\n"
    f"   - 将新增词汇与新增修正句写入 `{repo_dir}/daily-updates/.tts_extra.json`，运行：\n"
    f"     `python3 \"{repo_dir}/scripts/generate_daily_audio.py\" --extra-json \"{repo_dir}/daily-updates/.tts_extra.json\"`\n"
    "   - 确认输出 `DAILY_AUDIO_SYNC_OK`。\n\n"
    "4. **写入更新日志并自动推送线上网站**：\n"
    f"   - 写入 `{repo_dir}/daily-updates/YYYY-MM-DD.md`（严禁包含任何账号密码）。\n"
    "   - 运行 `node --check` 校验 `js/daily-feed.js`、`js/audio-manifest.js` 和 `js/app.js`。\n"
    "   - 先 `git pull --rebase origin main`，再 `git add index.html js/daily-feed.js js/audio-manifest.js audio/ daily-updates/YYYY-MM-DD.md`、`git commit` 并 `git push origin main`。"
)
cfg = {
    "builtin": "schedule",
    "args": ["CRON_TZ=Asia/Shanghai 0 9 * * 1-5", "agentapi", "new-conversation", "--", prompt],
    "restart_policy": "always",
    "display_name": "Justin 每日英语内容自动更新",
    "description": "每周一至周五上午 9:00（Asia/Shanghai）自动读取 Justin 在 Supabase 中的学习进度与错题，生成定制微课、自测题、新词汇与真人发音，并自动推送更新至 MacApex/english-journal 网站。",
    "agent_permissions": {
        "workspace_uris": [repo_uri],
        "access_grants": [
            "mcp(supabase_mcp/execute_sql)",
            "command(python3)",
            "command(node --check)",
            "command(git status)",
            "command(git pull)",
            "command(git add)",
            "command(git commit)",
            "command(git push)",
            "command(git rev-parse)"
        ]
    }
}
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)
print("✓ 已生成:", out_path)
PY

# 2. Evening 19:00 Mon-Fri: Grade today's practice and publish Student Daily Feedback Report to Supabase
EVENING_DIR="$CONFIG_DIR/justin-daily-evening-report"
mkdir -p "$EVENING_DIR"
python3 - "$REPO_DIR" "$REPO_URI" "$EVENING_DIR/sidecar.json" <<'PY'
import json, sys
repo_dir, repo_uri, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
prompt = (
    "你是 Justin 英语冒险手记的每日学习批改与反馈导师。请基于 Supabase 项目 `zhqbwalnnknkozsqiapt`（english-journal）中 Justin 当天（北京时间今日 `YYYY-MM-DD`）的全部学习与练习记录，完成批改并在学生端产出「当日反馈报告」：\n\n"
    "1. **拉取 Justin 今日全部学习记录（使用 `supabase_mcp/execute_sql`）**：\n"
    "   - 查询 `public.learning_progress`（`id = 'justin-main'`），检查今日 `guide[today]`（微课作答与造句）、`guide.arcade`（代词岛当日航程与错题）、`draft`（今日自由写作）、`answers`/`checked`（填空自测）与 `learned`（已掌握词汇）。\n"
    "   - 查询 `public.practice_events` 中今日（北京时间 00:00 至今）的全部操作与答题记录。\n"
    "   - 查询 `public.journal_entries` 中今日新增或最近 5 条记录。\n\n"
    "2. **细致批改与鼓励式诊断（面向青少年，具体、友好、可执行，不空泛夸奖）**：\n"
    "   - 对 Justin 今日的每一条造句、自由写作草稿、微课答题和代词岛错题逐项给出批改（`verdict`: `'correct'` | `'improve'` | `'needs_work'`），提供地道推荐表达（`suggested`）与简明中文解析（`feedback`）。\n"
    "   - 若当天尚无新练习，也要温柔提醒并结合最近薄弱点给出 1 个 5 分钟轻任务建议。\n"
    "   - 总结 2-3 条「今天做得特别棒（`strengths`）」、2-3 条「提升建议与改进方向（`improvements`）」以及 1 条具体的「下一步小目标（`next_step`）」。\n\n"
    "3. **实时发布到学生端「📋 每日反馈」页面（Supabase `public.daily_reports`）**：\n"
    "   - 使用 `supabase_mcp/execute_sql` 执行 `INSERT INTO public.daily_reports (report_date, headline, summary, score_label, stats, graded_items, strengths, improvements, next_step, author_name) VALUES (...) ON CONFLICT (report_date) DO UPDATE SET ...`。\n"
    "   - `stats` JSON 固定包含字段：`lessonProgress`、`islandAccuracy`、`entriesCount`、`vocabProgress`。\n"
    "   - 写入后前端会通过 Supabase Realtime 立即推送到 Justin 和 Janice 的「📋 每日反馈」标签页。\n\n"
    "4. **输出简洁中文汇报**：总结今日批改条数、核心亮点与明天重点建议。"
)
cfg = {
    "builtin": "schedule",
    "args": ["CRON_TZ=Asia/Shanghai 0 19 * * 1-5", "agentapi", "new-conversation", "--", prompt],
    "restart_policy": "always",
    "display_name": "Justin 每日学习批改与反馈报告",
    "description": "每周一至周五晚上 19:00（Asia/Shanghai）自动批改 Justin 当天的全部英语练习记录，并在学生端「每日反馈」页实时产出当日反馈报告、亮点总结与提升建议。",
    "agent_permissions": {
        "workspace_uris": [repo_uri],
        "access_grants": [
            "mcp(supabase_mcp/execute_sql)"
        ]
    }
}
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)
print("✓ 已生成:", out_path)
PY

echo ""
echo "🎉 两个定时自动化配置已写入本机 Antigravity！"
echo "请确认本机已登录 GitHub (gh auth status) 且已安装 python3 + edge-tts，然后在 Antigravity Automations 面板中手动开启："
echo "  1) Justin 每日英语内容自动更新（周一至周五 09:00）"
echo "  2) Justin 每日学习批改与反馈报告（周一至周五 19:00）"
