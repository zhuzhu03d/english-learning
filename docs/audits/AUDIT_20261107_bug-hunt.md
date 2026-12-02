# 全仓 Bug 猎扫报告（独立复核版）

> 生成时间：2026-11-07 · 仓库：`D:\英语学习` · 代码基线：HEAD `3e63008`（另有工作区未提交改动，个别复核记录因此出现行号漂移，均已在条目内标注）。
> 复核状态标注：**verified** = 独立复核成立；**unconfirmed** = 复核未成立或疑似（按任务要求如实保留，未删除）。
> 证据说明：本报告各条「证据」均引自本次猎扫与独立复核的执行记录（含 node -e / node:sqlite / vm 加载真实源码的复现命令与输出、grep / git show / node --check 结果），本汇编环节未重复执行这些检查、未改动任何仓库文件。

## 总结论

本次全仓猎扫共产出 36 条原始条目，经语义去重（「错题本读路径契约断裂」两条同根因合并为 1 条）后为 **35 条：P0 0 条、P1 13 条、P2 22 条**。独立复核确认 32 条成立（verified）；3 条未成立（unconfirmed）——测评"按水平背单词"预设、跟读评分竞态、错题本 innerHTML 转义三处均已被当前 HEAD（`3e63008` 修复包）修复，报告中如实保留并逐条标注。P1 呈两条主线：其一，登录态前后端契约系统性断裂——排行榜、好友关注、会话管理、邮箱状态、学习计划、改密、错题本、401 语义等前端消费键名/路径与两套后端（worker 与旧 Express）实际返回普遍错位，且多被静默 catch + mock/本地兜底掩盖为"看似正常"；其二，Worker 后端判分与数据完整性缺陷——grammar fill_blank 空串判对可无限刷 XP、词汇 import 无校验可向全局共享词表投毒、`/api/data/migrate` 不幂等导致 UNIQUE 500 与成绩翻倍。P2 以 XP 防刷封顶缺口、并发一致性（games / joinGroup / state-writer）、输入无上限放大、日界口径分裂及数据文件损坏/重复为主。复核过程中发现的行号漂移、过时量化数据、严重度升降以及"主缺陷已被 HEAD 修复、仅余残留"等修正，均已逐条如实标注在对应条目内。

## 复核与去重统计

| 严重度 | 条数 | verified | unconfirmed |
|---|---|---|---|
| P0 | 0 | — | — |
| P1 | 13 | 13 | 0 |
| P2 | 22 | 19 | 3 |
| **合计** | **35** | **32** | **3** |

**去重记录**：原始 36 条 → 「错题本前后端契约断裂」（原 P1 条与原 `app.js:12196` P2 条）同根因（前端读 `data.items`/`data.stats`，两套后端实际返回 `notes`/`total`）合并，保留较高严重度 P1。`state-writer.js` 上的三条（非原子写入 / chunkedInserts 死循环 / migrate 不幂等）经比对为三个独立根因，未合并；`api.js` 上的两条（401 一刀切 / 非 JSON 错误 catch 空转）同属 request() 错误处理但根因不同，未合并。

---

## P0

未发现 P0 级问题（无崩溃白屏、无不可恢复的数据丢失、无可直接利用的入侵路径；多数 P1 均有本地兜底或登录态门槛，故未上探 P0）。

---

## P1（13 条）

### P1-1 错题本前后端契约断裂：前端读 `data.items`/`data.stats`，服务端返回 `notes`/`total`

- **位置**：`app.js:12223-12224`（`renderNotebookData(data.items || data || [])`、`if (data.stats && statsEl)`；报告原引 12195-12199/12196，行号漂移）、`app.js:12341-12358`（renderNotebookData；报告原引 12304-12321 实为 renderNotebookLocal）、`app.js:12353`（读 `item.wrongAnswer`）；`worker/src/routes/notebook.js:99-118`；`server/routes/notebook.js:82-104`
- **问题**：前端读 `data.items`/`data.stats`，两套后端 GET /api/notebook 实际都返回 `{notes, total, page}`（元素键为 `userAnswer` 而非 `wrongAnswer`）。整个响应对象被传入 renderNotebookData 后，`items.length===0` 判空失效（普通对象无 length），`items.forEach` 抛 TypeError，被 `.catch` 静默吞掉回退本地渲染；`data.stats` 分支为死代码，notebookStats（index.html:1232）永不填充。
- **证据**：worker notebook.js:104 `c.json({ notes, total, page })`，grep 确认 GET 响应绝无 items/stats 键；`api.js:64` request() 原样 `return res.json()`，无解包/改键层；node -e 对 `{notes:[…],total:1,page:1}` 复现：守卫穿透 → `TypeError: items.forEach is not a function` → `localRendered:true`；空列表 `{notes:[],total:0}` 同样 TypeError（连空态都画不出）；`getNotebookStats`（api.js:295）全前端零调用，且 /api/notebook/stats 返回键（totalNotes/masteredCount/pendingCount/byType）与前端读法也不匹配，非即插即用。
- **建议修法**：前端改消费 `data.notes` 与元素键 `userAnswer`，接 total/page 分页；统计改调 /api/notebook/stats 并做键名映射；需与下一条（写路径断）一并接线。
- **复核状态**：✅ **verified**（独立复核成立。原两份报告分别定 P1/P2，按去重规则保留 P1。复核补充：因 auto-collect 未接线、服务端错题表当前为空，用户可见影响今日为零、由本地兜底掩盖——但契约断裂本身完全成立，一旦接通写入路径立即变为真实数据不可见）

### P1-2 服务端错题本无任何数据来源：auto-collect 前端零调用，整条子系统为死代码

- **位置**：`api.js:273-275`（collectWrongAnswers 定义）；`worker/src/routes/notebook.js:19`（auto-collect 路由，:52 为 worker 侧唯一 `INSERT INTO wrong_answer_notes`）
- **问题**：POST /api/notebook/auto-collect 在 app.js / js/ / index.html 中零调用；`wrong_answer_notes` 表唯一写入方是该路由；app.js 全部 12 处判错落库点（6782/6794/7133/7231/7482/7485/7595/7719/7853/8153/8227/9473）均只 `state.questionRecords.push`；状态同步链（state-writer 三入口）只写 question_records 等表、从不写 wrong_answer_notes。迁移表 0020_notebook.sql、6 个端点、notebook.test.js 构成完整死代码；登录用户换设备/清浏览器数据后错题本为空（migrate 链只写 question_records，错题数据实际丢失）。
- **证据**：grep 全仓 `collectWrongAnswers|auto-collect` 仅命中 api.js 定义、两栈路由定义与 worker/tests/notebook.test.js；worker/src 无 cron/scheduled（grep 零命中）；renderNotebook 对登录用户 200 成功路径不回退本地（app.js:12217-12231）。
- **建议修法**：在练习判错处（或 markDontKnow/checkAnswer 落库后）调用 `apiAdapter.collectWrongAnswers` 同步错题，或服务端从 question_records 自动汇聚。
- **复核状态**：✅ **verified**（与上一条同属服务端错题本死代码，但根因不同：本条=写路径断、上条=读路径断。特别注意：若只按表面症状"修"响应形状（notes→items）而不接数据源，登录用户将从本地兜底切换为渲染服务端空表，错题本 UI 直接变空）

### P1-3 grammar quiz 判分题型由客户端声明 + fill_blank 清洗后空串恒判对：任意垃圾答案领满 XP

- **位置**：`worker/src/routes/grammar.js:416`（配合 :73-79 fill_blank 分支、:385-388 批查 SQL）
- **问题**：submit 批查题目只 `SELECT id,topic_id,correct_answer,xp_reward`（未取服务端 `question_type`，尽管该列存在且 /quiz/start:311 下发的是 DB 真值）；:416 判型取自请求体 `answer.questionType || answer.exerciseType`，完全攻击者可控；:73-79 fill_blank 分支 `userClean=userAnswer.replace(/[^a-z\s]/g,'')` 后 `correctClean.indexOf(userClean)!==-1` 对清洗后的空串恒真。对任意题声明 `questionType='fill_blank'` 并答 `???` 即整卷判对刷满 xp_reward + 准确率加成。
- **证据**：node -e 原样复刻 :66-103 函数实测：`['???','going','fill_blank']→true`、`['123','flowers']→true`、`['s','dogs']→true`（单字母子串伴生弱点）、`['!!!','A','fill_blank']→true`（multiple_choice 题被声明为 fill_blank 同样判对）；对照不 spoof 时判错、字面空串被 :67 拦截——证明漏洞由"客户端声明题型 + 清空后的空串"组合构成。种子数据全为 multiple_choice（seed-grammar.js:152-156）全量可打；XpService.award 纯累加无上限（xp.service.js:19-21）、middleware 目录无限流，单次最高 50×5+10=260 XP（:448）、可反复新建会话刷取，使本路由已有 🟠-4 防刷措施对判分完全失效。
- **建议修法**：:386 批查补取 `ge.question_type` 并 :416 改用服务端题型；fill_blank 分支对清洗后空串（或子串长度<2）直接判错。
- **复核状态**：✅ **verified**（node -e 纯逻辑复现，不依赖运行时条件）

