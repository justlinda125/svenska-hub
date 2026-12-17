# Min Svenska（基于 Svenska Hub）

个人瑞典语学习平台：在原有 Svenska Hub 学习资源站的基础上，加入个人词库、句子库、文章库、自动复习、每日任务、学习统计和 CSV 数据管理。原有的课程、播客、视频、影视、书籍、音乐、跟读练习、收藏、笔记和备份功能全部保留（侧栏“原版学习资源”）。

不依赖任何云服务器或付费 API，所有数据只保存在你自己的浏览器里。

## 功能一览

| 栏目 | 说明 |
| --- | --- |
| 学习首页 | 今日任务进度、到期复习数、连续学习天数、继续阅读 |
| 个人词库 | 字段：id, swedish, chinese, english, part_of_speech, gender, inflections, example, example_chinese, example_english, level, topic, source, notes, created_at, updated_at。新增/编辑/删除/全字段搜索/排序/按 CEFR、主题、词性、状态筛选/批量操作/瑞典语发音 |
| 句子库 | 字段：id, swedish, chinese, english, grammar, level, topic, source, notes, created_at, updated_at。支持收藏、跟读、听写、中译瑞、瑞译中、间隔重复 |
| 文章库 | 字段：id, title, swedish, chinese, english, level, topic, source_url, notes, created_at, updated_at。多段落、阅读进度、瑞/中/英对照阅读；选中文字即可加入词库或句子库（翻译由你自己填写） |
| 每日任务 | 按本地日期生成：先排到期复习，再排新词、新句子、阅读；完成状态来自真实记录 |
| 自动复习 | SM-2 间隔重复，四档评分（忘记/困难/掌握/简单）；瑞→中、中→瑞、英→瑞、拼写、听力辨词、句子听写/翻译/跟读；可按 CEFR、主题、范围筛选 |
| 错题本 | 答错且还没连续答对 2 次的内容，可专项练习或手动标记已掌握 |
| 学习统计 | 词/句/文总数、已掌握、到期、今日与历史学习时间、正确率、连续天数、各主题掌握情况、每周/每月趋势（全部来自真实记录） |
| 数据管理 | CSV 导入/导出、模板下载、完整 JSON 备份与恢复 |
| 系统设置 | 界面语言（中文 / Svenska / English）、CEFR 等级、每日目标、偏好主题、发音检测、存储用量 |

## 打开网站

