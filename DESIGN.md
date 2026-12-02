---
name: 大学陪伴 University Companion
description: 校规适配的大学事务操作系统——一张办事台账：学校文件进，今日行动出，每个数字都翻得到出处。
colors:
  paper: "#f4f6f1"
  grid: "#e2e7dc"
  card: "#fffefb"
  ink: "#1f3a5f"
  ink-soft: "#46596f"
  ink-faint: "#566779"
  line: "#c8d1c2"
  line-soft: "#dde3d6"
  seal: "#a32e24"
  seal-tint: "#fbeae7"
  ok: "#256b43"
  ok-tint: "#e6f2ea"
  warn: "#8a5c14"
  warn-tint: "#f7eeda"
  national: "#1c4487"
  national-tint: "#e7eef8"
typography:
  headline:
    fontFamily: "SimSun, Songti SC, Noto Serif CJK SC, serif"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0.03em"
  title:
    fontFamily: "SimSun, Songti SC, Noto Serif CJK SC, serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0.02em"
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Microsoft YaHei, PingFang SC, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  control:
    fontFamily: "system-ui, -apple-system, Segoe UI, Microsoft YaHei, PingFang SC, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
    lineHeight: 1.6
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Microsoft YaHei, PingFang SC, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.6
  numeric:
    fontFamily: "Cascadia Mono, Consolas, SF Mono, ui-monospace, monospace"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "tabular-nums"
  result:
    fontFamily: "Cascadia Mono, Consolas, SF Mono, ui-monospace, monospace"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tabular-nums"
  seal:
    fontFamily: "SimSun, Songti SC, Noto Serif CJK SC, serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.12em"
  excerpt:
    fontFamily: "SimSun, Songti SC, Noto Serif CJK SC, serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.9
rounded:
  square: "0px"
  sm: "4px"
  md: "6px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  2xl: "22px"
  3xl: "26px"
components:
  button:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "7px 14px"
  button-hover:
    backgroundColor: "{colors.paper}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "7px 14px"
  button-ink-hover:
    backgroundColor: "#2a4a73"
  button-seal:
    backgroundColor: "{colors.seal}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "7px 14px"
  button-seal-hover:
    backgroundColor: "#9c2c23"
  button-ghost:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "7px 14px"
  button-sm:
    padding: "4px 10px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  chip-demo:
    backgroundColor: "{colors.warn-tint}"
    textColor: "{colors.warn}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  seal-confirmed:
    backgroundColor: "{colors.ok-tint}"
    textColor: "{colors.ok}"
    rounded: "{rounded.sm}"
    padding: "2px 9px"
    typography: "{typography.seal}"
  seal-national:
    backgroundColor: "{colors.national-tint}"
    textColor: "{colors.national}"
    rounded: "{rounded.sm}"
    padding: "2px 9px"
    typography: "{typography.seal}"
  seal-pending:
    backgroundColor: "{colors.warn-tint}"
    textColor: "{colors.warn}"
    rounded: "{rounded.sm}"
    padding: "2px 9px"
    typography: "{typography.seal}"
  seal-conflict:
    backgroundColor: "{colors.seal-tint}"
    textColor: "{colors.seal}"
    rounded: "{rounded.sm}"
    padding: "2px 9px"
    typography: "{typography.seal}"
  panel:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  rule-card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.square}"
    padding: "14px 16px"
  ledger-cell:
    backgroundColor: "{colors.card}"
    padding: "11px 16px"
  task:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.md}"
    padding: "7px 10px"
  field-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 11px"
  rail-item:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "7px 9px"
  rail-item-active:
    backgroundColor: "{colors.national-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "7px 9px"
  banner-info:
    backgroundColor: "{colors.national-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "7px 12px"
  banner-warn:
    backgroundColor: "{colors.warn-tint}"
    textColor: "#6d4c12"
    rounded: "{rounded.md}"
    padding: "7px 12px"
  banner-error:
    backgroundColor: "{colors.seal-tint}"
    textColor: "{colors.seal}"
    rounded: "{rounded.md}"
    padding: "7px 12px"
  banner-ok:
    backgroundColor: "{colors.ok-tint}"
    textColor: "#1d5636"
    rounded: "{rounded.md}"
    padding: "7px 12px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "9px 15px"
