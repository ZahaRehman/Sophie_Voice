# Olivia Demo 脚本（User Journey）

目标：从 Olivia 后台发起一条演示流程，切换至客户视角完成资料采集，并回到后台查看实时进展与数据。

---

## 场景设定
- 客户：Margaret Johnson（珠宝损坏报案）
- 保险公司：Suncorp
- Demo 入口：Olivia → Inbox（或右上角 Start Demo / Start Flow）

---

## 步骤一：从 Olivia 发起
1. 打开 Olivia 页面（/olivia）。
2. 右上角点击「Start Demo」或在 Inbox 顶部点击「Start Flow」。
3. 系统会自动在 Supabase 中创建：claim、demo_link、conversation、messages、evidence 等基础数据，并生成一个客户对话链接。
4. Inbox 的 Recent Intake 列表会出现最新的 Intake 记录，可「Open Customer View」打开客户视角。

讲解要点：
- 这是从后台一键生成真实数据的演示，用于展示端到端流程。
- Olivia Sidebar 左下角提供「Logout」，右上角提供「Exit」返回首页。

---

## 步骤二：客户视角（Customer View）
1. 打开「Open Customer View」链接（会在新标签页打开）。
2. 客户在聊天界面完成信息采集：
   - 确认保单信息与基本情况。
   - 上传照片/视频等佐证材料（Evidence）。
   - 跟随引导完成描述与问题回答。

讲解要点：
- 每条消息、上传的证据都会实时写入数据库。
- 系统根据问答推进阶段，便于后续估值与处理。

---

## 步骤三：返回 Olivia 监控进展
1. 回到 Olivia → Inbox：
   - 统计卡片会更新（Active Conversations、Evidence Items、Today New）。
   - Recent Intake 列表展示刚创建的案件条目。
2. 切换到 Claims 可查看案件列表；切到 Live 可针对选中的 Claim 查看进行中的对话与状态。

讲解要点：
- 「Live」用于查看正在进行的会话、跟进处理；
- 「Claims」用于案件一览与跳转；
- 「Analytics」可查看整体统计（Demo 版）。

---

## 步骤四：推进与说明（讲解词）
- 当客户补充完关键信息与证据后，理赔可进入评估与处理阶段。
- Demo 中可以口头说明：此处可对接估值引擎或人工复核（数据库已有 valuations 表；UI 可按需扩展）。
- 后续可发起预约（appointments 表已准备；UI 可按需扩展）或直接给出处理结果。

---

## 步骤五：结束与回访
- 在 Demo 中，讲解方可说明：当处理完成后，案件状态将更新并在 Analytics 汇总统计中体现。
- 点击 Olivia 右上角「Exit」回到首页，或左下角「Logout」退出账号。

---

## 话术（精简版）
1. 现在我在 Olivia 后台，一键点击 Start Demo 生成一个新案件和客户会话链接。
2. 我打开客户视角链接，按引导上传受损物品的照片并回答几个关键问题。
3. 回到 Olivia，Inbox 的统计和 Recent Intake 立刻更新；我可以进入 Live 查看对话细节。
4. 下一步可以进入估值与处理（可接第三方或内置算法），必要时发起预约。
5. 最终完成后数据进入 Analytics 用于复盘与报告。这就是从后台发起到客户完成、再回后台跟进的完整闭环。