* **在线**：推送到 GitHub 后访问 GitHub Pages 地址（见下文）。
* **本地（Windows）**：
  1. 最简单：双击 `index.html`，用 Chrome 或 Edge 打开。外部音视频与网站链接需要联网。
  2. 推荐：安装 [Python 3](https://www.python.org/downloads/)，双击 `start-windows.bat`，浏览器会打开 `http://localhost:8765/`。关闭黑色窗口即停止。
  3. **重要**：浏览器按“地址”分开保存数据。`file://…/index.html`、`http://localhost:8765/` 和 GitHub Pages 是三个互不相通的存储。请固定使用一种方式；要换的话，先在“数据管理 → 保存完整备份”，再到新地址恢复。
* 平板和手机浏览器直接打开 GitHub Pages 地址即可；手机和电脑之间**不会自动同步**，用 JSON 备份搬运。

## 瑞典语发音

使用浏览器的 Web Speech API，只使用 `sv-SE`（或其他 `sv-*`）语音；找不到时会明确提示，不会用别的语言的声音乱读。

* Windows：设置 → 时间和语言 → 语音 / 语言和区域 → 添加“瑞典语（瑞典）”并安装语音包，重启浏览器。Edge 通常自带更多语音。
* Android / iOS：在系统语言与语音设置里安装瑞典语语音。
* 在“系统设置”里可以看到是否检测到瑞典语语音，并试听。

## 数据与隐私

* 学习数据保存在浏览器 `localStorage`（Min Svenska 使用 `minsv_*` 开头的键；原版资源使用 `svenska_hub_*` 键），不会上传 GitHub，也不跨设备同步。
* 浏览器容量上限约 5 MB（和原版资源共用）。“系统设置”会显示用量，接近上限时给出提示。清除浏览器站点数据会丢失学习记录，请定期保存备份。
* 数据带版本号（`schema`）。从旧版升级时自动迁移：旧“单词卡”（`svenska_vocab_v1`）里的瑞典语单词会迁入词库并保留复习进度，旧数据本身不会被删除。

### 备份

* **完整 JSON 备份**（“数据管理 → 保存完整备份”，或顶部“数据备份”菜单）：包含原版资源、收藏、笔记、词库、句子库、文章库、复习历史、阅读记录、每日任务和设置。恢复会替换当前全部数据，操作前会提醒先备份。只含原版资源的旧备份文件仍可恢复，且不会清空 Min Svenska 数据。
* **CSV**：只用于学习内容的交换和在 Excel 里编辑，不含复习进度。

## CSV 导入 / 导出

三类文件，表头固定（`id` 可留空，由系统生成）：

```
vocabulary.csv  id,swedish,chinese,english,part_of_speech,gender,inflections,example,example_chinese,example_english,level,topic,source,notes
sentences.csv   id,swedish,chinese,english,grammar,level,topic,source,notes
articles.csv    id,title,swedish,chinese,english,level,topic,source_url,notes
```

* 示例模板在 `templates/` 目录，也可以在应用内“下载 CSV 模板”。文件为 UTF-8 + BOM，Excel 直接打开不乱码；å ä ö、中文、逗号、引号、换行和文章多段落（段落之间空一行，三种语言的段落按顺序一一对应）都已测试。
* Excel 编辑后：另存为“CSV UTF-8（逗号分隔）”，再导入。也支持分号、制表符分隔，以及直接从 Excel 复制单元格粘贴。
* 导入流程：选择文件 → 自动匹配字段名（也可手动映射每一列，没有表头时可取消“第一行是表头”）→ 预览（可导入 / 重复 / 错误）→ 选择重复处理方式 → 导入 → 结果（成功、更新、跳过、失败）和错误行报告（可下载错误行 CSV）→ 可“撤销这次导入”。
* 必填：词库和句子库要有 `swedish`，并且 `chinese` 或 `english` 至少一个；文章要有 `title` 和 `swedish`。`level` 只能是 A1–C2，`gender` 只能是 en / ett。更新已有记录时，不要求重复写释义。
* 重复判断：先按 `id`，否则按“瑞典语（词性任一方为空时视为同一词）/ 规整后的句子 / 标题”。处理方式：**跳过（默认）**、**合并**（只补空字段）、**更新**（用文件里的非空值覆盖）。任何方式都不会重置已有复习进度（复习记录单独保存，按 id 关联）。
* 导出：全部、当前筛选结果、所选记录。
* 安全：导出时以 `= + - @` 开头的单元格会加前缀 `'`，防止 Excel 当公式执行（再次导入时自动还原）；所有文字渲染前都经过转义。

## 复习算法

SM-2（见 `assets/ms-core.js` 的 `msSrsNext`）：忘记 → 当天重来、难度系数 −0.2、记一次遗忘；困难 / 掌握 / 简单 → 首次间隔 1 / 1 / 3 天，第二次 3 / 6 / 8 天，之后按“间隔 × 难度系数”增长（困难按 ×1.2，简单在此基础上再 ×1.3）。每张卡持久化：item_id、item_type、last_review、next_review、review_count、lapse_count、review_history、learning_status 以及 ef / interval / reps。文章有独立的阅读与复读记录。

## 修改与构建

源文件位于 `assets/`。Min Svenska 的代码在：

```
assets/ms-core.js    存储与迁移、CSV 引擎、SM-2、每日任务、统计、发音
assets/ms-i18n.js    中文 / Svenska / English 文案
assets/ms-ui.js      导航、列表页（词库 / 句子库 / 文章库）
assets/ms-review.js  自动复习、错题本
assets/ms-pages.js   首页、每日任务、统计、数据管理、设置、阅读器、路由与备份入口
assets/ms.css        样式
```

```sh
python3 assets/build.py   # 生成 index.html 和 svenska-hub-cream-3d.html
npm install
npm test                  # 原有检查 + CSV / 复习算法 / 界面与持久化 / 三语扫描
```

运行测试需要 Node.js。YouTube 热门视频、播客近期节目和市镇入口是核对时的快照，不保证实时更新。图片与节目内容归各自权利人所有，本仓库未对第三方素材授予再使用许可（仓库本身目前没有 LICENSE 文件）。

## 发布到 GitHub Pages

在仓库 Settings → Pages 中选择 Deploy from a branch，分支选 main，目录选 / (root)，保存。部署完成后访问 https://mantfly.github.io/svenska-hub/ 。

## 文章录音(本地文件)

在文章阅读器里点“选择录音文件”,可绑定本机的 mp3 / m4a / wav / ogg / aac。支持播放/暂停、±5 秒、拖动进度、0.5–1.5× 调速、整段循环和 A-B 循环。

- 音频不会存进软件,也不进备份。软件只记住文件名和你选的速度;下次打开文章需要重新选择同一个文件。
- 离开文章或取消绑定时播放会停止。
- 已用 Chromium 和一段生成的 wav 验证过播放、调速和 A-B 循环;未在真实手机和 8 Sidor 的真实音频上测试过。

## Min English(英文版)

独立的英语学习站,和 Min Svenska 共用同一套代码,但数据完全分开。

- **打开**:双击 `start-english-windows.bat`,或直接打开 `min-english.html`(约 200 KB,不含瑞典语资源)。
- **功能**:与 Min Svenska 相同(词库、句子库、文章库、SM-2 复习、每日任务、统计、错题本、录音绑定、CSV 导入导出、JSON 备份),共 10 个导航入口,没有"原版学习资源"。
- **数据分开**:浏览器里用 `minen_*` 存储,不会碰 `minsv_*`。两个站的备份文件互不通用,导入对方的备份会被拒绝。
- **字段**:英语是主语言。CSV 表头为 `id,english,chinese,swedish,part_of_speech,inflections,example,example_chinese,example_english,level,topic,source,notes`(没有 gender 列),其中 `swedish` 列是可选的瑞典语对照。模板在 `templates-en/`。
- **朗读**:用系统的英语语音,可在设置里选英式、美式、澳式或爱尔兰口音;选的口音没有时用任意英语语音;一个英语语音都没有时会明确提示,不会用别的语言代替。
- **构建**:`python3 assets/build.py` 同时生成 `index.html`、`svenska-hub-cream-3d.html` 和 `min-english.html`;`npm test` 包含英文版的测试。
- **未测试**:真实手机、真实 Excel、真实英语语音、Windows 的 `.bat`。

## 自动保存到文件(防止数据丢失)

数据默认存在浏览器里,关闭浏览器时清理站点数据、换了文件位置或用无痕窗口都会丢失。在“数据管理”页点“选择保存文件”(需要电脑上的 Chrome 或 Edge),之后每次修改会自动写入你选的 JSON 文件,建议放在 OneDrive / 网盘文件夹里。

- 浏览器重启后会提示“继续自动保存”,点一次即可(浏览器的安全要求)。
- 如果发现文件里的数据比当前多(例如浏览器数据被清了),不会覆盖文件,而是让你选择“从文件恢复”或“覆盖文件”。
- 自动保存文件包含词库、句子库、文章库、复习记录和设置,不包含音频,也不含 Svenska Hub 的原版资源和笔记。
- Safari、Firefox 和手机浏览器不支持;请定期手动“保存备份文件”。

## 词典式详解(Min English)

英文词条除了释义,还有四个字段,方便把词典、AI 讲解的整段内容直接存进来:

- **音标**:例如 `/kənˈtɪndʒənsi/`。留空时,会从“详解”或“词源”里自动提取 `/…/` 形式的音标。
- **词源与词根**:拆词根词缀,帮助理解和记忆。
- **详解**:义项、搭配、例句、专业用法。支持 `**加粗**`、`- 列表`、`1. 编号`,缩进表示子项。内容先转义再排版,不会执行 HTML。
- **关联词**:派生词、同源词、近反义词。

列表里每个词有可展开的“词源与详解”,复习翻到答案面时默认展开。CSV 在原有列后追加 `phonetic,etymology,detail,related` 四列,旧 CSV 不受影响;搜索会覆盖这些字段。示例见 `templates-en/` 和 `examples/contingency.csv`。


**瑞典语版同样支持词典式内容(v5)**:词汇 CSV 现在是 18 列(多了 `phonetic,etymology,detail,related`)。“详解”支持表格、`#` 标题、`**粗体**`、`*斜体*`、`~~删除线~~`、`---`、`>` 引用和列表,适合放“也 / 甚至”这类辨析。旧的 14 列 CSV 仍可导入。


**云同步(v6,GitHub 私有 Gist)**:在“数据”页的“云同步”面板里,按提示生成一个只有 gist 权限的令牌并粘贴,手机和电脑连同一个账号后会自动合并同步(两边的词都保留,同一个词以最后修改的为准,复习进度也合并)。令牌只存在当前浏览器,不进入备份和云端文件。注意:删除不会同步,在一台设备删掉的词,会从另一台设备再同步回来。


**逐个细看(v7)**:词库和句子库页顶部有“📖 逐个细看”,每一行也有一个 📖。它按当前的搜索和筛选结果,一次显示一个词或句子,所有内容完整展开(音标、变形、例句、备注、词源、详解、关联词)。电脑用 ← → 切换、Esc 返回,手机左右滑动。词库页的“展开全部详解”会把列表里每个词的详解都展开。


## v8 学习包(瑞典语版)

词库页的 **📚 学习包** 按钮:把要背的单词交给 Claude,得到「词义解析」和两篇短文(中瑞混杂、全瑞典语),再贴回 App 保存。

- 选词:有勾选就用勾选的词,否则用当前筛选/排序后的列表,一次最多 30 个(新加的词排在前面)。词条可以单个移除。
- 水平:默认取设置里的水平(A1),在学习包页可改,单独保存为 `lessonLevel`,不影响每日计划的水平。
- ① 复制提示词:内含「瑞典语老师」角色设定、词表、水平和固定的输出格式。粘贴到任意 Claude 对话即可。
- ② 把回复整段贴回:按 `===文档1:词义解析===`、`===文档2:中瑞混杂===`、`===文档3:全瑞典语===` 拆成三篇,存到文章库。全瑞典语一篇里 `---中文翻译---` 之后的部分存为中文对照。
- 词义解析一篇(主题 `学习包·解析`)在阅读器里按 Markdown 渲染(表格、标题、粗体);两篇短文用普通阅读器,可以点词加进词库。
- App 自己不调用 AI,写文章的是 Claude。英文版不显示这个按钮。
- 测试:`node assets/check-ms-lesson.cjs index.html`。