### P1-4 词汇 import JSON 路径无内容校验：任意认证用户可向全局共享词表注入任意内容

- **位置**：`worker/src/services/vocabulary.service.js:332-354`（入口 `routes/vocabulary.js:711-730`）
- **问题**：POST /api/vocabulary/import 的 JSON 对象路径把任意 `{word,definition,translation,...}` 原样 INSERT 进**无 user_id 的全局共享** vocabulary 表（0012 迁移 `UNIQUE(word)` 仅挡重复词，首次注入成功）；六个绑定值无字符白名单、无长度上限，level 仅 toUpperCase 无 CEFR 枚举。内容经 GET /vocabulary、/autocomplete、quiz/games 出题对所有用户可见。CSV 路径有 `/^[a-zA-Z\s\-']+$/` 校验（routes/vocabulary.js:198）而 JSON 路径完全没有——双标不对称。
- **证据**：node -e 加载真实 service + mock db 实跑：payload `{word:'<img src=x onerror=alert(1)>', translation:'A'×100000, level:'NOT-CEFR; DROP TABLE users;--', category:'../../etc/passwd'}` 返回"已导入 1 个单词（跳过 0 个）"，捕获的 INSERT 绑定参数逐字为恶意内容（仅 level 被大写）；读取路径全为全局查询（service :59-67 无 user 过滤；games.js:114 → game.service.js:46-108 把 word/translation/definition 装进题目下发任意用户）。XSS 升级经逐处核对前端渲染（vocab-flashcard/list/review/search 均转义；phonetic 未转义但其数据源端点 404 走离线兜底、且 import 不写 phonetic）未证实，维持"疑似"原判。
- **建议修法**：对象路径复用 CSV 校验器（字符白名单 + 各字段长度上限 + level∈CEFR 六档），拒绝或剥离越界内容。
- **复核状态**：✅ **verified**（XSS 部分维持"未证实"；完整性破坏 + 全站可见 + 存储滥用面已足够 P1）

### P1-5 `request()` 把一切 401 一律当"登录已过期"：吞掉凭证错误文案并误清有效 token