---

# Design System: 大学陪伴 University Companion

## Overview

**Creative North Star: "The Affairs Ledger（办事台账）"**

这不是聊天窗，也不是 SaaS 卡片堆。整个控制台是一张摊开在方格作业纸上的办事台账：学校文件进、今日行动出，每个数字都能翻到出处。纸面（paper）带双轴方格底纹（横竖 1px 格线、24px 格距），像教务处的登记簿；墨蓝（ink）是唯一的书写主墨；朱红（seal）是印章的颜色，只在死线、冲突、超载和"盖章级"主操作上出现。状态不靠彩色圆点而靠微旋转的宋体印章呈现——已确认盖绿章、全国通用盖蓝章、待确认盖琥珀章、存在冲突盖朱章。四个状态色都是深化版，印章小字直接压在 tint 印泥底上也能读清。

密度是 Operate 模式的克制密度：15px 正文、13.5px 控件、12.5px 标签，4px 基数的紧凑间距（面板 12px 档、任务 6px 档），1440×900 首屏之内放下档案条、四枚台账数字、今日简报、本周三件事与任务完成率条本体。品牌藏在细节里：宋体只说"公文的话"（标题、印章、原文片段），数字一律等宽表格数字，原文片段带"原文"角标。方向契约的"方格作业纸"已按 24px 双轴格线落地；契约琥珀 #b07d2b 在建成世界深化为 #8a5c14（状态色整体深化以保证 tint 底小字对比）——以建成为准，本文档记录的是已落地的世界。

**Key Characteristics:**
- 方格作业纸底（24px 双轴格线）+ 墨蓝主墨 + 稀缺朱红印章，公文台账气质
- 四色深化印章一一对应规则状态机（已确认/全国通用/待确认/存在冲突），tint 底小字全部 ≥4.5:1
- 宋体 = 公文声音（标题/印章/原文），系统黑体 = 工作正文，等宽 = 一切数字
- 方角规则卡、6px 面板、胶囊标签的三级形状语法；状态一律全边框着色，无顶条/侧条
- 盖章动画一次性播放，状态动作而非循环装饰；状态表达用文字印章，不用 Unicode 图标
- 单断点 900px，桌面台账折叠为移动横滑导航

## Colors

纸墨为底、印章为纲：一个墨蓝主色阶承担全部书写，三个状态色加一枚朱红印章色承担全部判断，每个彩色都配一枚浅 tint 作印章底；状态色一律取深化值，让 12px 印章小字在 tint 底上直接达标。

