# Graph Report - bit  (2026-12-05)

## Corpus Check
- 238 files · ~107,958 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 98 file(s) not represented in the graph (top: .ttf 56, (none) 12, .xml 7)

## Summary
- 2681 nodes · 4740 edges · 144 communities (111 shown, 33 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 185 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8e17a556`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Table of contents
- useApp
- Table of contents
- Scene03Learning.tsx
- Table of contents
- Table of contents
- Table of contents
- SceneSpotlight.tsx
- admin.py
- test_media.py
- environment
- ref_playwright
- auth.py
- User
- Subcommands
- jobs.py
- studio.py
- Subcommands
- Endpoints
- Subcommands
- video.py
- Subcommands
- Endpoints
- frontend/package.json
- OmniRoute — CLI Providers & Keys
- Admin lifecycle
- make_voice_elevenlabs.py
- remotion/package.json
- Subcommands
- Endpoints
- Subcommands
- Subcommands
- OmniRoute — Compression
- characters.py
- Subcommands
- Subcommands
- storage.py
- shotcraft-gsw/package.json
- Endpoints
- samkidz.py
- Subcommands
- pubspec.yaml
- Subcommands
- Subcommands
- imageops.py
- llm.py
- compilerOptions
- Endpoints
- OmniRoute — Monitoring & Health
- Subcommands
- Endpoints
- tts.py
- Endpoints
- الجناح الثلجي العالمية (هندسية فاخرة)
- Find Skills
- Endpoints
- Endpoints
- Endpoints
- compilerOptions
- Subcommands
- OmniRoute — A2A Protocol
- comfyui.py
- details_body.dart
- compilerOptions
- Subcommands
- omni-providers/SKILL.md
- المحامي العُماني الأول — تدقيق وصياغة المذكرات القضائية
- manifest.json
- Subcommands
- Subcommands
- صياغة ومراجعة المذكرات القضائية
- StatelessWidget
- Loli Kids | لولي كيدز — Channel Launch Video
- scan-voice.mjs
- Subcommands
- Long-running Codex tasks (#7287)
- Endpoints
- Ponytail
- .application
- تدقيق أداء yellow.blue.om (من 1 أغسطس إلى 4 نوفمبر 2026)
- Chat completions
- omni-settings/SKILL.md
- product.dart
- constants.dart
- مكتبة الإعلانات المستمرة
- Subcommands
- omni-budget/SKILL.md
- omni-cli-tools/SKILL.md
- omni-inference/SKILL.md
- omni-version-manager/SKILL.md
- Ctx
- AI Cartoon Studio | استوديو الكرتون بالذكاء الاصطناعي
- color_dot.dart
- Embeddings
- Text-to-speech
- Speech-to-text
- Web search
- Web fetch
- AI engines: what is real, what needs setup
- product_cart.dart
- main.dart
- details_screen.dart
- home_screen.dart
- طابور نشر حساب @gsw.oman (ينتظر ربط الحساب مع Windsor)
- omni-github-skills/SKILL.md
- Image generation
- omni-proxies/SKILL.md
- omni-tunnels/SKILL.md
- package:flutter/material.dart
- jobs.py
- ruflo
- فهرس الموسيقى (7 مقطوعات من المالك)
- MainActivity.kt
- store_app
- workflows/README.md
- ADMIN_GUIDE.md
- BACKUP.md
- DEPLOYMENT.md
- INSTALL.md
- TESTING.md
- USER_GUIDE_AR.md
- USER_GUIDE_EN.md
- YOUTUBE.md
- backup.sh
- restore.sh
- CLAUDE.md
- .claude/CLAUDE.md
- LaunchImage.imageset/README.md
- export_deliverables.sh
- preview.sh
- music/README.md
- shotcraft-gsw/README.md
- scripts.md
- upload

## God Nodes (most connected - your core abstractions)
1. `Table of contents` - 139 edges
2. `Table of contents` - 135 edges
3. `User` - 80 edges
4. `Table of contents` - 77 edges
5. `Table of contents` - 76 edges
6. `Table of contents` - 69 edges
7. `useApp()` - 47 edges
8. `Subcommands` - 38 edges
9. `Project` - 36 edges
10. `owned()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `API reference` --references--> `generate()`  [INFERRED]
  ai-cartoon-studio/docs/API.md → ai-cartoon-studio/backend/app/services/story.py
- `API reference` --references--> `synthesize()`  [INFERRED]
  ai-cartoon-studio/docs/API.md → ai-cartoon-studio/backend/app/engines/tts.py
- `patch_user()` --uses--> `AuthSession`  [INFERRED]
  ai-cartoon-studio/backend/app/routers/admin.py → ai-cartoon-studio/backend/app/models.py
- `dashboard()` --uses--> `Project`  [INFERRED]
  ai-cartoon-studio/backend/app/routers/admin.py → ai-cartoon-studio/backend/app/models.py
- `overview()` --uses--> `Project`  [INFERRED]
  ai-cartoon-studio/backend/app/routers/admin.py → ai-cartoon-studio/backend/app/models.py

## Import Cycles
- 2-file cycle: `ai-cartoon-studio/backend/app/engines/comfyui.py -> ai-cartoon-studio/backend/app/engines/registry.py -> ai-cartoon-studio/backend/app/engines/comfyui.py`
- 2-file cycle: `ai-cartoon-studio/backend/app/engines/imageops.py -> ai-cartoon-studio/backend/app/engines/registry.py -> ai-cartoon-studio/backend/app/engines/imageops.py`
- 2-file cycle: `ai-cartoon-studio/backend/app/engines/lipsync.py -> ai-cartoon-studio/backend/app/engines/registry.py -> ai-cartoon-studio/backend/app/engines/lipsync.py`
- 2-file cycle: `ai-cartoon-studio/backend/app/engines/registry.py -> ai-cartoon-studio/backend/app/engines/tts.py -> ai-cartoon-studio/backend/app/engines/registry.py`
- 2-file cycle: `ai-cartoon-studio/backend/app/engines/llm.py -> ai-cartoon-studio/backend/app/engines/registry.py -> ai-cartoon-studio/backend/app/engines/llm.py`

## Communities (144 total, 33 thin omitted)

### Community 0 - "Table of contents"
Cohesion: 0.01
Nodes (139): DELETE /api/settings/cache-metrics, DELETE /api/settings/feature-flags, DELETE /api/settings/free-proxies, DELETE /api/settings/lkgp-cache, DELETE /api/settings/local-corpus, DELETE /api/settings/model-aliases, DELETE /api/settings/notion, DELETE /api/settings/obsidian (+131 more)

### Community 1 - "useApp"
Cohesion: 0.06
Nodes (85): Admin(), blank, Characters(), reload(), save(), Dashboard(), Editor(), edit() (+77 more)

### Community 2 - "Table of contents"
Cohesion: 0.01
Nodes (135): DELETE /api/v1/agents/tasks, DELETE /api/v1/agents/tasks/{id}, DELETE /api/v1/batches/delete-completed, DELETE /api/v1/batches/{id}, DELETE /api/v1/files/{id}, DELETE /api/v1/management/proxies, DELETE /api/v1/management/proxy-subscriptions/{id}, DELETE /api/v1/{omnirouteCatchAll} (+127 more)

### Community 3 - "Scene03Learning.tsx"
Cohesion: 0.07
Nodes (111): AudioTimeline(), duckAmount(), MUSIC_DUCKED, MUSIC_LEVEL, MUSIC_SRC, musicVolume(), SFX_LEVEL, SFX_SRC (+103 more)

### Community 4 - "Table of contents"
Cohesion: 0.03
Nodes (77): DELETE /api/provider-nodes/{id}, DELETE /api/providers/{id}, DELETE /api/providers/{id}/interception-rules, DELETE /api/providers/{id}/param-filters, GET /api/provider-models, GET /api/provider-nodes, GET /api/providers, GET /api/providers/client (+69 more)

### Community 5 - "Table of contents"
Cohesion: 0.03
Nodes (76): DELETE /api/cli-tools/antigravity-mitm, DELETE /api/cli-tools/claude-settings, DELETE /api/cli-tools/cline-settings, DELETE /api/cli-tools/codewhale-settings, DELETE /api/cli-tools/codex-profiles, DELETE /api/cli-tools/codex-settings, DELETE /api/cli-tools/crush-settings, DELETE /api/cli-tools/deepseek-tui-settings (+68 more)

### Community 6 - "Table of contents"
Cohesion: 0.03
Nodes (69): DELETE /api/services/dario/admin/accounts, GET /api/services/9router/models, GET /api/services/9router/status, GET /api/services/bifrost/status, GET /api/services/cliproxy/accounts, GET /api/services/cliproxy/status, GET /api/services/dario/admin/accounts, GET /api/services/dario/admin/import-from-omniroute (+61 more)

### Community 7 - "SceneSpotlight.tsx"
Cohesion: 0.06
Nodes (56): alpha(), C, Cam, CamKey, camKeys(), clampOpt, Dust(), EASE (+48 more)

### Community 8 - "admin.py"
Cohesion: 0.11
Nodes (16): Base, get_db(), admin_user(), Activity, Asset, Setting, activity(), backup() (+8 more)

### Community 9 - "test_media.py"
Cohesion: 0.08
Nodes (22): admin(), client(), png_bytes(), _reg(), upload(), user(), wait_job(), test_character_consistency_rules() (+14 more)

### Community 10 - "environment"
Cohesion: 0.04
Nodes (48): build, depends_on, environment, extra_hosts, restart, volumes, condition, environment (+40 more)

### Community 11 - "ref_playwright"
Cohesion: 0.06
Nodes (28): {chromium}, fs, {chromium}, fs, {chromium}, fs, {chromium}, path (+20 more)

### Community 12 - "auth.py"
Cohesion: 0.11
Nodes (29): current_user(), log_activity(), AuthSession, ResetToken, change_password(), ChangePw, forgot(), Forgot (+21 more)

### Community 13 - "User"
Cohesion: 0.20
Nodes (19): owned(), now(), Project, Revision, rename(), create(), delete(), duplicate() (+11 more)

### Community 14 - "Subcommands"
Cohesion: 0.05
Nodes (40): `context-eng`, `context-eng add`, `context-eng analytics`, `context-eng assignments <id>`, `context-eng caveman`, `context-eng combos`, `context-eng config`, `context-eng config` (+32 more)

### Community 15 - "jobs.py"
Cohesion: 0.21
Nodes (12): session_scope(), Job, Ctx, dims(), h_animate(), h_image(), h_lipsync(), h_render() (+4 more)

### Community 16 - "studio.py"
Cohesion: 0.17
Nodes (23): User, adict(), cancel(), create_job(), engines(), estimate(), EstimateIn, get_job() (+15 more)

### Community 17 - "Subcommands"
Cohesion: 0.05
Nodes (38): `marketplace`, `memory`, `memory add`, `memory clear`, `memory delete <id>`, `memory get <id>`, `memory health`, `memory list` (+30 more)

### Community 18 - "Endpoints"
Cohesion: 0.05
Nodes (37): Authentication, DELETE /api/usage/token-limits, Endpoints, GET /api/usage/analytics, GET /api/usage/budget, GET /api/usage/budget/bulk, GET /api/usage/cache-health, GET /api/usage/call-logs (+29 more)

### Community 19 - "Subcommands"
Cohesion: 0.06
Nodes (33): `backup`, `backup auto`, `backup create`, `backup disable`, `backup enable`, `backup restore [backupId]`, `backup status`, `cloud agents` (+25 more)

### Community 20 - "video.py"
Cohesion: 0.23
Nodes (12): _asset(), build_ass(), build_srt(), _has_audio(), _motion_filter(), render_scene(), render_timeline(), resolve_scenes() (+4 more)

### Community 21 - "Subcommands"
Cohesion: 0.06
Nodes (31): `autostart`, `autostart disable`, `autostart enable`, `autostart status`, `autostart toggle`, /cli-skill-collector — Agent Skill Collector, `config`, `config get` (+23 more)

### Community 22 - "Endpoints"
Cohesion: 0.06
Nodes (30): 19 public routing strategies, Activate / deactivate a combo, Authentication, Auto-combo (recommended for production), Create a combo, DELETE /api/combos/{id}, DELETE /api/fallback/chains, Endpoints (+22 more)

### Community 23 - "frontend/package.json"
Cohesion: 0.08
Nodes (30): dependencies, lucide-react@0.453.0, next@14.2.15, react@18.3.1, react-dom@18.3.1, devDependencies, autoprefixer@10.4.20, postcss@8.4.47 (+22 more)

### Community 24 - "OmniRoute — CLI Providers & Keys"
Cohesion: 0.07
Nodes (29): API key management (OmniRoute keys), Compression (CLI), Configured provider connections, Errors, Health, Key policies, Models, OAuth providers (+21 more)

### Community 25 - "Admin lifecycle"
Cohesion: 0.07
Nodes (29): Admin lifecycle, Autostart (system tray / startup), Backup & restore, CLI capability skills, Config & environment, Connection, `dashboard`, Diagnostics (+21 more)

### Community 26 - "make_voice_elevenlabs.py"
Cohesion: 0.07
Nodes (43): audio_envelope(), render_audio_reactive(), _font_path(), render(), _wrap(), add(), cue(), hz() (+35 more)

### Community 27 - "remotion/package.json"
Cohesion: 0.09
Nodes (27): dependencies, react@^18.3.1, react-dom@^18.3.1, remotion@^4.0.538, @remotion/cli@^4.0.538, @types/react@^18.3.12, typescript@^5.6.3, description (+19 more)

### Community 28 - "Subcommands"
Cohesion: 0.08
Nodes (25): CI integration, Comparing models, Create a suite, Errors, `eval`, `eval cancel <runId>`, `eval create`, `eval get <runId>` (+17 more)

### Community 29 - "Endpoints"
Cohesion: 0.08
Nodes (25): Authentication, DELETE /api/keys/groups/{id}, DELETE /api/keys/groups/{id}/keys, DELETE /api/keys/groups/{id}/permissions, DELETE /api/keys/{id}, Endpoints, GET /api/keys, GET /api/keys/groups (+17 more)

### Community 30 - "Subcommands"
Cohesion: 0.08
Nodes (24): `cost`, Overview, `pricing`, `pricing defaults`, `pricing diff`, `pricing get <model>`, `pricing list`, `pricing set` (+16 more)

### Community 31 - "Subcommands"
Cohesion: 0.08
Nodes (24): `autostart`, `autostart disable`, `autostart enable`, `autostart status`, `autostart toggle`, `config`, `config get`, `config get <tool>` (+16 more)

### Community 32 - "OmniRoute — Compression"
Cohesion: 0.08
Nodes (23): Authentication, Disable compression, Enable Caveman (prose / chat), Enable RTK (best for coding agents), Enable stacked mode (maximum savings), Endpoints, Errors, GET /api/compression/engines (+15 more)

### Community 33 - "characters.py"
Cohesion: 0.19
Nodes (12): Character, cdict(), CharIn, CharPatch, create(), delete(), get(), list_chars() (+4 more)

### Community 34 - "Subcommands"
Cohesion: 0.09
Nodes (22): `keys`, `keys add <provider> [apiKey]`, `keys expiration`, `keys list`, `keys list`, `keys policy`, `keys regenerate <id>`, `keys remove <provider>` (+14 more)

### Community 35 - "Subcommands"
Cohesion: 0.09
Nodes (22): `audit`, `audit export <file>`, `audit get <id>`, `audit search <query>`, `audit stats`, `audit tail`, `logs`, Overview (+14 more)

### Community 36 - "storage.py"
Cohesion: 0.20
Nodes (11): load_workflow(), sub(), h_video_ai(), abs_path(), delete_asset_file(), kind_for(), probe(), register_file() (+3 more)

### Community 37 - "shotcraft-gsw/package.json"
Cohesion: 0.12
Nodes (21): dependencies, react@19.2.7, react-dom@19.2.7, remotion@4.0.484, @remotion/cli@4.0.484, devDependencies, @types/react@19.2.17, typescript@6.0.3 (+13 more)

### Community 38 - "Endpoints"
Cohesion: 0.10
Nodes (20): Authentication, Claude Desktop config, Core tool examples (live catalog: 110 tools), Cursor / VS Code config, DELETE /api/mcp/stream, Endpoints, GET /api/mcp/audit, GET /api/mcp/audit/stats (+12 more)

### Community 39 - "samkidz.py"
Cohesion: 0.18
Nodes (7): bible(), Episode, episode_status(), import_character(), new_episode(), overview(), workspace()

### Community 40 - "Subcommands"
Cohesion: 0.10
Nodes (19): Overview, Quick install, `quota`, `quota ensure <json>`, `quota preview`, `quota status`, `resilience`, `resilience breakers` (+11 more)

### Community 41 - "pubspec.yaml"
Cohesion: 0.10
Nodes (19): dependencies, cupertino_icons, flutter, google_fonts, description, dev_dependencies, flutter_localizations, flutter_test (+11 more)

### Community 42 - "Subcommands"
Cohesion: 0.11
Nodes (18): `batches`, `batches cancel <batchId>`, `batches create`, `batches errors <batchId>`, `batches get <batchId>`, `batches list`, `batches output <batchId>`, `batches submit` (+10 more)

### Community 43 - "Subcommands"
Cohesion: 0.11
Nodes (18): `compression`, `compression add`, `compression combos`, `compression configure`, `compression engine`, `compression get`, `compression language-packs`, `compression list` (+10 more)

### Community 44 - "imageops.py"
Cohesion: 0.28
Nodes (3): edit(), remove_background(), upscale()

### Community 45 - "llm.py"
Cohesion: 0.19
Nodes (14): describe(), gateway_generate(), gateway_health(), generate(), _hdr(), ollama_generate(), ollama_health(), parse_json() (+6 more)

### Community 46 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 47 - "Endpoints"
Cohesion: 0.11
Nodes (17): Authentication, Capability skills, CLI skills (omniroute binary), Differentiators vs OpenAI direct, Discover models, Endpoints, Errors, GET /api/auth/csrf (+9 more)

### Community 48 - "OmniRoute — Monitoring & Health"
Cohesion: 0.12
Nodes (16): Authentication, Budget guard (spend limit), Endpoints, Errors, GET /api/monitoring/compression, GET /api/monitoring/health, GET /api/provider-metrics, MCP audit log (+8 more)

### Community 49 - "Subcommands"
Cohesion: 0.12
Nodes (15): `a2a`, `a2a cancel <id>`, `a2a card`, `a2a get <id>`, `a2a invoke <skill>`, `a2a list`, `a2a logs <id>`, `a2a skills` (+7 more)

### Community 50 - "Endpoints"
Cohesion: 0.12
Nodes (15): Authentication, DELETE /api/sync/tokens/{id}, Endpoints, GET /api/cloud/models/alias, GET /api/sync/bundle, GET /api/sync/tokens, Overview, Payloads (+7 more)

### Community 51 - "tts.py"
Cohesion: 0.30
Nodes (10): describe(), _edge_available(), _espeak_available(), list_voices(), _piper_available(), _piper_models(), _post(), _run() (+2 more)

### Community 52 - "Endpoints"
Cohesion: 0.13
Nodes (14): Authentication, Endpoints, GET /api/models, GET /api/models/catalog, GET /api/models/openrouter-catalog, GET /api/v1/models, GET /api/v1/models/health, GET /api/v1/models/{model} (+6 more)

### Community 53 - "الجناح الثلجي العالمية (هندسية فاخرة)"
Cohesion: 0.13
Nodes (14): G1. نحوّل رؤيتك إلى واقع, G2. هندسة المستقبل, G3. الفخامة تبدأ من التفاصيل, G4. مساحتك الخاصة, G5. جدّد. رمّم. ارتقِ, G6. حلول هندسية متكاملة, Y1. أبعد من المألوف, Y2. اجعل علامتك لا تُنسى (+6 more)

### Community 54 - "Find Skills"
Cohesion: 0.14
Nodes (13): Common Skill Categories, Find Skills, How to Help Users Find Skills, Step 1: Understand What They Need, Step 2: Check the Leaderboard First, Step 3: Search for Skills, Step 4: Verify Quality Before Recommending, Step 5: Present Options to the User (+5 more)

### Community 55 - "Endpoints"
Cohesion: 0.15
Nodes (12): Authentication, DELETE /api/cache, DELETE /api/cache/entries, DELETE /api/cache/reasoning, DELETE /api/cache/stats, Endpoints, GET /api/cache, GET /api/cache/entries (+4 more)

### Community 56 - "Endpoints"
Cohesion: 0.15
Nodes (12): Authentication, Endpoints, GET /api/context/rtk/config, GET /api/context/rtk/discover, GET /api/context/rtk/filters, GET /api/context/rtk/learn, GET /api/context/rtk/raw-output/{id}, Overview (+4 more)

### Community 57 - "Endpoints"
Cohesion: 0.15
Nodes (12): Authentication, DELETE /api/webhooks/{id}, Endpoints, GET /api/webhooks, GET /api/webhooks/{id}, GET /api/webhooks/{id}/deliveries, Overview, Payloads (+4 more)

### Community 58 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 59 - "Subcommands"
Cohesion: 0.17
Nodes (11): Overview, Quick install, Subcommands, `tunnel`, `tunnel create [type]`, `tunnel info <type>`, `tunnel list`, `tunnel logs <type>` (+3 more)

### Community 60 - "OmniRoute — A2A Protocol"
Cohesion: 0.17
Nodes (11): Authentication, Available skills, Call example (JSON-RPC 2.0), Discovery, Endpoints, Errors, OmniRoute — A2A Protocol, Overview (+3 more)

### Community 61 - "comfyui.py"
Cohesion: 0.15
Nodes (12): base_values(), _client(), describe(), health(), run_workflow(), upload_image(), workflow_exists(), describe() (+4 more)

### Community 62 - "details_body.dart"
Cohesion: 0.18
Nodes (3): build, product, build

### Community 63 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, jsx, module, moduleResolution, noEmit, resolveJsonModule, skipLibCheck (+3 more)

### Community 64 - "Subcommands"
Cohesion: 0.18
Nodes (10): `mcp`, `mcp call <tool> [argsJson]`, `mcp disable`, `mcp enable`, `mcp restart`, `mcp scopes`, `mcp status`, Overview (+2 more)

### Community 65 - "omni-providers/SKILL.md"
Cohesion: 0.18
Nodes (9): Endpoint reference, Additional endpoints, Authentication, Endpoints, GET /api/provider-metrics, GET /api/providers/health-matrix, Overview, Payloads (+1 more)

### Community 66 - "المحامي العُماني الأول — تدقيق وصياغة المذكرات القضائية"
Cohesion: 0.18
Nodes (10): أوضاع العمل, الإخراج, القاعدة الذهبية — الدقة قبل الإقناع, المحامي العُماني الأول — تدقيق وصياغة المذكرات القضائية, المرجعية التشريعية العُمانية (تحقّق من الأرقام والتعديلات قبل الاستشهاد), الهوية, الوضع (1): التدقيق — مذكرة كتبها المستخدم أو محاميه, الوضع (2): التحليل — مذكرة الخصم أو صحيفة دعواه (+2 more)

### Community 67 - "manifest.json"
Cohesion: 0.18
Nodes (10): background_color, description, display, icons, name, orientation, prefer_related_applications, short_name (+2 more)

### Community 68 - "Subcommands"
Cohesion: 0.20
Nodes (9): `models add <provider> <model-id>`, `models edit <provider> <model-id>`, `models manual <provider>`, `models [provider]`, `models remove <provider> <model-id>`, `models test-add <model>`, Overview, Quick install (+1 more)

### Community 69 - "Subcommands"
Cohesion: 0.20
Nodes (9): `combo combo`, `combo create <name>`, `combo delete <name>`, `combo list`, `combo switch <name>`, Overview, Quick install, Subcommands (+1 more)

### Community 70 - "صياغة ومراجعة المذكرات القضائية"
Cohesion: 0.20
Nodes (9): أسلوب التفاعل, الدور والهوية (Role), المرحلة الأولى: التحليل الاستراتيجي (تُعرض للمستخدم قبل أو مع المسودة), المرحلة الثالثة: المراجعة والتدقيق الذاتي (Self-Review), المرحلة الثانية: صياغة مذكرة الرد (Drafting), الهدف الأساسي (Objective), خطوات التنفيذ (Workflow), صياغة ومراجعة المذكرات القضائية (+1 more)

### Community 71 - "StatelessWidget"
Cohesion: 0.20
Nodes (7): DetailsBody, build, image, ProductImage, size, HomeBody, ProductCard

### Community 72 - "Loli Kids | لولي كيدز — Channel Launch Video"
Cohesion: 0.20
Nodes (9): Artwork: what is real and what is drawn, Audio, Fonts, Generating the Omani voice (ElevenLabs), Loli Kids | لولي كيدز — Channel Launch Video, Project structure, Render it (one command), Script (+1 more)

### Community 73 - "scan-voice.mjs"
Cohesion: 0.20
Nodes (5): board, ids, lines, root, voiceDir

### Community 74 - "Subcommands"
Cohesion: 0.22
Nodes (8): `doctor`, `health`, `health components`, `health watch`, Overview, Quick install, `status`, Subcommands

### Community 75 - "Long-running Codex tasks (#7287)"
Cohesion: 0.22
Nodes (8): Defaults decision, Long-running Codex tasks (#7287), Overview, Quick install, Recommended multi-hour recipe, Session affinity (default off), Stream idle timeout (default 10 minutes), Subcommands

### Community 76 - "Endpoints"
Cohesion: 0.22
Nodes (8): Authentication, Endpoints, GET /api/system/env/repair, GET /api/system/version, Overview, Payloads, POST /api/system/env/repair, POST /api/system/version

### Community 77 - "Ponytail"
Cohesion: 0.22
Nodes (8): Boundaries, Intensity, Output, Persistence, Ponytail, Rules, The ladder, When NOT to be lazy

### Community 78 - ".application"
Cohesion: 0.22
Nodes (3): Flutter, AppDelegate, UIKit

### Community 79 - "تدقيق أداء yellow.blue.om (من 1 أغسطس إلى 4 نوفمبر 2026)"
Cohesion: 0.22
Nodes (8): الأرقام كما هي, تحديث بعد لقطة شاشة التطبيق (4 نوفمبر، قرابة 12:30 بتوقيت الهاتف), تدقيق أداء yellow.blue.om (من 1 أغسطس إلى 4 نوفمبر 2026), خطة الاختبار المقترحة لأسبوع, ما تغيّر في القراءة (فرضية، 3 ريلز فقط), ما يبدو صحيحاً (يحتاج اختباراً), محاذير, ملحق: مقارنة القديم بالجديد (6 نوفمبر 2026، 18:01 بتوقيت مسقط)

### Community 80 - "Chat completions"
Cohesion: 0.25
Nodes (8): Anthropic format example, Chat completions, Discover, Endpoints, Errors, OpenAI format example, Reasoning / thinking, Tool use

### Community 81 - "omni-settings/SKILL.md"
Cohesion: 0.25
Nodes (6): Endpoint reference, Authentication, Endpoints, GET /api/settings/thinking-budget — behavior, Overview, Payloads

### Community 82 - "product.dart"
Cohesion: 0.25
Nodes (4): image, price, Product, products

### Community 83 - "constants.dart"
Cohesion: 0.25
Nodes (7): kBackgroundColor, kBlueColor, kDefaultPadding, kPrimaryColor, kSecondaryColor, kTextColor, kTextLightColor

### Community 84 - "مكتبة الإعلانات المستمرة"
Cohesion: 0.25
Nodes (7): الجناح الثلجي: 15 فيديو, الجناح الثلجي: 30 صورة, الفصل البصري, ما لا ننتجه بدون مدخلات, مكتبة الإعلانات المستمرة, يلو اند بلو: 15 فيديو, يلو اند بلو: 30 صورة

### Community 85 - "Subcommands"
Cohesion: 0.29
Nodes (6): `chat [prompt]`, Overview, Quick install, `repl`, `stream [prompt]`, Subcommands

### Community 86 - "omni-budget/SKILL.md"
Cohesion: 0.29
Nodes (6): Authentication, Endpoints, GET /api/rate-limit, Overview, Payloads, POST /api/rate-limit

### Community 87 - "omni-cli-tools/SKILL.md"
Cohesion: 0.29
Nodes (5): Endpoint reference, Authentication, Endpoints, Overview, Payloads

### Community 88 - "omni-inference/SKILL.md"
Cohesion: 0.29
Nodes (5): Endpoint reference, Authentication, Endpoints, Overview, Payloads

### Community 89 - "omni-version-manager/SKILL.md"
Cohesion: 0.29
Nodes (5): Endpoint reference, Authentication, Endpoints, Overview, Payloads

### Community 91 - "AI Cartoon Studio | استوديو الكرتون بالذكاء الاصطناعي"
Cohesion: 0.29
Nodes (6): AI Cartoon Studio | استوديو الكرتون بالذكاء الاصطناعي, Architecture notes, Documentation, Layout, Quick start, Status (honest summary)

### Community 92 - "color_dot.dart"
Cohesion: 0.29
Nodes (4): build, ColorDot, fillColor, isSelected

### Community 93 - "Embeddings"
Cohesion: 0.33
Nodes (6): Batch input, Discover, Embeddings, Endpoint, Errors, Example

### Community 94 - "Text-to-speech"
Cohesion: 0.33
Nodes (6): Discover, Endpoint, Errors, Example, Text-to-speech, Voices

### Community 95 - "Speech-to-text"
Cohesion: 0.33
Nodes (6): Discover, Endpoints, Errors, Example, Speech-to-text, Supported formats

### Community 96 - "Web search"
Cohesion: 0.33
Nodes (6): Discover, Endpoint, Errors, Example, Parameters, Web search

### Community 97 - "Web fetch"
Cohesion: 0.33
Nodes (6): Discover, Endpoint, Errors, Example, Parameters, Web fetch

### Community 98 - "AI engines: what is real, what needs setup"
Cohesion: 0.33
Nodes (5): AI engines: what is real, what needs setup, Character consistency, Licenses (summary - always verify before commercial use), Low Resource mode, Setting up ComfyUI

### Community 99 - "product_cart.dart"
Cohesion: 0.33
Nodes (4): build, itemIndex, press, product

### Community 100 - "main.dart"
Cohesion: 0.33
Nodes (3): build, main, MyApp

### Community 101 - "details_screen.dart"
Cohesion: 0.33
Nodes (4): build, detailsAppBar, DetailsScreen, product

### Community 102 - "home_screen.dart"
Cohesion: 0.33
Nodes (3): build, homeAppBar, HomeScreen

### Community 103 - "طابور نشر حساب @gsw.oman (ينتظر ربط الحساب مع Windsor)"
Cohesion: 0.33
Nodes (5): 5 نوفمبر 2026, تأكيد نهائي (4 نوفمبر، بعد تحديث الأداة), تحديث نهاية يوم 4 نوفمبر, حالة النشر على @gsw.oman (4 نوفمبر 2026), طابور نشر حساب @gsw.oman (ينتظر ربط الحساب مع Windsor)

### Community 104 - "omni-github-skills/SKILL.md"
Cohesion: 0.40
Nodes (4): Authentication, Endpoints, Overview, Payloads

### Community 105 - "Image generation"
Cohesion: 0.40
Nodes (5): Discover, Endpoints, Errors, Generate example, Image generation

### Community 106 - "omni-proxies/SKILL.md"
Cohesion: 0.40
Nodes (4): Authentication, Endpoints, Overview, Payloads

### Community 107 - "omni-tunnels/SKILL.md"
Cohesion: 0.40
Nodes (4): Authentication, Endpoints, Overview, Payloads

### Community 109 - "jobs.py"
Cohesion: 0.09
Nodes (11): _env(), Settings, init_engine(), health(), lifespan(), migrate(), unhandled(), apply_low_resource() (+3 more)

### Community 110 - "ruflo"
Cohesion: 0.50
Nodes (3): npx, ruflo, @claude-flow/cli

### Community 111 - "فهرس الموسيقى (7 مقطوعات من المالك)"
Cohesion: 0.50
Nodes (3): فهرس الموسيقى (7 مقطوعات من المالك), قواعد التركيب, نقاط بداية جاهزة (ثانية) لمقاطع 14 إلى 16 ثانية

### Community 143 - "upload"
Cohesion: 0.25
Nodes (4): delete(), file(), list_assets(), upload()

## Knowledge Gaps
- **34 isolated node(s):** `build`, `main`, `build`, `detailsAppBar`, `product` (+29 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1778 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Table of contents` connect `Table of contents` to `omni-inference/SKILL.md`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Are the 68 inferred relationships involving `User` (e.g. with `admin_user()` and `current_user()`) actually correct?**
  _`User` has 68 INFERRED edges - model-reasoned connections that need verification._
- **What connects `build`, `main`, `build` to the rest of the system?**
  _34 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Table of contents` be split into smaller, more focused modules?**
  _Cohesion score 0.014388489208633094 - nodes in this community are weakly interconnected._
- **Why does `User` connect `studio.py` to `characters.py`, `samkidz.py`, `admin.py`, `auth.py`, `User`, `jobs.py`, `upload`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `useApp` be split into smaller, more focused modules?**
  _Cohesion score 0.05549592099613568 - nodes in this community are weakly interconnected._
- **Should `Table of contents` be split into smaller, more focused modules?**
  _Cohesion score 0.014814814814814815 - nodes in this community are weakly interconnected._