- **位置**：`api.js:44-53`
- **问题**：401 分支无差别执行 `setToken(null)` + toast「登录已过期，请重新登录」+ 弹登录框 + 抛 `Error('认证已过期')`，从不读取响应体。而 worker `auth.js:88/:121`（登录，含错误密码）、`:164`（改密旧密码错）、`:253`（删户密码错）四处凭证错误均返回 401——用户输错密码看到两条误导文案、永远看不到真实的「用户名或密码错误」；改密/删户失败还会把**仍有效的会话在客户端清掉**（非预期登出）。
- **证据**：vm 加载 api.js 整文件原文 + stub fetch/localStorage 模拟三场景：A 登录错密码（401 `{error:'用户名或密码错误'}`）→ toast「登录已过期」+ err「认证已过期」；B changePassword 旧密码错（token 有效）→ `{ok:false,msg:'认证已过期'}`、token VALID→null、overlay 弹出；C deleteAccount 密码错 → 同样清 token（服务端在 DELETE 之前返回，无数据损失）。
- **建议修法**：401 分支先透传响应体，仅非 /api/auth/*（或响应体无凭证类标记）才走登出/清 token 流程。复核补充：纯 path 判别会把"token 真过期经 authenticateToken 返回的 401"误报为"旧密码错误"，更稳做法是服务端在凭证错误响应加显式标记（如 `credentialError:true`），客户端凭标记区分。
- **复核状态**：✅ **verified**

### P1-6 邮箱验证/密码重置邮件链接落地后无任何前端消费：验证/重置功能全链路不可达

- **位置**：`worker/src/routes/email.js:95`（verify 链接）、`:172`（reset 链接）；前端无对应落地
- **问题**：邮件生成 `APP_URL + '/verify-email?token=…'` 与 `'/reset-password?token=…'`，wrangler.toml:16 `not_found_handling='single-page-application'` 使链接落到 index.html 首页；全仓 grep 无任何 `URLSearchParams/location.search` 消费，也无对 /api/email/verify、/api/email/reset-password 的前端调用（worker 端点存活但成死接口）。用户点邮件链接只看到应用首页，token 永远无法使用：邮箱无法验证、忘记密码无法重置。
- **证据**：grep `URLSearchParams|location.search|searchParams` 于 app.js/api.js/index.html/js/ 零命中；api.js Email 区块仅 bindEmail/getEmailStatus/requestPasswordReset；app.js:13248-13291 forgot-password 流程发完 toast 即中断；js/router.js 为 hash 路由无该两路由；`git log -S 'verify-email'|'reset-password'|'URLSearchParams'`（限定前端文件）全空——历史上从未处理过。缓解事实：登录为用户名+密码且无 email_verified 门槛，主登录路径不受影响；RESEND_TOKEN 全仓未配置，当前邮件根本发不出——处于"邮件服务一旦激活立即触雷"的潜伏状态，激活后忘记密码的用户将永久无法找回账号，故维持 P1。
- **建议修法**：前端加载时解析查询串 token 并提供 /verify-email、/reset-password 落地表单（POST /api/email/verify、/api/email/reset-password），或邮件改发 hash 路由链接由 SPA 捕获。
- **复核状态**：✅ **verified**

### P1-7 邮箱状态消费 `data.bound` 键名断裂：已绑定用户永远显示"未绑定"

- **位置**：`app.js:13060-13079`（报告原引 13008，行号漂移约 60 行，代码逐字吻合）
- **问题**：worker `email.js:253-256`（旧栈同形）返回 `{email, emailVerified}`，无 `bound` 键；app.js 判断 `data.bound` 恒 undefined → 恒走 else 显示「未绑定」，「已绑定: xxx」分支为死代码，绑定按钮/输入框不复隐藏，诱导用户重复绑定。复核加重：bind 会 `UPDATE users SET email=?, email_verified=0`（email.js:88-92）且该写入先于发信 503 执行——重复绑定会**静默清零已验证状态**。
- **证据**：api.js:191-193 裸 GET，`request()` 无键名改写（grep `bound|emailVerified` 于 api.js 零命中）；node -e 以真实 payload `{email:'user@test.com',emailVerified:true}` 复刻分支输出「未绑定」，并验证改读 `data.email` 真值对 bound/unbound 两种 payload 均正确区分。
- **建议修法**：app.js 改读 `data.email` 是否非空（或服务端新增 bound 布尔下发）。
- **复核状态**：✅ **verified**

### P1-8 会话管理列表契约双重断裂：设备/会话列表永远显示占位，无法查看或移除

- **位置**：`app.js:13132-13158`（报告原引 13079；git diff 确认 session 相关代码原文未变，仅因上方新增功能整体下移）
- **问题**：服务端返回 `{sessions:[{deviceInfo,ipAddress,createdAt,lastActive,isCurrent,…}]}`（worker sessions.js:45，旧栈同形），前端 `getSessions().then(sessions => { if (sessions && sessions.length>0) … })` 中 sessions 是对象无 length → 分支永不进入，UI 恒为占位行「当前设备 - 浏览器」；即使进入，读 `sess.device/browser/ip/current` 与服务端 `deviceInfo/ipAddress/isCurrent` 全不匹配；「移除」按钮与 deleteSession 永不渲染，单会话吊销（安全相关）功能死。
- **证据**：api.js:199-201 裸 GET，`request()` 直接 `return res.json()`（grep `data.sessions|.sessions` 于 api.js/app.js 零命中，无解包层）；node -e 对真实响应验证 `sessions.length: undefined`、四个内层键逐一 undefined（仅 id/lastActive 撞对）；唯一消费点 app.js:10502 loadSessions()，无 mock 兜底、无测试覆盖。缓解：「退出其他设备」按钮（DELETE /api/sessions，app.js:13160-13178）仍可用，故非 P0。
- **建议修法**：消费 `data.sessions` 数组并映射 `deviceInfo→设备名 / ipAddress→ip / isCurrent→current`。
- **复核状态**：✅ **verified**

### P1-9 排行榜 `data.ranks` 键名断裂：登录用户永远看到 mock 假榜单

- **位置**：`app.js:12714`（报告原引 12662）
- **问题**：服务端返回 `{type, leaders, myRank, isAnonymous}`（leaderboard.service.js:133-149，两栈同形），前端 `renderLeaderboardList(data.ranks || data || [])` 传入整个响应对象 → `ranks.length` 为 undefined 守卫穿透 → `ranks.forEach` 抛 TypeError → 被 `.catch` 静默吞掉 → `renderLeaderboardMock()` 渲染 Alice/Bob/Carol 等假用户假 XP。服务器真实榜单对登录用户 100% 不可见且被捏造假数据主动替代。
- **证据**：node -e 复现完整链：`data.ranks=undefined` → 传参===响应对象 → 守卫穿透 → `TypeError: ranks.forEach is not a function` → `.catch reached → renderLeaderboardMock()`（硬编码 Alice 2850XP/Bob 2620/…）；打开排行榜页必触发（navigateTo `page-leaderboard` 钩子，index.html:1323 存在容器）。复核补充强化 fix：即使改读 `data.leaders`，renderLeaderboardList 读 `user.xp/user.level/user.streak` 而服务端项是 `totalXP` 且无 level/streak——会把每行渲染成「0 XP | 连续 0 天」，字段映射必须一并改。
- **建议修法**：app.js 改读 `data.leaders` 并按 rank/totalXP 等实际键渲染；去掉静默 mock 兜底或明确标注「示例数据」。
- **复核状态**：✅ **verified**

### P1-10 好友关注/取关按钮用 username 调数值 ID 接口：请求必失败但 toast 谎报"已关注"

- **位置**：`app.js:12851`（`data-user-id`）、12855-12867（click/吞错/toast；报告原引 12820/12827-12832，行号漂移）
- **问题**：social.js followers/following/search 三处映射键均为 `userId`、无 `id` 键；`data-user-id="'+(user.id || user.username)+'"` 落到 username → `followUser('Alice')` → `parseId=0` → follow 返回 400「不能关注自己」/ unfollow 404「未关注该用户」；而 `.catch(function(){})` 静默吞错后无条件 `showToast('已关注')` 并翻转按钮——DOM 状态与数据库永久分叉，刷新即回退。列表内 xp/level 键缺失恒显「0 XP | Lv.1」。
- **证据**：node -e 实跑：`parseId('Alice')=0`、`parseId('Bob_99')=0`；`user.id||user.username` 对 `{userId:42,username:'Alice'}` 输出 `"Alice"`；D1 shim（config/database.js:46-51）DELETE 返回 affectedRows 形态使 404 分支按原样生效；旧栈同为 userId 映射——两后端均复现。边界补充：数字开头用户名（如 '123alice'）`parseId=123` 会命中**错误的目标 ID**，症状更糟。
- **建议修法**：app.js 改读 `user.userId`；follow/unfollow 失败时提示错误而非假成功。
- **复核状态**：✅ **verified**

### P1-11 学习计划创建载荷与服务器契约不符：登录用户必 400，UI 假装成功且不持久化

- **位置**：`app.js:12627`（自定义表单）/`12674`（模板）（报告原引 12576/12622）
- **问题**：前端发送 `{name, target, days, type}`；worker `plans.js:28-38` 只读 `planType/targetMetric/targetValue/startDate/endDate`（type/target/days 从不被读取）→ 首查即 400「请选择计划类型」；`.catch` 静默走 `showActivePlan(name,target,days,null)` 展示"激活计划"界面（含硬编码 25% 进度环），用户以为创建成功；数据未入库，刷新后 `getPlans` 读 `plans.active`——服务器实际返回 `{plans:[]}` 无 active 键，激活计划永不恢复。
- **证据**：node -e 逐行复刻 plans.js:27-38 校验跑前端两种真实载荷，均输出 `[400,"请选择计划类型"]`；全仓 grep 确认 js/、app.js、index.html 无任何地方发送 planType；showActivePlan 硬编码 `stroke-dashoffset="245"` 与字面量 '25%'；`git log -S 'plans.active'` 追溯至初始基线 3594bce；旧栈同契约——自基线起长期存在。
- **建议修法**：前端补齐 `planType/targetMetric/targetValue/startDate/endDate`（由 days/target 推导）；`getPlans` 改消费 plans 数组筛 `status='active'`。
- **复核状态**：✅ **verified**

### P1-12 设置页改密只改 localStorage：服务器改密接口成死代码，提示"密码修改成功"但服务器密码不变

- **位置**：`api.js:97-105`（封装 POST /api/auth/change-password）；`app.js:10625` 调 `authModule.changePassword`（app.js:5979-5999，纯 localStorage 实现）
- **问题**：grep 全 app.js 对 `apiAdapter.changePassword` 的调用数为 0；服务器账号用户在设置页改密：本地无同名用户 → 「用户不存在」；有 → 只改本地副本并 toast「密码修改成功」——跨设备/清存储后服务器旧密码依然有效，凭据状态不一致。若用户因疑似泄露而改密，该影响超出功能损坏范畴。
- **证据**：apiAdapter.changePassword 封装存在且服务端完整实现（worker auth.js:143-181，含校验旧密码、更新 hash、撤销其他 session、logOperation；server/routes/auth.js:157 同）；grep 该方法全前端零调用；js/services/auth-service.js:580 另有 changePassword 但该文件零引用为死文件，不构成旁路；服务器登录路径只 setCurrentUser 不写本地用户表（app.js:10544-10546），故纯服务器用户必落「用户不存在」分支。node -e 模拟：场景 A 纯服务器用户 → `{ok:false,msg:'用户不存在'}`（HTTP 请求数 0）；场景 B 本地曾同名注册 → `{ok:true,msg:'密码修改成功'}` 仅本地哈希被改。
- **建议修法**：登录态下改密改走 `apiAdapter.changePassword`，成功后再同步本地；未登录本地模式保留原逻辑。
- **复核状态**：✅ **verified**

### P1-13 `/api/data/migrate` 增量合并不幂等：重复调用撞 UNIQUE 返回 500，成绩整批翻倍且持久

- **位置**：`worker/src/services/state-writer.js:284-316`（migrateState；守卫见 `routes/data.js:70-73`）
- **问题**：migrateState 对 vocab_stats/grammar_stats/category_stats/test_scores 走裸 INSERT（未传 `{ignore:true}`，:25 verb 退化为 `'INSERT INTO '`）且前置无 DELETE，而三张统计表带 `UNIQUE(user_id,level/topic/category)`（0002_state_tables.sql:71-95）；同函数对 study_days/learned_words/games_played/achievements_unlocked 四表都传了 ignore——统计表漏配。question_records/test_scores 无 UNIQUE 且裸 INSERT，重跑先整批翻倍再炸。路由守卫仅在 `user_profiles.xp>0` 时 409：首次迁移载荷 xp=0 时第二次调用通过守卫 → vocab_stats 撞 UNIQUE → 500。
- **证据**：node 加载真实 migrateState + UNIQUE 强制 mock db 实跑：run1 成功（question_records=2, test_scores=1）→ run2 同载荷抛 `"UNIQUE constraint failed: vocab_stats"`，run2 后 question_records=4——无事务回滚、持久落库（db shim 逐条 execute，中途失败前序写入全保留）；xp>0 载荷中途失败后 profileUpsert 已写 xp>0 → 重试永久 409 卡半迁移态（设置页 resetData 可解但代价是清全部服务端数据、普通用户无从知晓）；客户端 app.js:10658-10676 失败仅 toast 不写标记，重试是预期路径；data-route.test.js:70-104 全为单次调用且 mock 无约束语义，测不出该路径。复核修正一处框架：旧栈同为裸 INSERT 但整体包在 beginTransaction/commit/rollback 内——移植时既保留了裸 INSERT 又丢掉了使其安全的事务；state-writer.js:11-15「无脏状态残留风险」的注释只对全量覆盖成立。
- **建议修法**：migrateState 里三张统计表补 `{ignore:true}` 或 ON CONFLICT DO UPDATE 对齐覆盖语义；question_records/test_scores 按旧栈「最后 2000 条」口径加去重键或清段重插；migrate 全程单 batch。
- **复核状态**：✅ **verified**

---

## P2（22 条）

### P2-1 测评页"按X水平背单词"预设跨会话才生效

- **位置**：`app.js:8875`（写入）、`6507-6531`（消费）、`10445`（init 唯一调用点）
- **问题（原始）**：按钮写入 `leVocabLevelPreset` 后本会话永不生效：预设只在 `vocabModule.init` 消费，而 init 仅在 onAuthSuccess 执行一次，`navigateTo('page-vocabulary')` 不触发任何词汇页初始化；预设残留到下次冷启动才被消费。
- **证据**：复核确认报告对结构事实引用准确（navigateTo 钩子确无 page-vocabulary；init 唯一调用点在 onAuthSuccess 内），但描述的是**修复前版本**：当前 HEAD `app.js:8897-8904` 已在 `setItem` 之后、`navigateTo` 之前直接同步 `vocabModule.currentLevel=bucket` 与 `#vocabLevel` 的 value——即报告 fix 的逐字实现；node -e 模拟当前回调体 + start() 取值逻辑，输出「本会话即时生效」；`git show 3e63008^:app.js` 的 8874-8877 与报告引用逐一吻合，修复三行正是 3e63008 新增。
- **建议修法**：无需再修（HEAD 已修）。残留小瑕疵（至多 P2）：按钮写入的 preset 本会话不被清除，若用户点按钮后又手动改选级别（写 `leVocabLevel`）再刷新，下次 init 优先消费旧 preset 覆盖手动选择一次——可在 init 消费前对比手动值或消费后即清。
- **复核状态**：⚠️ **unconfirmed**（复核未成立：按当前仓库状态该 bug 不存在，已被 3e63008 修复；严重度维持 P2 仅因上述残留优先级小瑕疵）

### P2-2 navigateTo 触发的 render 函数重复 addEventListener：回调内再调 render 的页面监听器指数增长

- **位置**：报告定位 `app.js:12208-12251 / 12555-12601 / 12341-12348 / 12670-12689`；当前 HEAD **残留未修**四处：renderFriends `.friends-tab`（12794-12801，回调内 renderFriends()）、`#friendSearchBtn`（12803-12819）、renderLeaderboard `#anonymousLB` change（12735-12745，位于 _bound 块之外）、renderAdmin `#adminSearchUser` input+debounce（12905-12913）
- **问题（原始）**：renderNotebook/StudyPlan/Dashboard/Leaderboard/Friends/Admin 被 navigateTo 每次调用，内部对静态按钮重复注册，点击回调内部又调 render → 监听器 2^n 指数增长；计划页模板卡最严重：访问 N 次计划页后点一次模板会并发创建 N 个相同学习计划（服务端数据重复）。
- **证据**：机制复核成立：node 按 DOM 派发语义模拟，修复前 tab/filter 模式点击触发 render 次数 `[1,2,4,8,16,32]`、结束后 64 个监听器（与报告证据逐字吻合）。但主缺陷已被 3e63008 的 `_bound` 守卫修复（renderNotebook/Dashboard/StudyPlan/Leaderboard 四处，模拟验证模板卡连点 6 次每次仅 1 次 createPlan、监听器恒为 1），且 2^n 仅属回调内调 render 的 tab/filter 类、模板卡回调链不调 render 是线性 N——报告合并表述略有夸大。残留四处：friends-tab 复现指数增长（`[1,2,4,8,16,32]`、64 监听器，登录态还放大 getFollowing/getFollowers 请求）；friendSearchBtn/anonymousLB/adminSearchUser 线性 N 倍重复请求。动态 innerHTML 重建的按钮（renderFriendsList actionBtn、renderNotebookLocal nb-review/nb-master）无累积；renderProgress 内 0 个 addEventListener。
- **建议修法**：将四处残留一并纳入一次性绑定（`_bound` 守卫或移出 render 到 onAuthSuccess 初始化一次）。
- **复核状态**：✅ **verified**（机制成立、主缺陷已由 HEAD 修复、残留真实存在；原 P1 因"服务端数据重复"已消除下调 P2。未在真实浏览器实测，为纯逻辑模拟）

### P2-3 本地 XP 聚合读取不存在的 `r.xp` 字段（主缺陷已修，残留登录用户 XP 低估）

- **位置**：`app.js:12430-12437`（aggregateLocalDaily，报告原引 12389）+ 12 处 `questionRecords.push` 点（6763/6775/7133/7231/7482/7485/7595/7719/7853/8153/8227/9473）
- **问题（原始）**：`if (r.xp) byDate[date].xp += r.xp` 但前端 12 处 push 均不含 xp 字段 → 本地 XP 趋势图与 weeklyComparison 对游客恒为 0；对登录用户只统计服务端同步回的 grammar/reading 记录、系统性漏计词卡/听力/写作 XP。
- **证据**：node -e 扫描 app.js 全部 push 点：「push sites found: 12, push sites containing xp field: 0」；消费链 renderDashboardLocal→`drawLineChart('xpTrendChart', rows.xp)`、weeklyComparison `sum(cur,'xp')`。当前 HEAD 已改估算分支（`if (r.correct && !r.xp)` 按模块奖励规则估算 + 周报「XP（估）」标注），node 验证同一组 6 条游客记录 xp 0→48——游客恒 0 主症状消除。**残留缺口**：登录流程把服务端 state 整体并入本地（app.js:10544-10554），服务端记录带真实 xp 列（grammar.service.js:263-274 / reading.service.js:197 落库、state.service.js:61-78 下发 `xp: r.xp`），新代码下因守卫无 else 分支贡献 0——模拟 6 条本地 + 2 条服务端（xp=8/21）得 48 而非 77；次要差异：旧代码答错也计 xp（grammar 答错 xp=1），新代码要求 `r.correct`。
- **建议修法**：聚合处补 `else if (r.xp) byDate[date].xp += r.xp` 分支（或等价方案）覆盖登录合并的服务端记录。
- **复核状态**：✅ **verified**（原报告属实非误报；主缺陷已被 3e63008「⑤周报 XP 估算」修复，勿重复修；剩余为窄场景下登录用户 XP 趋势低估，P1→P2）

### P2-4 日界口径分裂：streak/每日目标用 UTC，dashboard 与 worker 用北京日界

- **位置**：`app.js:6115`（recordStudyDay）、`6409`（updateDailyGoal）vs `app.js:12407-12412`（beijingDateOfTs）；`worker/src/utils/sqlite-date.js:24-36`
- **问题**：recordStudyDay/updateDailyGoal 用 `toISOString().split('T')[0]`（UTC）做今日键，而 aggregateLocalDaily/weeklyComparison 及 worker stats 用 UTC+8 北京日界——UTC+8 用户 0-8 点的学习在 streak/每日目标与仪表盘图表、服务端统计间落到不同的"天"。
- **证据**：node 复刻 `Date.parse('2026-11-06T17:30:00Z')`（北京 11-07 01:30）：UTC 键 `2026-11-06`、北京键 `2026-11-07`；07:59 分裂、08:00 起一致。后果逐项确认：① 每日目标本地 08:00 才重置，0-8 点挣的 XP 记昨日目标条而 dashboard 图表与服务端 daily_xp_records 记新北京日；② 客户端 UTC streak（state.streak，首页展示 + 排行榜上报）与服务端成就 streak（achievements.js:213-231 北京键）可分叉——node 验证北京 23:30 与次日 07:00 学习同键、再改日 09:00 学则键断档，客户端 streak 清 1 而服务端口径连续；③ state-writer.js:107-108 把客户端 UTC 键写入 study_days 表，而 stats.js:82「学习天数」按 daily_xp_records（北京键）COUNT——同库两张日期表口径相异。诚实限定：客户端 streak 内部自洽（固定 UTC 习惯不碎）、服务端 stats 管道自身一致，危害全部来自口径分裂；recordStudyDay 有 17 处调用覆盖各练习模块。
- **建议修法**：recordStudyDay/updateDailyGoal 统一改用 `beijingDateOfTs(Date.now())` 作为今日键。
- **复核状态**：✅ **verified**

### P2-5 今日复习徽标与复习池不一致：领域词永远无法进入记忆曲线复习

- **位置**：`app.js:6568-6594`（updateReviewBadge / startReview）、`7133`/`7231`（领域词判题 push；报告原引 7110/7208 偏 ~23 行）
- **问题**：徽标按 `state.questionRecords` 全部含 `r.word` 的记录统计待复习词，startReview 池却只 concat 核心小初高 3 桶（运行时 495 词）——只学领域词的用户徽标显示 N>0、点击却 toast「暂无待复习单词」，这些词永远无法进入间隔复习。错题本复习按钮（12257-12266，领域错词报「错词不在当前词库中」）与 dashboard 复习区（9062-9083）为同一根因的另两个表现面。
- **证据**：node 用 app.js 原文提取的真实 SpacedRepetition 源码 + 运行时词表模拟：领域词-only 用户（昨天 1 对 2 错）→ 徽标 due=2 `[deadline, brainstorm]`，startReview 池命中 0 → 触发误导 toast；全对用户 61 天后同样矛盾。修正报告两处过时量化：领域词现为 **420 词**（227b5ce 新增雅思/托福两域，报告按旧值 300 统计）；重叠非 0——对运行时词表 exact 重叠 **27/420**（negotiate/hypothesis/significant/feasible 等），即 **393/420** 领域词仍永远无法经「今日复习」进入记忆曲线。grep 确认 DOMAIN_VOCAB 唯一消费者是 domainVocabModule.domains()，无任何合并进 vocabularyData 的代码。
- **建议修法**：startReview/updateReviewBadge 候选池并入 DOMAIN_VOCAB（经 bucketOf 映射），或徽标统计与 startReview 用同一池过滤。
- **复核状态**：✅ **verified**（核心矛盾成立，报告量化数据过时已修正）

### P2-6 跟读评分竞态：晚到回调按切换后的词评分 / 越界 TypeError / onend 覆盖复位文案

- **位置**：`app.js:6711-6731`（startShadow onresult / showShadowScore / onend）
- **问题（原始）**：语音识别回调晚于翻卡/切卡时，onresult 按回调时刻的 currentIndex 取词评分，给已切换的词打分；会话已结束时 `this.words[this.currentIndex].word` 对 undefined 取 `.word` 抛 TypeError；onend 无条件恢复按钮文案覆盖 renderCard 复位结果。
- **证据**：复核确认报告对旧代码（HEAD~1 = 44de2c1）描述属实且 node 模拟三场景全复现（末卡后晚到回调抛 `TypeError: Cannot read properties of undefined (reading 'word')`、切卡晚到把 apple 的分按 banana 打、onend 覆盖文案）；但当前 HEAD 已完整修复：6703 越界守卫、6705 词快照闭包、6717-6720 onresult 传快照词、6737-6746 showShadowScore 完全不碰 this.words/currentIndex（TypeError 路径结构性消失）、6656 renderCard 调 abortShadow、6749-6758 中止并复位、6728-6730 onend 加 `!_shadowDone` 守卫——恰为报告建议方案；node 模拟新逻辑三场景全拦截；grep 确认评分路径无残留旧式取词。
- **建议修法**：无需再修（HEAD 已修）。
- **复核状态**：⚠️ **unconfirmed**（复核未成立：报告实为对 44de2c1 的准确描述，3e63008 修复后当前代码中不存在）

### P2-7 三处把记录字段/语音转写未转义拼入 innerHTML（自 XSS 疑似）

- **位置**：`app.js:12283-12287` / `12314-12318`（renderNotebookLocal/Data）、`6737`（showShadowScore 的 ASR 转写 spoken）
- **问题（原始）**：错题本 rec.question/userAnswer/correctAnswer 与语音识别转写 spoken 未转义直接拼 innerHTML；错题本为本人数据（自 XSS）、spoken 来自外部 ASR 服务，常规情况不含标签，故标疑似。
- **证据**：复核确认当前 HEAD 三处均已 `escapeHtml`（renderNotebookLocal 12320-12324、renderNotebookData 12351-12355、showShadowScore 6744）；`git show 3e63008^:app.js` 与报告逐字一致（旧 6737 行连行号都吻合）证明报告针对修复前树；`git log -S "escapeHtml(rec.question"` 唯一命中即 3e63008「⑥错题本三处 innerHTML 转义」，其后 227b5ce 未回退；grep 全仓无同类残留（仅 innerHTML='' 清空与拼数字/内部 section 名）。escapeHtml（app.js:6237-6241，转义 `& < >`）对元素内容上下文足够。附注：12355 `data-id="'+(item.id||'')+'"` 为属性上下文未转义，但 escapeHtml 本不转义引号、item.id 来自服务端记录 ID 而非自由文本，不构成报告所述问题。
- **建议修法**：无需再修（HEAD 已修）。
- **复核状态**：⚠️ **unconfirmed**（复核未成立：当前代码已全部转义）

### P2-8 autocomplete LIKE 模式未转义通配符也无 ESCAPE 子句（审计 🟡-3 成对修复的漏网点）

- **位置**：`worker/src/routes/vocabulary.js:839-843`
- **问题**：`WHERE word LIKE ?` 绑定 `query + '%'`，query 仅 trim + strip 标签、不处理 `%`/`_`/`\`；同文件搜索路径均成对 escapeLike+ESCAPE，唯此端点裸拼——`%`/`_` 可作通配符全表匹配、枚举与全表扫描成本放大（前导 % 使索引失效）。
- **证据**：node:sqlite（node v24.12.0）种入 apple/apply/banana 三词、逐字复刻 :839-843 的 SQL 与绑定实测：`q=%` → 全表三词命中；`q=_` → 三词全中；`q=app%` → 前缀被注入扩展；对照组（escapeLike + `ESCAPE '\'` 修复式）：`q=%` → `[]`（按字面查找）、`q=app` → `[apple, apply]`——修复不破坏前缀搜索语义。基准核实：vocabulary.service.js:48-49/418-421、grammar.js:52-55、social.js:251-257、reading.js:87-95、search.service.js:208-227 全部成对，utils/escape-like.js:20-22 头注明确「两处必须成对出现」约定；旧栈 server/routes/vocabulary.js:569 是同样裸拼的源头。复核补充**同根因漏网**：`admin.js:41-42`（username/email LIKE 用 `'%' + search + '%'`）与 `:251-252`（action LIKE）同样未成对——🟡-3 漏网实际不止此一处。维持 P2 依据：端点在 authenticateToken 之后非匿名可打，vocabulary 为全局共享词表无跨用户泄露，上限 LIMIT 10。
- **建议修法**：绑定参数改 `escapeLike(query)+'%'` 并在 SQL 两处 LIKE 加 `ESCAPE '\'`；admin.js 两处一并修。
- **复核状态**：✅ **verified**

### P2-9 state-writer 写入非原子：逐条 db.execute 与头注释"每批 = 一次 batch，原子"不符

- **位置**：`worker/src/services/state-writer.js:40-44`（对照头注释 :11-15 与 :105-129 的 DELETE-then-INSERT）
- **问题**：runAll 为 `for(...) await db.execute(stmts[i][0], stmts[i][1])`，每条语句独立隐式事务；createDb 未暴露 batch 给 overwriteState/migrateState；DELETE 与后续多批 INSERT 之间任何一步失败即留下半清空状态，自愈仅靠"客户端下次任意活动触发的全量 PUT 携带完整权威状态"（api.js:112-127 失败后无重发队列）。
- **证据**：node 加载真实 state-writer + 按 D1 语义拒绝 object 绑定的 mock db：overwriteState 喂第 7 条 questionRecord.userAnswer 为对象（每 chunk=6 行）时抛 D1_TYPE_ERROR，已提交语句日志 `[profile INSERT(17参) → DELETE learned_words → INSERT(6参) → DELETE question_records → INSERT(90参=6行)]` 后中断——question_records 已清空仅写回 6/13 条，路由无 try/catch（state.js:44）→ onError 500，半清空坐实。复核修正三点：① migrateState 实测全程无 DELETE，"清空后写一半"仅适用 overwriteState（PUT /api/state 经 :219、POST /api/data/import 经 data.js:36）；② chunkedInserts 每 chunk 是**单条多值 INSERT**（4 行 2 列 → 1 条语句），单 chunk 原子性靠单语句语义仍成立，真正缺口是 DELETE→多 chunk 跨语句不原子 + 机制与「每批 = 一次 batch」文面矛盾；③ `git log -S "d1.batch"` 该文件历史为空，是全仓唯一未走 batch 的写路径（data.js:45、grammar.service.js:223/395、listening.service.js:333/380、reading.service.js:237、speaking.service.js:197 均用 db.d1.batch，mock-d1.js:45-50 还专门断言该契约而 state 路由无此断言）；docs/api-reference.md:86 写「无整体事务」与头注释互斥，佐证文档/实现一致性缺陷。
- **建议修法**：runAll 改按批 `db.d1.batch(chunkStmts)`（`[sql, params]` 需映射为 `d1.prepare(sql).bind(...params)`）；若要 DELETE+INSERT 整体原子，需把 DELETE 一并并入同一 batch（报告原 fix 仅使各 chunk 之间原子）。
- **复核状态**：✅ **verified**（含两处对报告范围的修正；维持 P2：用户域内、有界、主路径自愈、需中途出错才触发）

### P2-10 games 提交先写明细后做守卫 UPDATE 且无补偿：并发重复明细 + game_history 失败成绩永久丢失

- **位置**：`worker/src/routes/games.js:244-269`
- **问题**：:245-248 判分循环内逐条 `INSERT INTO game_session_answers`（无状态守卫），:257-263 才做 `UPDATE … WHERE status='in_progress'` 的 affectedRows 检查——顺序与 grammar 路由（:452-459 守卫前置、:494-495 `db.d1.batch` 原子写明细）相反。并发双提交都能通过 :205 的 SELECT 检查并各插一份明细，输者在 :261 才被 409、已插明细不回滚（0013 迁移该表无 UNIQUE 约束，重复行不会被 DB 拒绝）；:266-269 game_history INSERT 失败走 catch 返回 500 时会话已 completed，重试时 :205 SELECT（in_progress）落空 → 404「游戏会话不存在或已结束」，本局成绩与 XP 永久丢失；grammar.js:494-500 失败时调 `_restoreQuizSession` 补偿而 games 无对应物。
- **证据**：node 按 games.js 控制流模拟并发双提交 3 轮均复现：赢家 201、输者 409、`game_session_answers` 留存 6 行（3 题×2 份）；模拟 game_history 失败后重试 → 404 成绩永久丢失。影响面：grep 确认该表在 worker 侧仅有 INSERT 无读取方，重复行主要污染存档/审计数据；game_history 失败需 D1 写失败（偶发）触发。games.js:10-12/203-204 注释自认守卫只保证「XP/成就只发一份」、是行锁缺失后已知降级的残留缺口。
- **建议修法**：守卫 UPDATE 前置到明细写入之前；守卫后失败路径补 `_restoreQuizSession` 式会话状态回退。
- **复核状态**：✅ **verified**

### P2-11 AI 代理对上游非 JSON 响应 json() 抛错未捕获：当日额度 +1 不回退、请求落 500

- **位置**：`worker/src/routes/ai.js:37-39`（forwardToGlm）、`:96-104`（回退块）
- **问题**：forwardToGlm 直接 `return response.json()`，POST /chat 无 try/catch；额度 upsert（:83-91）在转发之前已把当日 used +1；退款逻辑 `if (data.error && usingPlatform)` 只有 json() 成功产出 data 后才可达——网关 502 HTML 等非 JSON 响应使 json() 抛错直接冒泡，回退被跳过，额度占用至当日结束（次日自然清零）且请求落 500。
- **证据**：端到端复现（加载真实 worker/src/app.js + 真实 ai 路由 + JWT 中间件 + 桩 D1 + 桩 fetch 返回 502 HTML）：POST /api/ai/chat → status 500 `{'error':'服务器内部错误'}`、used 计数 0→1、回退 UPDATE 执行次数 0、onError 打印 SyntaxError 栈；对照组（上游返回 JSON 错误体）→ 400 文案正确映射且回退确实执行——证明回退逻辑本身可用，仅 json() 抛错路径被跳过。复核补充：fetch 网络层 reject（ai.js:31 await fetch）同样落在 upsert 之后、回退之前，缺口比「json() 包 catch」更宽。
- **建议修法**：对 upsert 之后的整个转发段（含 forwardToGlm）加 try/catch，失败分支执行额度回退；json() 解析失败归一为错误对象。
- **复核状态**：✅ **verified**（维持 P2：平台免费额度偶发多扣 1 次 + 用户收到 500，触发为上游网关故障类低频场景）

### P2-12 XP 每日防刷封顶缺口：reading 全错也发 15+、vocab mastery / dictation 无上限（审计 🟡-2 剩余缺口）

- **位置**：`worker/src/services/reading.service.js:225-240`；`worker/src/routes/vocabulary.js:531-533`；`worker/src/services/listening.service.js:391`（dictation）
- **问题**：reading 提交无条件 `baseXP=15 + accuracyBonus`（全错 accuracy=0 仍发 15），重复提交明确放行（:218-223 upsert attempt_count+1），路由仅要求 answers 非空、无当日计数/频控；vocab mastery 每次 PUT mastery 立即发 XP（对 5/错 2），:488 读出 `previousState.next_review` 却从不与当前时间比较、:513-529 UPDATE 无到期 guard、无每日封顶；dictation `submitDictation` 无 xpCapped 检查且 0% 准确率保底仍发 2。对照同库 listening（:280-286）/writing（:191-200，注释自标「审计 🟡-2」）/speaking（:156-160）三处均已封顶。
- **证据**：node -e 复算：`all-wrong accuracy=0 → totalXP=15`；`vocab correct=5 / wrong=2`；`dictation accuracy=0 → xpEarned=2`。XpService 本身纯累加无内置封顶（xp.service.js:16-28），daily_xp_earned 全 worker/src 无 cap 消费方；wrangler.toml 无 rate-limiting binding（app.js:57-67 自注 Block 12 TODO）——当前形态重放无速率约束。
- **建议修法**：reading 按当日提交数封顶、mastery 仅在 next_review 到期后首发 XP、dictation 补同款额度——与三处已修先例同构。
- **复核状态**：✅ **verified**（维持 P2：认证用户 XP 自肥致等级/排行榜虚荣数据被刷，与项目内既有 🟡-2 严重度标尺一致）

### P2-13 upload 音频魔数判型可被构造内容绕过

- **位置**：`worker/src/routes/upload.js:66-68`（复核另发现同族弱点：:67 帧同步仅 2 字节、:55-56 JPEG/GIF8）
- **问题**：ID3 三字节前缀即判 audio/mpeg、仅第 4-7 字节为 'ftyp' 即判 audio/m4a（未校验前置 size 与 major brand）——'ID3'+HTML 任意内容可按声明 audio/mpeg 通过 :153 verifyMagicBytes 落入 R2 并公开直出（GET /file 无鉴权），使注释 upload.js:17-18/:50 声称的「伪造扩展名的 HTML/SVG 在此现形」魔数防御名不副实。
- **证据**：node 从 upload.js 源码截取真实 detectAudioMime/verifyMagicBytes（非手抄）实测：`'ID3<html><script>alert(1)</script>' → audio/mpeg`；`\x00×4+'ftyp'+'html<svg onload=...>' → audio/m4a`（size=0 无效、brand='html' 均未检出）；`0xFFFE+junk → audio/mpeg`（:67 帧同步更弱）；sanity：RIFF/WAVE → audio/wav 正常；verifyMagicBytes 三 payload 配声明 audio/mpeg|audio/m4a|audio/mp3 均通过。危害钳制（维持 P2 非 P1 的依据）：app.js:44-51 对 /api/* 全局 nosniff + :164 contentType 只能是 AUDIO_EXT_BY_MIME 白名单值 + grep 确认无其他直出路径——不构成存储型 XSS；实际影响为任一认证用户可将 ≤10MB 任意字节存入 R2 公开托管（内容策略/存储滥用）。
- **建议修法**：m4a 分支补验 size 字段合理性与 major brand（M4A/isom/mp42 等）；ID3 分支校验 v2 header（版本/flags/syncsafe size）；顺带收紧 :67 帧同步分支与 :55-56 图片分支（报告 fix 未覆盖后两处）。
- **复核状态**：✅ **verified**

### P2-14 admin 封禁天数无上限/符号校验：超大 days 500、负数变相解封

- **位置**：`worker/src/routes/admin.js:135`、`:143-146`
- **问题**：`var banDays = parseInt(body.days) || 30;` 仅兜 NaN/0，负数与超大值原样通过：超大 days 使 `msToSqlite(Date.now()+banDays*86400000)` 抛 `RangeError: Invalid time value`（toISOString 对 >8.64e15 抛错）→ ban/unban 无 try/catch → 落 app.onError 500；负数 days 把 locked_until 写成过去时间，配合 auth.js:93-97 判定（`sqliteDateToMs(locked_until) > Date.now()`）即变相解封。
- **证据**：node 加载仓库真实 sqlite-date 模块实测：`99999999999999` 天 → `RangeError: Invalid time value`（抛错阈值 days≥99,979,236）；`-5` 天 → 写入过去日期（2026-11-02）；`parseInt('-5')||30 → -5`、`parseInt(1000000000)||30 → 1000000000`。维持 P2 依据：路由 admin-only（:25 authenticateToken+requireAdmin）；前端 api.js:353-355 `banUser(id)` POST 不带 body（days 恒 undefined→30 天），缺陷仅能由持管理员凭证者直接调 API 触发；负数 days 不超出 admin 本就拥有的 /unban 权限；500 分支在 msToSqlite 抛错处中断、任何写库语句未执行、无脏数据。
- **建议修法**：banDays 钳制到 1..3650 并拒绝负值。
- **复核状态**：✅ **verified**

### P2-15 chunkedInserts 在 cols.length > 90 时 perChunk=0 死循环（共享工具潜伏雷）

- **位置**：`worker/src/services/state-writer.js:26-28`
- **问题**：`var perChunk = Math.floor(MAX_PARAMS / cols.length);` 无下界保护，perChunk=0 且 rows 非空时 `for (var i=0; i<rows.length; i+=perChunk)` 中 i 永不前进、每轮 stmts.push 无界增长——共享工具的潜伏死循环。
- **证据**：`timeout 10 node -e "require('…/state-writer.js').chunkedInserts('t', 95列, [[1]])"` → 被 timeout 杀死 exit=124 无输出（挂死成立）；对照 15 列（当前最大调用点）→ 正常返回 exit=0；边界 cols=90→perChunk=1 安全、cols=91→挂死（报告阈值精确）；插桩复制循环 100001 轮后 i 仍为 0。调用点全量 grep+读码核查：consumer 共两处——state-writer 自身 19 处调用（最大列数 15，question_records L125-127/L267-269）、games.js:134（5 列），且所有调用点均有非空 rows 守卫——挂死需「rows 非空 + 列数>90」两条件，当前均不满足，确为埋雷而非现行故障。
- **建议修法**：perChunk 计算后 <1 时直接 throw（fail-fast），防新增多列调用点时挂死 Worker。
- **复核状态**：✅ **verified**

### P2-16 joinGroup 满员检查与 INSERT 非原子：并发加入可超 max_members

- **位置**：`worker/src/services/social.service.js:440-452`
- **问题**：:440-443 先 COUNT active 成员与 max_members 比较、:449-452 再 INSERT，三步为独立 `await db.execute`、之间无守卫；UNIQUE(group_id,user_id)（0024:138）只能挡同一用户重复加入，挡不住多用户并发抢最后名额。D1 无交互式事务（database.js:20-22 头注释）而 joinGroup 既未用 batch 也未用条件插入/affectedRows 守卫——仓库他处 grammar/reading/listening 均有 batch 原子写范式可循。
- **证据**：node 加载真实 social.service.js + 模拟 D1（每语句一次事件循环让出=网络往返边界，模型依据 database.js:20-22 文档；INSERT 前校验 UNIQUE）：max_members=2 剩 1 名额时用户 201/202 并发 join——两者 COUNT 均读到 1<2、均 INSERT 成功，最终 active 成员 3/2 超员 1 人且双方都收到 success:true；真串行基线第二人正确收到 FULL；用报告建议的条件插入（INSERT..SELECT..WHERE COUNT<max）单语句复跑同样并发，affectedRows=1/0、2/2 正确——修复有效。维持 P2 依据：真实 TOCTOU 正确性缺陷但影响有界（仅成员数按并发数超出上限，无安全/越权影响），触发窗口窄。
- **建议修法**：改为条件插入（INSERT ... SELECT ... WHERE (SELECT COUNT(*) ...)<max）或在 batch 内携带成员数守卫语句后检查 affectedRows。
- **复核状态**：✅ **verified**（复现为模拟 D1 执行模型，未跑真实 D1——只读约束禁止 wrangler；静态证据链独立成立）

### P2-17 listening /submit answers 无上限 + speaking score-word 无长度钳制：O(n·m) 算力放大

- **位置**：`worker/src/routes/listening.js:112-114`；`worker/src/routes/speaking.js:115-126`；`worker/src/utils/pronunciation.js:272-297`
- **问题**：listening /submit 的 answers 数组仅拒空（`!Array.isArray || length===0`）、无长度上限——grammar（:39 QUIZ_MAX_ANSWERS=50）与 games（:190）均有 50 上限而此处缺失，service :299-314 按 answers.length 全量遍历回显同长 results；speaking /score-word 对 expectedWord/spokenWord 仅 trim+非空校验、:124 直通 Pronunciation.scoreWord，非全等即走 (a.length+1)×(b.length+1) 全矩阵 Levenshtein——认证用户可提交超长字符串放大 CPU/内存。全局无缓解：无 body 大小限制、无限流（Block 12 TODO），唯一前置闸门 authenticateToken。
- **证据**：node 加载真实 pronunciation.js 实测：`scoreWord('word','b'.repeat(200000))` 被正常接受返回数值——20 万字符无任何拒绝；耗时 len=500/1000/2000/4000 → 3/16/46/188ms（2000→4000 比值 4.09，平方放大）；单次 4000×4000 矩阵 heap 增量 170.6MB，外推 1 万字符即破 1GB（Workers 128MB isolate 必 OOM）；复刻 listening.service.js:297-316 循环：answers=400000 → 84ms、results.length=400000、回显 JSON 18.7MB。维持 P2 依据：isolate 128MB/CPU 硬顶下影响为单请求失败与 isolate 颠簸而非持久瘫痪；D1 写入只绑标量、XP 有每日上限（listening.service.js:286）无持久放大；但违背库内 50 上限先例、极小请求可触发 OOM，不下调。
- **建议修法**：answers 上限对齐 50；score-word 输入钳制 ≤200 字符。附带观察：answers[i] 为 null 时 service :301 `ans.questionId` 抛 TypeError → 未捕获 500（非本报告范围）。
- **复核状态**：✅ **verified**

### P2-18 Dashboard 服务器统计契约断裂：dailyStats/xpEarned/totalXP 等键全错位，服务器数据被静默丢弃

- **位置**：`app.js:12366` / `12506-12509` / `12395-12398`（报告原引 12329，行号漂移 ~37 行，实质未变）
- **问题**：服务端 /api/stats/daily 返回 `{dailyStats:[{xpEarned,accuracy,…}]}`（stats.js:74）、/summary 返回 `totalXP/totalStudyDays/totalQuestions`（stats.js:123-131；旧栈 server/routes/stats.js 同形）；前端读 `data.daily` → 整个对象传入 → `length` 判空穿透（对象 length=undefined≠0）→ `dailyData.map` 抛 TypeError → `.catch` 回退 `renderDashboardLocal()`；summary 读 `totalXp/studyDays/totalExercises` 全部错位 → 恒走本地 state 兜底。已登录用户的 stats 请求照发、结果整包丢弃，「服务器优先」设计静默失效（本地聚合等价呈现、TypeError 被吞无可见崩溃，故 P2）。
- **证据**：node -e 全链复现：`data.daily=undefined`、传参===服务端响应对象、守卫穿透、`TypeError: passed.map is not a function`、catch 回退；summary 四键逐一验证 totalXp/totalExercises/studyDays 均 undefined（服务器是 totalXP 大写 P/totalQuestions/totalStudyDays），复核修正：`avgAccuracy` 键名恰好匹配非 0 时会被采用——3/4 错位而非报告表述的 4/4；复核补充第二处错位：即使数组正确传入，`d.xp` 应为 `d.xpEarned`（stats.js:56）否则 XP 图全 0，而 `d.accuracy` 恰好匹配。
- **建议修法**：app.js 改读 `data.dailyStats`、`d.xpEarned` 及 summary 的 `totalXP/totalStudyDays/totalQuestions`。
- **复核状态**：✅ **verified**（未起真实服务端验证——只读约束；判定基于两栈源码逐行比对 + node -e 纯逻辑模拟）

### P2-19 SW 静态资产分支每次缓存命中都发起两个重复网络请求、双写缓存

- **位置**：`sw.js:79-98`（关键行 :82）
- **问题**：`var network = fetch(req).then(...cache.put...)` 在 cache.match 结果判定之前无条件启动；命中缓存时（:89-91）又 `event.waitUntil(refreshCache(req, cache))` 发起第二个 fetch 并再次 cache.put——每个 cache-hit 资产 = 2 个网络请求 + 2 次缓存写入，与注释「命中缓存立即返回，同时后台刷新」的单次刷新意图不符。
- **证据**：node -e 仿真（忠实转录 sw.js:47-53/79-98 逻辑 + 插桩 mock）：`CACHE HIT → ["FETCH","FETCH","cache.put","cache.put","returned=CACHED-RESPONSE"]`、`CACHE MISS → ["FETCH","cache.put",…]`——命中=2 请求+2 写、未命中正常；部署产物 worker/dist/sw.js（terser 压缩版亲读全文）语义相同；sw-register.js 每次页面加载注册 handler 在线；带宽量级：`wc -c worker/dist/app.js` = 350,022 字节，每个 /app.js 缓存命中额外多拉 ~342KB，与报告 ~330KB 量级一致。补充：命中分支的 network promise 未注册 waitUntil，SW 理论上可能在其完成前被终止，但 refreshCache 的 fetch 已注册必然执行——任何情况下命中至少存在一次冗余 fetch。维持 P2：纯浪费类，不影响功能正确性（页面仍拿到缓存响应、两次写入数据相同）。
- **建议修法**：把 network 的创建移入未命中分支，命中时仅依赖 refreshCache 做后台刷新（或反之），保证单 fetch。
- **复核状态**：✅ **verified**

### P2-20 api.js 非 JSON 错误响应体时 catch 分支为 no-op，用户看到原始 SyntaxError

- **位置**：`api.js:55-61`（关键行 :57）
- **问题**：res.json() 解析失败的 catch 为 `if (e.message !== '认证已过期') throw e; throw e;`——两个分支完全等价的无操作重抛，本应兜底抛 `Error('服务器错误')`。worker 自身 5xx 均 JSON（app.js:98-105 notFound/onError 均 c.json，wrangler run_worker_first 保证 /api/* 全进 worker），但 CF 边缘错误页/WAF 非 JSON 429/代理 502 HTML 会以 `Unexpected token …` 原文抛到 UI。
- **证据**：node -e 逐字复刻 api.js:44-70 链路打桩：JSON 错误体（500 {error}）→ 友好 `Error: 服务器内部错误`；HTML 错误体（502 '<html>…'）→ `SyntaxError: Unexpected token '<'` 原样穿透内层 catch、外层 catch（消息非 'Failed to fetch' 不改写）到达调用方；纯文本 429 同样抛原始 SyntaxError。用户可见路径真实：api.js:81-95 register/login/changePassword 将 err.message 包成 msg → app.js:10571 showToast；app.js:13092/13170/13237/13284/10246 直接 showToast(err.message)。附带发现：'认证已过期' 实际在 api.js:53 于外层 then 同步抛出、只会被外层 catch 捕获——内层 catch 的条件判断是双重死代码。报告唯一小瑕疵：Workers Rate Limiting binding 本身返回 {success:false} 给 worker 代码、不直接产生非 JSON 客户端响应（非 JSON 429 来自 CF WAF 规则），不影响核心结论。
- **建议修法**：catch 中对解析失败（SyntaxError）改为 `throw new Error('服务器错误 ('+res.status+')')`（res 在闭包作用域内可行）。
- **复核状态**：✅ **verified**（维持 P2：低概率边缘场景，当前栈内确实仅边缘层产生非 JSON 错误体）

### P2-21 exams 数据 4 行 options 缺开括号：3/4 考试数据文件整文件语法损坏（约 130 题不可用）

- **位置**：`data/exams/grammar-exam.js:318`、`:395`；`data/exams/placement-test.js:472`；`data/exams/vocabulary-exam.js:181`
- **问题**：四处 options 行缺开括号 `[`，3/4 个考试数据文件 node --check 全部 SyntaxError（约 130 题不可用）；校验脚本不覆盖该目录。
- **证据**：亲跑 `node --check`：grammar-exam.js / placement-test.js / vocabulary-exam.js 均 exit=1（仅 reading-exam.js exit=0）；node vm 加载三文件同报 LOAD FAIL；grep 扫全量 `options:` 行（排除 `options: [`）确认仓库内仅此 4 行损坏、无遗漏。孤儿文件属实（grammarExam/placementTest/vocabularyExam 变量与 data/exams 路径全仓零外部引用，index.html:1395 唯一 data 脚本为 domain-vocab.js）——但 worker/scripts/build-assets.js:22 的 DIRS 含 `'data'` **已把损坏文件原样发布进 dist**（worker/dist/data/exams/ 副本同样 node --check 失败，非仅未来风险）；server/scripts/validate-content.js:19 仅扫 data/vocabulary，「validate-content 0 error」不含 exams。修正报告一处：grammar-exam.js:395 与 vocabulary-exam.js:181 同时缺闭括号 `]`，共需补 **4 个 [ + 2 个 ]**。
- **建议修法**：四处补上缺失括号；把 data/exams 纳入 validate-content 的逐文件 node --check/vm 解析。
- **复核状态**：✅ **verified**（维持 P2：文件当前未被任何入口加载、无用户可见故障，但 130 题内容不可用、损坏文件已在 dist、校验零覆盖）

### P2-22 词库 321 条同文件精确重复词被 UNIQUE+INSERT OR IGNORE 静默丢弃，跨级别重复低级别先占

- **位置**：`data/vocabulary/*.js`（数据源）+ `worker/scripts/seed-vocabulary.js:40-42,101`（INSERT OR IGNORE + frequency=index 代理）
- **问题**：词库同文件精确重复词被 `uq_vocabulary_word UNIQUE(word)`（0012:40）+ `INSERT OR IGNORE`（seed:40-42）静默丢弃；跨文件重复词按 seed:31-38 的 A1→C2 灌库顺序低级别条目先占，A2 侧被丢——按 level 过滤学习时拿不到（vocabulary.service.js:39/:115 按 level 过滤）。样例 'comprehensive' 在 B2 出现两次、meaning 略异，仅首条入库，第二条的例句/标签信息丢失。validate-content 把重复仅记 warning（:86-88），入库行数与源数据差值无 error 级感知。
- **证据**：node vm 全量扫描（与 seed 同源加载）实测同文件精确重复：beginner-a1 34 / elementary-a2 16 / intermediate-b1 32 / upper-intermediate-b2 169（1178 条中 14.34%）/ advanced-c1 68 / mastery-c2 2，合计 **321 条**，大小写变体 0——与报告逐项一致；node:sqlite 实测 INSERT OR IGNORE 语义：首条 changes=1、同词再插 changes=0 不抛错、跨级别再插（B2 已占、后插 A2）同样 changes=0——静默丢弃坐实；validate-content 实际运行输出「✅ 通过（0 error, 1300 warning）」。复核补充两点：跨文件重复词实测 **957 个**（报告称 30+，仅 A1∩A2 就 226），实际面更大；seed 默认每级 LIMIT 200（:27,165），「差 321」成立于 --all 全量灌库，默认调用下差值更小但同文件重复仍被丢。
- **建议修法**：数据侧去重（同词多义合并进单条目）；validate-content 将重复词升为 error；或 seed 收尾输出被 IGNORE 丢弃的清单供人工复核。
- **复核状态**：✅ **verified**（维持 P2：词本身仍在库、学习功能不受阻断，但 14% 级别的 B2 源条目静默损失 + 跨级别不可见 + 校验零感知）

---

## 未覆盖区域

以下为本次四区域猎扫明确没查/未实测的部分，按区域提炼：

- **全程纪律性限制（四区域共同）**：受只读约束，**未运行 wrangler dev、未运行 jest 全量测试、未实测真实 D1 运行时绑定行为**；所有「运行验证」均为 node -e / node:sqlite / vm 加载真实源码的纯逻辑复现——并发、UNIQUE 约束、事务/回滚场景基于 mock D1 模型（其每语句往返执行语义依据仓库自身 database.js 文档），未跑真实 D1。
- **前端逻辑区域**：未在真实浏览器环境实测 DOM 行为——监听器指数累积、跟读评分竞态等均为等价逻辑模拟验证；`js/modules/games` 等子模块未在本次条目中覆盖。（aiGateCheck 放行矩阵、callGLM 双路径、refreshAiPlatformHint 契约、renderOnboardingBanner、weeklyComparison 上周窗口、beijingDateOfTs 本身、bridge.js 包装时序已逐一看过未发现问题，属"查过无发现"边界声明。）
- **Worker后端区域**：D1 运行时绑定行为未实测；若干**死代码未列入 finding**——grammar.service 的 submitAnswer/startQuiz/submitQuizResults 与 SRSService.submitReview 为零调用死代码（其中已知的缺补偿/除零/SRS NaN 抛 RangeError 仅存在于死路径），search.service._searchWritingTopics 引用不存在列恒空结果为文件头备案的对齐行为；`isWriteSql` 对 CTE（WITH 前缀）语句会判为读，属潜伏边界（当前 src 内无 CTE/RETURNING/PRAGMA 用法，无实际误判）。
- **契约与缓存区域**：games/reading/listening/search/notifications/achievements/messages/groups/speaking/upload 等 apiAdapter 方法的响应键**未逐一与后端比对**（grep 证实 app.js 无对应 apiAdapter.* 调用点，当前无消费风险）；jest 未运行（纪律禁止全量）。已核对无问题项（边界声明）：getApiKeyStatus 新旧形态兼容、429/503 文案经 request→err.error→showToast 链路、CSP script-src 'self' 与 index.html 脚本顺序、manifest 图标存在性、worker/_headers 注释语法、wrangler.toml assets 段三交界。
- **数据与迁移区域**：worker/tests 为**抽读**（mock-d1.js、database.test.js、state-route/data-route/listening/grammar.test.js），其余测试文件未读；mock 无 UNIQUE 约束与原子回滚模拟，ON CONFLICT 冲突目标的正确性靠人工核对 SQL 而非测试保证；已看过但未列为 finding 的备案项——achievements.js:157-180 的 listening_20/writing_5 硬编码 false（当前 seed-games 只灌 4 个成就 code 不可达，且与旧栈逐字同源）、0012 的 user_profiles 段因 0001 先建表而成 no-op（缺 daily_xp_date/updated_at 列，全仓零引用无实际影响）。