### Primary
- **教务墨蓝 ink** (#1f3a5f)：主墨。正文、标题、台账数字、主按钮底、顶栏/底栏 2px 压边、模态边框、选中文字底色。
- **软墨 ink-soft** (#46596f)：次级书写。副标题、规则元信息、chip 文字、幽灵按钮文字、表单标签。
- **浅墨 ink-faint** (#566779)：最浅的可用文字色。分组标题、帮助文本、台账 sub 行、热线行、占位符。纸底实测对比 5.34:1，卡底 5.76:1，守住 4.5 下限。

### Secondary
- **印章朱红 seal** (#a32e24)：印章与警报专用（深化朱）。存在冲突印章、超载 alarm-band、死线≤3 天的台账数字、错误 banner/toast、破坏性确认按钮、品牌印章与光标色。朱 tint 底实测 6.06:1，白字实测 7.06:1。
- **朱红印泥 seal-tint** (#fbeae7)：朱章与警报的浅底。

### Tertiary（状态三色，各配印泥底）
- **全国蓝 national** (#1c4487)：全国通用印章、链接色、当前导航项、focus 环、课表课程格、信息 banner。蓝 tint 底实测 8.08:1。
- **确认绿 ok** (#256b43)：已确认印章、充足状态、匹配机会、完成 toast、预算条正常段。绿 tint 底实测 5.59:1。
- **待确认琥珀 warn** (#8a5c14)：待确认印章、接近上限、演示数据 chip、学分缺口数字。琥珀 tint 底实测 5.02:1。
- 对应浅底：**national-tint** (#e7eef8)、**ok-tint** (#e6f2ea)、**warn-tint** (#f7eeda)。tint 只做印章/提示条底，不做正文底。

### Neutral
- **纸面 paper** (#f4f6f1)：全局底色，方格作业纸的纸。
- **方格 grid** (#e2e7dc)：背景双轴格线（横竖各 1px、24px 格距）。
- **卡面 card** (#fffefb)：面板、台账、规则卡、模态、顶栏/底栏的暖白纸面。
- **界线 line** (#c8d1c2)：常规 1px 边框、滚动条拇指、表头压边之外的分隔。
- **软线 line-soft** (#dde3d6)：单元格内分隔、任务卡边框、原文片段边框。

### CSS 变量 ↔ token 对照表

| CSS 变量 | frontmatter key | 用途 |
|---|---|---|
| `--paper` | `colors.paper` | 全局纸底 |
| `--grid` | `colors.grid` | 背景双轴方格 |
| `--card` | `colors.card` | 卡面/栏面 |
| `--ink` | `colors.ink` | 主墨 |
| `--ink-soft` | `colors.ink-soft` | 次级书写 |
| `--ink-faint` | `colors.ink-faint` | 最浅文字 |
| `--line` | `colors.line` | 常规边框 |
| `--line-soft` | `colors.line-soft` | 内分隔 |
| `--seal` / `--seal-tint` | `colors.seal` / `colors.seal-tint` | 朱章与警报 |
| `--ok` / `--ok-tint` | `colors.ok` / `colors.ok-tint` | 已确认 |
| `--warn` / `--warn-tint` | `colors.warn` / `colors.warn-tint` | 待确认 |
| `--national` / `--national-tint` | `colors.national` / `colors.national-tint` | 全国通用/链接/焦点 |
| `--sans` / `--song` / `--mono` | typography 各角色 | 三套字族 |
| `--r` | `rounded.md` | 6px 容器圆角 |
| `--shadow` | sidecar `shadows.paper-lift` | 纸面微浮 |

### Named Rules
**The Four-Stamp Rule（四印分工）.** 绿=已确认、蓝=全国通用、琥珀=待确认、朱=存在冲突，与规则状态机一一对应；印章色、规则卡边框色、提示条色共用这套映射，不互换、不另造第五态。
**The Seal-Red Scarcity Rule（朱红稀缺）.** 朱红只盖在死线、冲突、超载与"盖章级"主操作（载入体验档案、确认破坏性动作）上；链接与常规强调一律全国蓝。朱红的稀缺就是它的分量。
**The Deepened-State Rule（状态色深化）.** 四个状态色取深化值（朱 #a32e24 / 绿 #256b43 / 琥珀 #8a5c14 / 蓝 #1c4487），保证 12px 印章小字在各自 tint 底上 ≥4.5:1；不回退到亮原色。

## Typography

**Display/Title Font:** SimSun（with Songti SC、Noto Serif CJK SC、serif）——公文宋体
**Body Font:** system-ui（with Segoe UI、Microsoft YaHei、PingFang SC）——工作黑体
**Numeric/Mono Font:** Cascadia Mono（with Consolas、SF Mono、ui-monospace）——台账数字

**Character:** 宋体是"文件的声音"，只出现在标题、印章与原文片段；黑体是"办事的声音"，承担一切交互正文；等宽是"算账的声音"，一切数字、公式、成绩单都走 tabular-nums。三种字族各管一摊，不串岗。

### Hierarchy
- **Headline**（宋体 700，23px，字距 0.03em）：视图主标题 `.view-head h1`。
- **Title**（宋体 700，16px，字距 0.02em）：面板标题 `.panel>h2`；品牌名 19px 字距 0.06em、模态标题 18px、超载标题 17px 同族递减。
- **Body**（黑体 400，15px/1.6）：全局正文；视图说明限宽 70ch。
- **Control**（黑体 600，13.5px）：按钮、任务标题、聊天消息、表格正文；提示条正文 13px。
- **Label**（黑体 600，12.5px）：表单标签、台账 lbl、chip；分组标题 11px 字距 0.08em、帮助文本 11.5px 用浅墨。
- **Numeric**（等宽 700，34px/1.1，tabular-nums）：台账数字带 `.ledger .num`，单位 small 14px。
- **Result**（等宽 700，40px/1，tabular-nums）：计算器大结果 `.big-result`；决策分 26px 同族。
- **Seal**（宋体 700，12px，字距 0.12em）：印章文字；大章 20px。
- **Excerpt**（宋体 400，13.5px/1.9）：原文片段，行距放宽到 1.9 模拟公文排印。

### Named Rules
**The Official-Voice Rule（宋体只说公文）.** SimSun 只用于标题、印章、原文片段；工作正文与控件一律系统黑体；一切数字一律等宽 + tabular-nums。
**The No-Guess Rule（缺数不猜）.** 数字缺失显示"—"或"未提供"，日期缺失显示"未提供"；界面不出现补猜的数值占位。

## Layout

应用是一屏台账：`.app` 为 100vh 网格，`grid-template-columns: 208px 1fr`，三行 `auto / minmax(0,1fr) / auto`，区域 `"top top" "rail main" "dock dock"`。顶栏档案条与底栏对话 dock 固定，左侧 rail 导航与主区各自独立滚动（`overflow-y:auto; min-height:0`）。主区内边距 22px 26px 30px，视图内容限宽 1060px 居中。

垂直节奏是压缩后的紧凑刻度：4px 基数，主档 4/6/8/12/16——视图头下距 12px，面板 padding 12px 16px、间距 12px，双栏 `.cols` gap 12px（三栏 `.cols-3` gap 14px），台账格 padding 11px 16px，任务 padding 7px 10px、间距 6px，提示条 padding 7px 12px、下距 9px、正文 13px。台账数字带四格等分（`repeat(4,1fr)`，1.5px 墨蓝外框），课表网格 `52px + repeat(7,1fr)` gap 3px，表单行 `auto-fit minmax(150px,1fr)`。这套密度让 1440×900 首屏完整放下档案条、四枚数字、今日简报、本周三件事与任务完成率条本体。

背景是双轴方格作业纸：横竖两条 `linear-gradient(var(--grid) 1px, transparent 1px)`（竖向 `90deg`），`background-size: 24px 24px`——1px 格线、24px 格距，两轴同源同色。

### Responsive（单断点 900px）
≤900px 时网格折为单列四行 `"top" "rail" "main" "dock"`：rail 变横滑条（分组标题与 P0/P1/P2 徽标隐藏，项不换行），台账四格折成 2×2（第 2 格去右边框、前两格加下边框），双栏/三栏并一栏，主区内边距收为 16px 14px 24px，档案条取消右推，GPA 行收窄列宽。无其他断点。

### Named Rules
**The Grid-Paper Rule（24px 方格）.** 背景是横竖双轴格线（1px/24px），两轴同色同源；组件垂直间距踩 4px 基数，让纸面格距与排版节奏同源。
**The One-Screen Rule（一屏台账）.** 100vh 三区固定、主区独滚；导航与对话入口永远在屏内，1440×900 首屏含完成率条本体，不做整页长滚动。

## Elevation & Depth

纸面微浮：深度只有一档常驻阴影 `--shadow: 0 1px 2px rgba(31,58,95,.08), 0 4px 14px rgba(31,58,95,.07)`——墨蓝染色的低透明双影，让卡面像贴在纸上的单据，用于 panel、ledger、rule-card、case-card、toast。模态是唯一深影层（`0 12px 40px rgba(31,58,95,.3)` + 墨蓝 40% 遮罩）。印章用内描边双环（`inset 0 0 0 1px currentColor`）制造印泥压痕，匹配机会用绿色内环。没有 hover 抬升、没有阴影过渡——状态变化靠颜色与印章，不靠高度。

### Shadow Vocabulary
- **paper-lift**（`0 1px 2px rgba(31,58,95,.08), 0 4px 14px rgba(31,58,95,.07)`）：一切常驻卡面。
- **modal-deep**（`0 12px 40px rgba(31,58,95,.3)`）：仅模态。
- **seal-ring**（`inset 0 0 0 1px currentColor`）：印章双环。
- **match-ring**（`inset 0 0 0 1px var(--ok)`）：机会雷达匹配项。

### Named Rules
**The Paper-Lift Rule（纸面微浮）.** 常驻阴影只有 paper-lift 一档；深影只给模态；hover 不抬升、不加影。

## Shapes

三级形状语法：**方角（0px）= 公文**——规则卡方角全边框按状态着色（整圈 1.5px，无 border-top 强调条）；**小圆角（4px/6px）= 容器**——印章与原文片段 4px，面板/按钮/输入框/提示条/任务卡 6px（`--r`）；**胶囊（999px）= 标签**——chip、tag、证据徽标、空闲块。边框是形状的主角：常规 1px line，强调 1.5px（按钮墨蓝边、台账外框、规则卡状态边、表头压边），庄重 2px（顶栏/底栏墨蓝压边、模态外框、超载带朱红边、印章 currentColor 边）。任务类型（must/suggest/generated）同样用整圈边框色区分，无侧条。虚线只表示"虚位"：空态框、未建档 chip、案例来源分隔。

## Components

### Buttons
- **Shape:** 6px 圆角，1.5px 边框，inline-flex，gap 6px。
- **Default:** 卡面底 + 墨蓝 1.5px 边 + 墨蓝字（13.5px/600），padding 7px 14px；hover 变纸底，transition background/color .15s。
- **Ink（主操作）:** 墨蓝底白字；hover #2a4a73。
- **Seal（盖章级操作）:** 深化朱红底朱红边白字；hover #9c2c23。只用于载入体验档案与破坏性确认。
- **Ghost:** line 边 + 软墨字 + 500 字重，用于"依据文件"等回链辅助。
- **Small:** padding 4px 10px、12.5px。Disabled 一律 opacity .45 + not-allowed。

### Chips（档案条）
- 胶囊形，纸底 + line 边 + 软墨字 12.5px，关键值 `<b>` 墨蓝 600。
- **chip-demo:** 琥珀边 + warn-tint 底 + 深化琥珀字 600，标记演示数据。
- **chip-empty:** 虚线边 + 浅墨字，标记未建档。

### Status Seals（签名组件）
微旋转的宋体印章：`rotate(-3deg)`，2px currentColor 外框 + 1px 内环，4px 圆角，12px/700/字距 0.12em，tint 底 + 深化状态色字（四态实测 5.02–8.08:1）。四态四色（见 Four-Stamp Rule），文字标签即状态名，不用 Unicode 图标。大章 `.seal-big` 20px、`rotate(-6deg)`，配 `.stamp-in` 一次性盖章动画。印章是状态的主载体，规则卡边框色与之同色呼应。

### Rule Cards（签名组件）
方角全边框单据：0 圆角、整圈 1.5px 边框按状态着色（st-confirmed 绿 / st-national 蓝 / st-pending 琥珀 / st-conflict 朱，无顶条/侧条）、卡面底、paper-lift 影、padding 14px 16px。头部标题 + 印章；元信息行软墨；**原文片段 `.excerpt`** 宋体 13.5px/1.9、纸底软线边、左上"原文"角标（10px 黑体小牌），可展开收起；待确认附琥珀底"要问的 3 个问题"块，冲突附朱红底 conflict-note。

### Ledger Strip（签名组件）
台账数字带：四格等分网格，1.5px 墨蓝外框 + 6px 圆角 + paper-lift 影，格 padding 11px 16px、格间 1px 软线。每格 = 等宽 34px 大数字（单位 small 14px）+ 12.5px 标签 + 11.5px 浅墨说明。数字按状态着色：alarm 朱 / warn 琥珀 / good 绿，其余墨蓝。

### Panels / Tables / Empty
- **Panel:** 卡面、1px line 边、6px 圆角、paper-lift 影、padding 12px 16px、下距 12px；宋体 16px 标题可带等宽计数。
- **Table:** 表头 12px 浅墨 600 + 1.5px 墨蓝压边，行 1px 软线分隔，hover 行纸底；数字列等宽右对齐 tabular-nums；红黄绿 10px 圆点灯只作辅助通道。
- **Empty:** 虚线 line 边、纸底、居中浅墨文字。

### Inputs / Fields
纸底 + 1px line 边 + 6px 圆角，padding 8px 11px，继承字体；标签 12.5px/600 软墨，帮助 11.5px 浅墨。textarea 用等宽 13px/1.7（粘贴文件原文）。range 用全国蓝 accent。焦点走全局 focus-visible 环。

### Banners / Toast / Modal
- **Banner:** tint 底 + 同色 1px 边 + 6px 圆角，padding 7px 12px、正文 13px、下距 9px；info 墨蓝字、warn 深化字 #6d4c12、ok 深化字 #1d5636、error 深化朱字——tint 底上的提示条正文用进一步深化的文本色是建成模式。
- **Toast:** 墨蓝底白字（err 朱底 / ok 绿底），右下固定，toastin .25s ease-out 上滑 8px 淡入，3.8s 自毁。
- **Modal:** 卡面 + 2px 墨蓝边 + modal-deep 影，限宽 640px、限高 85vh 内滚；遮罩墨蓝 40%；Esc/点遮罩关闭，打开即聚焦首个控件。

### Navigation（rail）与 Dock
- **Rail:** 208px 卡面左栏，分组标题 11px 浅墨字距 0.08em；项 13.5px 软墨、透明边，hover 纸底 + 软线边；当前项 national-tint 底 + 全国蓝边 + 墨蓝 600（`aria-current="page"`）；右端 P0/P1/P2 徽标等宽 10px 小牌，当前项随蓝。
- **Dock:** 卡面底栏 + 2px 墨蓝压边；聊天记录限高 180px，用户消息 national-tint 底蓝边右对齐、bot 纸底左对齐；输入行 + 墨蓝发送钮；底部一行 11.5px 浅墨热线（12356 全国蓝链接）。

### Tasks（任务卡）
卡面 + 1px 软线边 + 6px 圆角，padding 7px 10px、间距 6px；类型用整圈边框色：kind-must 朱 / kind-suggest 蓝 / kind-generated 绿（无侧条）。标题 14px/600，元信息 12px 浅墨；完成态 opacity .6 + 删除线；完成率条 10px 高、墨蓝填充。

### Alarm Band（签名组件）
超载报警带：seal-tint 底 + 2px 朱红边 + 6px 圆角，padding 16px 20px；左侧朱红大章"超载"（seal-big + stamp-in 一次性盖下），右侧宋体 17px 朱红标题 + 深化朱字 #7c2d24 说明。预算条 14px 高胶囊：正常绿、接近上限琥珀、超载朱红，width .3s 过渡。

### States & Motion（状态与动效语法）
- **状态双通道:** 颜色 + 形状/文字（印章文字、全边框色、banner 文案）同时表达，不单靠色；状态标签是文字，不用 ⚠ 等 Unicode 图标。
- **stamp:** `rotate(-6deg) scale(1.6)/opacity 0 → scale(1)/opacity 1`，.3s `cubic-bezier(.22,1,.36,1)`（ease-out-quint 手感），**iteration 1**——盖章是状态动作，不是循环装饰。
- **toastin:** translateY(8px)/opacity 0 → 0/1，.25s ease-out。
- **微过渡:** 按钮 background/color .15s；预算条 width .3s；主区 scroll-behavior smooth。
- **完成态:** 任务 done opacity .6 + 标题删除线。
- **reduced-motion:** `prefers-reduced-motion:reduce` 时全局 animation/transition 压到 .01ms、滚动改 auto。

### Named Rules
**The One-Stamp Rule（盖章一次）.** stamp 动画只播放一次（iteration 1），触发于状态成立的一刻；任何循环动画都不属于这个世界。
**The Full-Border Rule（全边框状态）.** 状态着色走整圈边框（规则卡、任务卡）与印章，不用 border-top 强调条、不用侧条、不用 Unicode 图标替代文字标签。

## Accessibility

- **焦点:** 全局 `:focus-visible` 全国蓝 2px 实线环、offset 2px、3px 圆角；skip-link 聚焦时左上显现（墨蓝底白字）。
- **语义:** 导航 `aria-current="page"`；chat-log 与 toast-root `aria-live="polite"`；模态 `role="dialog" aria-modal="true"`，Esc 关闭、焦点入场；装饰 SVG `aria-hidden`；表单 sr-only 标签。
- **对比（实测 WCAG）:** 墨蓝/纸 10.55、软墨/纸 6.61、浅墨/纸 5.34、浅墨/卡 5.76、白/墨蓝 11.48、原文字/纸 13.19；深化状态色在各自 tint 底：朱 6.06、绿 5.59、琥珀 5.02、蓝 8.08——四态印章 12px 小字全部 ≥4.5；白/朱 7.06、白/绿 6.44；状态色/纸：朱 6.49、绿 5.91、琥珀 5.33、蓝 8.67；banner 深化字 6.76–7.98。四态印章小字随状态色深化全部达标，无遗留对比缺陷。
- **动效:** reduced-motion 全局降级；盖章/toast 均为一次性短动画，无闪烁。

### Named Rules
**The 4.5 Floor Rule（4.5 下限）.** 正文与小字对比 ≥4.5:1，浅墨是最浅中性文字色；状态色以深化值入 tint 底（实测 5.02–8.08），提示条正文可再深化（#6d4c12 / #1d5636 / #7c2d24），不回退亮原色。

## Do's and Don'ts

### Do:
- **Do** 用四色深化印章 + 同色全边框双通道表达规则状态（绿已确认/蓝全国通用/琥珀待确认/朱冲突）。
- **Do** 让一切数字走等宽 + tabular-nums，台账大数字 34px、计算器结果 40px。
- **Do** 把原文排成宋体 `.excerpt`（13.5px/1.9）并带"原文"角标，结论可回链来源卡。
- **Do** 保持状态色深化值；tint 底提示条正文可用进一步深化字色（#6d4c12 / #1d5636 / #7c2d24）。
- **Do** 让超载盖朱红大章（stamp-in 一次性）并暂停任务生成、给出调整方案。
- **Do** 缺数显示"—/未提供"，保持 4px 基数紧凑间距与 24px 方格节奏。

### Don't:
- **Don't** 给规则卡圆角或加 border-top 强调条/侧条——方角全边框是公文单据的签名。
- **Don't** 把朱红用于链接、常规强调或装饰；链接与焦点一律全国蓝。
- **Don't** 用宋体排工作正文或控件文字；宋体只说公文（标题/印章/原文）。
- **Don't** 引入循环动画、hover 抬升或第二档常驻阴影。
- **Don't** 把状态色回退到亮原色排小字（深化是为 tint 底 ≥4.5 的修复，不是可选项）。
- **Don't** 用 ⚠ 等 Unicode 图标做状态标签；状态用文字印章与文字标签。
- **Don't** 改动 24px 双轴方格底、引入渐变底色或第五种状态色。