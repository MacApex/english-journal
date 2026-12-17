#!/usr/bin/env bash
# Mac Mini 一键部署脚本：自动探测本机 python3 (带 edge_tts) 与 node 绝对路径，
# 配置早 9:00（每日新内容生成）与晚 19:00（每日批改反馈报告）两个 Antigravity 定时自动化（通过 scripts/supabase_bridge.py 直连 Supabase，不依赖额外 MCP 插件）
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG_DIR="${HOME}/.gemini/config/sidecars"

# Detect exact python3 that has edge_tts installed
PY_BIN=""
for cand in "$(which python3 2>/dev/null || true)" \
            "/Library/Frameworks/Python.framework/Versions/3.14/bin/python3" \
            "/Library/Frameworks/Python.framework/Versions/3.13/bin/python3" \
            "/Library/Frameworks/Python.framework/Versions/3.12/bin/python3" \
            "/opt/homebrew/bin/python3" \
            "/usr/local/bin/python3"; do
  if [ -n "$cand" ] && [ -x "$cand" ] && "$cand" -c "import edge_tts" 2>/dev/null; then
    PY_BIN="$cand"
    break
  fi
done
PY_BIN="${PY_BIN:-$(which python3)}"

# Detect exact node binary
NODE_BIN="$(which node 2>/dev/null || true)"
for cand in "/usr/local/bin/node" "/opt/homebrew/bin/node" "$HOME/.local/bin/node"; do
  if [ -z "$NODE_BIN" ] && [ -x "$cand" ]; then NODE_BIN="$cand"; fi
done
NODE_BIN="${NODE_BIN:-node}"

REPO_URI="$("$PY_BIN" -c 'import sys, urllib.parse; print("file://" + urllib.parse.quote(sys.argv[1]))' "$REPO_DIR")"

echo "仓库路径 : $REPO_DIR"
echo "Python   : $PY_BIN"
echo "Node     : $NODE_BIN"

