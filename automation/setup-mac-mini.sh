#!/usr/bin/env bash
# Mac Mini 一键部署脚本：自动探测本机 python3 (带 edge_tts) 与 node 绝对路径，
# 配置早 9:00（每日 5 关新内容生成）与晚 19:00（每日批改反馈报告）两个 Antigravity 定时自动化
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

# 1. Morning 09:00 Mon-Fri: Generate tailored 5-lesson daily pack + TTS audio + push
MORNING_DIR="$CONFIG_DIR/justin-daily-english-update"
mkdir -p "$MORNING_DIR"
"$PY_BIN" - "$REPO_DIR" "$REPO_URI" "$PY_BIN" "$NODE_BIN" "$MORNING_DIR/sidecar.json" <<'PY'
import json, sys
repo_dir, repo_uri, py_bin, node_bin, out_path = sys.argv[1:6]
prompt = (
    f"你是 Justin 英语冒险手记的每日学习内容自动更新助手。工作目录：`{repo_dir}`。\n"
    "请严格按顺序单独执行每条命令（不要用 `&&` 拼接不同命令，以确保权限精确匹配）：\n\n"
    "1. **先拉齐远程代码并读取 Justin 最新学情（零 MCP 依赖）**：\n"
    "   - 首先执行 `git pull --rebase origin main` 确保工作区与远程一致。\n"
    f"   - 运行 `{py_bin} scripts/supabase_bridge.py dump` 读取 Justin 的最新进度、答题事件、手记、词库与最近批改报告。\n"
    f"   - 读取本地 `{repo_dir}/js/daily-feed.js`、`js/data.js` 与 `{repo_dir}/docs/egu-grammar-roadmap.md`，避免重复出题或重复词汇，并按《Essential Grammar in Use》系统路线图推进。\n\n"
    "2. **生成今日 5 关定制学习包（青少年 A1-A2，贴合游戏/日常/商业兴趣，中文讲解简明友好）**：\n"
    f"   - 若 Justin 在 `draft` 或近期 `lesson_complete` 中写了尚未收录到 `journal_entries` 的完整英文句子，写入 `{repo_dir}/daily-updates/.new_entries.json` 后运行 `{py_bin} scripts/supabase_bridge.py add-entry daily-updates/.new_entries.json`。\n"
    f"   - 挑选 3 个紧扣近期主题或薄弱语法的新核心英文词/短语，写入 `{repo_dir}/daily-updates/.new_vocab.json` 后运行 `{py_bin} scripts/supabase_bridge.py add-vocab daily-updates/.new_vocab.json`。\n"
    f"   - 更新 `{repo_dir}/js/daily-feed.js`（保持 `window.DAILY_FEED = {{ updatedDate, summary, extraRules, activeLessons, dailyQuiz }}` 格式）：\n"
    "     * **`activeLessons` 必须严格固定为 5 个精选知识点**：3 个结合 Justin 近期错题/未完成项的「复习 · …」微课 + 2 个简单实用的「新语法 · …」A1-A2 基础微课（每项保持标准 13 元组格式）；\n"
    f"     * **2 个「新语法 · …」必须严格遵循 `{repo_dir}/docs/egu-grammar-roadmap.md`**：从当前最靠前阶段（阶段一 → 阶段二 → 阶段三 → 阶段四）中尚未完成（`⬜` 或待补子点的 `🔄`）的较简单单元依次挑选，循序渐进系统覆盖全书 115 单元，并在 `extraRules` 规则说明末尾标注对应单元号（如 `（EGU Unit 1）`），同时更新 `docs/egu-grammar-roadmap.md` 中对应单元的状态与日期；\n"
    "     * **启发式引导与防剧透出题规范（必须严格遵守）**：\n"
    "       - **严禁直接泄露答案**：绝不在微课标题（`name`）、引导语（`question`）、填空题干（`gap`）、自测题干（`dailyQuiz`）或括号提示中直接写出答案词、变形步骤或变形结果（禁止出现如 `(填 This)`、`(填今日新词 expensive)`、`(加 's)`、`(like 后面接动作加 -ing)` 这类抄写式提示）；`summary` 与右侧栏显示的 `extraRules` 也要使用与当题**不同词汇**的通用简短举例，避免与当日题干撞词撞句。\n"
    "       - **Step 1 选一选（`question` & `reason`）**：新语法微课先给出 1–2 个使用**不同日常词汇**的简短对照例句，再抛一个观察小问题引导 Justin 自己发现规律并作答；复习微课只给情境和 1 个自查线索（如“先看空格前是哪个动词？”）引导回忆，不直接背出答案。`reason`（作答后显示）重在讲清判断逻辑。\n"
    "       - **Step 2 填一填（`gap` & `hint`）**：词形变化题括号里**只给词根原形**（如 `(play)`、`(friend)`），绝不写变化规则或词尾；功能词/新词填空只给中文语义或 **2–3 个候选小词池**（如 `(从 a / an 中选)`、`(表示“总是”，从 always / often / never 中选)`），必须由 Justin 自己判断。答错时显示的 `hint` 作为二级思路线索（提示观察方向），**不要直接写出 `solution` 答案拼写**（前端已提供折叠的「查看参考答案」）。\n"
    "       - **Step 3 自己写（`promptText`）**：给出贴近游戏/日常/商业兴趣的真实表达情境与可用词汇原料，鼓励独立造句，不给只剩一空的整句模板。\n"
    "       - **自测题（`dailyQuiz`）**：同样遵循防剧透原则——变形题只给词根原形，选词题只给中文语义或小词池，把语法解析留到提交后显示的第 3 项中。\n"
    "     * 将对应语法规则写入 `extraRules`（举例须避开当日题干用词）；\n"
    "     * 更新 4 道紧扣今日 5 个知识点的定制填空自测题 `dailyQuiz`。\n\n"
    "3. **生成增量神经网络真人语音并自动刷新防缓存版本号**：\n"
    f"   - 将新增词汇与新增修正句写入 `{repo_dir}/daily-updates/.tts_extra.json`（格式 `{{\"words\":[...],\"sentences\":[...]}}`）。\n"
    f"   - 运行 `{py_bin} scripts/generate_daily_audio.py --extra-json daily-updates/.tts_extra.json`，确认输出 `DAILY_AUDIO_SYNC_OK`。\n\n"
    "4. **写入更新日志、校验语法并推送上线**：\n"
    "   - 提交前快速复核 `js/daily-feed.js`，确认所有题干、括号提示和 `hint` 均未直接泄露答案词。\n"
    f"   - 在 `{repo_dir}/daily-updates/YYYY-MM-DD.md` 写入简洁的当日更新摘要（严禁写入任何账号密码）。\n"
    f"   - 分别运行 `{node_bin} --check js/daily-feed.js`、`{node_bin} --check js/audio-manifest.js`、`{node_bin} --check js/app.js` 确认无语法错误。\n"
    "   - 依次执行：\n"
    "     1) `git add index.html js/daily-feed.js js/audio-manifest.js audio/ docs/egu-grammar-roadmap.md daily-updates/YYYY-MM-DD.md`\n"
    "     2) `git commit -m \"Daily 5-point English pack for YYYY-MM-DD\"`\n"
    "     3) `git push origin main`\n\n"
    "5. **输出简洁中文汇报**：列出今日 5 个精选知识点（3 复习 + 2 新语法，并注明对应 EGU Unit 编号）、新增词汇、新增语音条数及提交哈希。"
)
cfg = {
    "builtin": "schedule",
    "args": ["CRON_TZ=Asia/Shanghai 0 9 * * 1-5", "agentapi", "new-conversation", "--", prompt],
    "restart_policy": "always",
    "display_name": "Justin 每日英语内容自动更新",
    "description": "每周一至周五上午 9:00（Asia/Shanghai）自动读取 Justin 在 Supabase 中的学习进度与错题，生成固定 5 个精选知识点（3 复习 + 2 简单新语法）、3 个新词、4 道自测题与真人发音，并自动推送更新至 MacApex/english-journal 网站。",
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
    f"你是 Justin 英语冒险手记的每日学习批改与反馈导师。工作目录：`{repo_dir}`。\n"
    "请严格单独执行每条命令（不要用 `&&` 拼接）：\n\n"
    "1. **拉取 Justin 今日全部学习记录并核对今日 5 个知识点**：\n"
    f"   - 运行 `{py_bin} scripts/supabase_bridge.py dump`。\n"
    f"   - 读取本地 `{repo_dir}/js/daily-feed.js` 与 `{repo_dir}/docs/egu-grammar-roadmap.md`，了解今天布置的 5 个精选知识点（3 复习 + 2 简单新语法）及《Essential Grammar in Use》系统学习进度。\n"
    "   - 重点核查今日（北京时间 `YYYY-MM-DD`）的 `guide[today]`（微课作答与造句）、`guide.arcade`（代词岛当日航程与错题）、`draft`（今日自由写作）、`answers`/`checked`（填空自测）、`learned`（已掌握词汇）、`recent_events` 与 `recent_entries`。\n\n"
    "2. **细致批改与鼓励式诊断（面向青少年，具体友好可执行）**：\n"
    "   - 对 Justin 今日的每一条造句、自由写作、微课答题和代词岛错题逐项批改（`verdict`: `'correct'` | `'improve'` | `'needs_work'`），给出地道推荐表达（`suggested`）与简明中文解析（`feedback`）。若当天尚无新练习，也要温柔提醒并结合今日 5 个知识点给出 1 个 5 分钟轻任务。\n"
    "   - 总结 2-3 条亮点（`strengths`）、2-3 条提升建议（`improvements`，供次日早 9:00 出题参考）和 1 条明天小目标（`next_step`）。\n\n"
    "3. **实时发布到学生端「📋 每日反馈」页面（Supabase `public.daily_reports`）**：\n"
    f"   - 将报告 JSON 写入 `{repo_dir}/daily-updates/.today_report.json`（含 `report_date`, `headline`, `summary`, `score_label`, `stats`: `{{lessonProgress: \"X / 5 关\", islandAccuracy, entriesCount, vocabProgress}}`, `graded_items`, `strengths`, `improvements`, `next_step`, `author_name`）。\n"
    f"   - 运行 `{py_bin} scripts/supabase_bridge.py save-report daily-updates/.today_report.json`，学生端会通过 Supabase Realtime 秒级收到当日反馈报告。\n\n"
    "4. **输出简洁中文汇报**：总结今日批改条数、5 关完成情况、核心亮点与明天重点建议。"
)
cfg = {
    "builtin": "schedule",
    "args": ["CRON_TZ=Asia/Shanghai 0 19 * * 1-5", "agentapi", "new-conversation", "--", prompt],
    "restart_policy": "always",
    "display_name": "Justin 每日学习批改与反馈报告",
    "description": "每周一至周五晚上 19:00（Asia/Shanghai）自动对照今日 5 个精选知识点批改 Justin 当天的全部英语练习记录，并在学生端「每日反馈」页实时产出当日反馈报告与提升建议。",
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

echo "🎉 Mac Mini 双自动化任务已配置完成（零 MCP 依赖，直连 Supabase + 绝对路径锁定 + 5 关精选规则）！"
