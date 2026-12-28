# 给接手这个项目的 AI 和人

纯静态网页，原生 ES modules，没有构建、没有依赖。界面和注释都用中文。

## 文件

| 文件 | 管什么 |
|---|---|
| `js/data.js` | 内容表：元素 `SYMBOLS`、技法 `ITEMS`、合成 `FUSE`、镜头 `LENSES`、十二站 `STOPS`、难度、每日条件 `TWISTS`。加内容基本只改这里 |
| `js/engine.js` | 规则：开局、落子、结算、选元素、付车票。不碰界面，node 里也能跑 |
| `js/seasons.js` | 赛季日期、赛季玩法、奖励、胶片和铅笔颜色 |
| `js/ui.js` | 全部界面、动画、声音、本机存档 |
| `js/cloud.js` | 账号存档和两份存档合并，只在 Claude 里生效 |
| `js/photos.js` | 照片的作品名和日期 |
| `sprites/<元素id>.webp` | 208×208 透明贴纸，带白边 |
| `photos/<编号>.jpg` | 原照片，长边 800 |

## 改完要跑

```sh
npm run check                      # 素材和内容表对得上
node tools/sim.js good 60          # 会算平均值的电脑玩 60 局十二站
node tools/sim.js rand 200         # 乱选
node tools/sim.js good 60 road 5   # 最高难度 ISO 3200
node tools/sim.js good 60 s1       # 赛季玩法
```

v0.2 的基准通关率：十二站 good 85%、rand 8%；ISO 3200 good 67%；S1 good 92%、rand 28%。都是电脑模拟，会有几个百分点的波动，没有真人数据。

模拟不会打开页面，改了界面要在浏览器里看，手机宽度 360 和电脑宽度都看一眼。网址加 `?t=1` 会露出 `window.__g`，可以直接改局面来调试。

## 不能破坏的规则

- **防爆表**：单格倍率封顶 ×99，再触发每格最多 2 次、全场最多 60 次。去掉之后一张照片会爆到上亿。
- **每日一卷要公平**：每一步的随机种子由日期决定，不带赛季元素和福利。改内容表会改变当天的卷，尽量攒到一起改。
- **存档**：本机 key 是 `yjhy.meta` 和 `yjhy.runs`。元素、技法的 `id` 写在存档里，不要改名或删除。改存档结构时要升 `S.v`，并在 `engine.js` 的 `upgrade` 里写换算。
- **账号存档**：`cloud.js` 必须先读到账号里的存档才允许写，否则会用空档盖掉别的设备。

## 加一个元素

1. 贴纸放 `sprites/<id>.webp`，原照片放 `photos/<编号>.jpg`。仓库是公开的，照片里看得清的路人脸先裁掉或模糊。
2. `js/photos.js` 加标题和日期。
3. `js/data.js` 的 `SYMBOLS` 加一行。
4. 跑 `npm run check` 和模拟。

## 加一个赛季

1. `js/seasons.js` 的 `SEASONS` 加一条。
2. `js/data.js` 加带 `s: 's2'` 的元素，再加贴纸和照片。

S1 在 2027-01-07 结束。S2 没做好之前，首页会显示休季。

## 已知没验证的

- 真实账号上的跨设备同步，只用模拟的账号库测过。
- 真人玩的难度和节奏。

## 两个版本

推送到 `main` 后，网址 https://hszzha96-prog.github.io/lucky-roll/ 会自动更新。

Claude 里还有一份同样的代码，不会自动同步。在这里改完，要另外更新那一份。