# 1. Morning 09:00 Mon-Fri: Generate tailored daily content + TTS audio + push
MORNING_DIR="$CONFIG_DIR/justin-daily-english-update"
mkdir -p "$MORNING_DIR"
"$PY_BIN" - "$REPO_DIR" "$REPO_URI" "$PY_BIN" "$NODE_BIN" "$MORNING_DIR/sidecar.json" <<'PY'
import json, sys
repo_dir, repo_uri, py_bin, node_bin, out_path = sys.argv[1:6]
prompt = (
    f"你是 Justin 英语冒险手记的每日学习内容自动更新助手。工作目录：`{repo_dir}`。\n\n"
    "1. **读取 Justin 最新学习数据（零 MCP 依赖，直连 Supabase）**：\n"
    f"   - 运行：`\"{py_bin}\" \"{repo_dir}/scripts/supabase_bridge.py\" dump`\n"
    f"   - 读取本地 `{repo_dir}/js/daily-feed.js` 与 `js/data.js`，避免重复出题或重复词汇。\n\n"
    "2. **生成今日定制学习包（适合青少年 A1-A2 英语水平，贴合游戏/日常/商业兴趣，中文讲解简洁友好）**：\n"
    f"   - 若 Justin 在 `draft` 或近期 `lesson_complete` 中写了尚未收录到 `journal_entries` 的完整英文句子，将其整理为 JSON 写入 `{repo_dir}/daily-updates/.new_entries.json` 并执行：`\"{py_bin}\" \"{repo_dir}/scripts/supabase_bridge.py\" add-entry \"{repo_dir}/daily-updates/.new_entries.json\"`。\n"
    f"   - 挑选 3 个紧扣近期主题或薄弱语法的新核心英文词/短语，写入 `{repo_dir}/daily-updates/.new_vocab.json` 并执行：`\"{py_bin}\" \"{repo_dir}/scripts/supabase_bridge.py\" add-vocab \"{repo_dir}/daily-updates/.new_vocab.json\"`。\n"
    f"   - 更新 `{repo_dir}/js/daily-feed.js`（保持 `window.DAILY_FEED = {{ updatedDate, summary, extraRules, activeLessons, dailyQuiz }}` 格式）：**严格控制 `activeLessons` 固定为 5 个精选专项**（3 个结合 Justin 近期错题/未完成项的「复习 · …」微课 + 2 个循序渐进的「新语法 · …」A1-A2 简单实用微课，每个保持 13 元组格式），并更新 4 道定制填空自测题 `dailyQuiz`。\n\n"
    "3. **生成增量神经网络真人语音并更新缓存版本号**：\n"
    f"   - 将新增词汇与新增修正句写入 `{repo_dir}/daily-updates/.tts_extra.json`（格式 `{{\"words\":[...],\"sentences\":[...]}}`），运行：\n"
    f"     `\"{py_bin}\" \"{repo_dir}/scripts/generate_daily_audio.py\" --extra-json \"{repo_dir}/daily-updates/.tts_extra.json\"`\n"
    "   - 确认输出 `DAILY_AUDIO_SYNC_OK`。\n\n"
    "4. **写入更新日志并自动推送线上网站**：\n"
    f"   - 在 `{repo_dir}/daily-updates/YYYY-MM-DD.md` 写入当日更新摘要（严禁写入任何账号密码）。\n"
    f"   - 运行 `\"{node_bin}\" --check \"{repo_dir}/js/daily-feed.js\"`、`\"{node_bin}\" --check \"{repo_dir}/js/audio-manifest.js\"`、`\"{node_bin}\" --check \"{repo_dir}/js/app.js\"`。\n"
    f"   - 在 `{repo_dir}` 执行：`git pull --rebase origin main`，再仅暂存正式文件 `git add index.html js/daily-feed.js js/audio-manifest.js audio/ daily-updates/YYYY-MM-DD.md`、`git commit -m \"Daily tailored English content for YYYY-MM-DD\"` 与 `git push origin main`。"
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
            f"command({py_bin})",
            "command(python3)",
            f"command({node_bin} --check)",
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
print("✓ 已更新:", out_path)
PY

# 2. Evening 19:00 Mon-Fri: Grade today's practice and publish Student Daily Feedback Report
EVENING_DIR="$CONFIG_DIR/justin-daily-evening-report"
mkdir -p "$EVENING_DIR"
"$PY_BIN" - "$REPO_DIR" "$REPO_URI" "$PY_BIN" "$EVENING_DIR/sidecar.json" <<'PY'
import json, sys
repo_dir, repo_uri, py_bin, out_path = sys.argv[1:5]
prompt = (
    f"你是 Justin 英语冒险手记的每日学习批改与反馈导师。工作目录：`{repo_dir}`。\n\n"
    "1. **拉取 Justin 今日全部学习记录（零 MCP 依赖，直连 Supabase）**：\n"
    f"   - 运行：`\"{py_bin}\" \"{repo_dir}/scripts/supabase_bridge.py\" dump`\n"
    "   - 检查今日（北京时间 `YYYY-MM-DD`）的 `guide[today]`（微课作答与造句）、`guide.arcade`（代词岛航程与错题）、`draft`（今日自由写作）、`answers`/`checked`（填空自测）、`learned`（已掌握词汇）、`recent_events` 与 `recent_entries`。\n\n"
    "2. **细致批改与鼓励式诊断（面向青少年，具体友好可执行）**：\n"
    "   - 对 Justin 今日的每一条造句、自由写作、微课答题和代词岛错题逐项批改（`verdict`: `'correct'` | `'improve'` | `'needs_work'`），给出地道推荐表达（`suggested`）与中文解析（`feedback`）。若当天尚无新练习，也要温柔提醒并结合最近薄弱点给出 1 个 5 分钟轻任务。\n"
    "   - 总结 2-3 条亮点（`strengths`）、2-3 条提升建议（`improvements`）和 1 条明天小目标（`next_step`）。\n\n"
    "3. **实时发布到学生端「📋 每日反馈」页面（Supabase `public.daily_reports`）**：\n"
    f"   - 将报告 JSON 写入 `{repo_dir}/daily-updates/.today_report.json`（含 `report_date`, `headline`, `summary`, `score_label`, `stats`: `{{lessonProgress, islandAccuracy, entriesCount, vocabProgress}}`, `graded_items`, `strengths`, `improvements`, `next_step`, `author_name`），然后运行：\n"
    f"     `\"{py_bin}\" \"{repo_dir}/scripts/supabase_bridge.py\" save-report \"{repo_dir}/daily-updates/.today_report.json\"`\n"
    "   - 写入后学生端会通过 Supabase Realtime 秒级收到当日反馈报告。\n\n"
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
            f"command({py_bin})",
            "command(python3)"
        ]
    }
}
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)
print("✓ 已更新:", out_path)
PY

echo "🎉 Mac Mini 双自动化任务已配置完成（零 MCP 依赖，直连 Supabase + 绝对路径锁定）！"
