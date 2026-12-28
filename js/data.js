// 一卷好运 · 内容表。加元素、改数值、改文案基本只动这个文件。
// 每个元素都是从作者自己的照片里抠出来的；ph 是原照片（photos/<ph>.jpg），图在 sprites/<id>.webp。

// 光线：按这个顺序轮换，一张照片走一格。元素在自己「拿手」的光线里翻倍。
export const LIGHTS = [
  { k: 'dawn', name: '晨', full: '清晨', c: '#a9cfe0' },
  { k: 'noon', name: '午', full: '正午', c: '#f4ecd2' },
  { k: 'gold', name: '金', full: '金色时刻', c: '#f2a83c' },
  { k: 'blue', name: '蓝', full: '蓝调时刻', c: '#4d74c4' },
  { k: 'night', name: '夜', full: '夜晚', c: '#23284f' },
];
const [DAWN, NOON, GOLD, BLUE, NIGHT] = [0, 1, 2, 3, 4];

export const RARITY = [
  { name: '普通', c: '#8d949b' }, { name: '少见', c: '#2f8f86' }, { name: '稀有', c: '#d0672b' }, { name: '绝景', c: '#b3245a' },
];
export const TAGS = ['水', '船', '码头', '车', '花', '树', '动物', '楼', '灯', '人', '座', '食', '山', '暖'];

// fx(g, i)：g 是这一张照片的结算上下文，i 是自己的格子。见 engine.js 的 Shot。
// g.adj(i,标签…) 相邻八格 · g.row(i,标签…) 同行 · g.all(标签…) 全场 · g.add(格,数,来自) · g.mul(格,倍,来自)
// g.again(格,来自) 让那一格再触发一次 · g.kill(格,来自) 移出胶卷 · g.spawn(元素,来自) 加进胶卷 · g.cash(格,数) 直接得银 · g.grow(格,数) 永久成长
const S = (id, name, r, v, tags, light, ph, desc, fx, more) => ({ id, name, r, v, tags, light, ph, desc, fx, ...more });
const every = (n, f) => (g, i) => { const s = g.at(i); s.n = (s.n || 0) + 1; if (s.n >= n) { s.n = 0; f(g, i); } };

export const SYMBOLS = [
  // —— 普通 ——
  S('water', '湖光', 0, 1, ['水'], NOON, 'water', '旁边每格水 +1。', (g, i) => g.adj(i, '水').forEach((j) => g.add(i, 1, j))),
  S('primrose', '小黄花', 0, 1, ['花'], DAWN, 'primrose', '旁边每朵花 +1。', (g, i) => g.adj(i, '花').forEach((j) => g.add(i, 1, j))),
  S('sunflower', '向日葵', 0, 1, ['花'], NOON, 'pavilion', '只认正午的太阳：正午是 ×4。', null, { lm: 4 }),
  S('pot', '花盆', 0, 1, ['花'], null, 'pot', '每出现 5 次，永久 +1。', every(5, (g, i) => g.grow(i, 1))),
  S('pigeon', '鸽子', 0, 1, ['动物'], DAWN, 'pigeon', '旁边每个座位 +2。', (g, i) => g.adj(i, '座').forEach((j) => g.add(i, 2, j))),
  S('crow', '乌鸦', 0, 0, ['动物'], BLUE, 'crow', '叼走旁边一个「普通」元素，它不再出现，得 5 银。', (g, i) => { const j = g.adj(i).find((k) => g.def(k).r === 0 && g.id(k) !== 'crow' && !g.dead.has(k) && !g.safe(k)); if (j != null) { g.kill(j, i); g.add(i, 5, j); } }),
  S('sheep', '绵羊', 0, 1, ['动物'], GOLD, 'sheep', '每出现 7 次，多出一只绵羊。', every(7, (g, i) => g.spawn('sheep', i))),
  S('gull', '海鸥', 0, 1, ['动物'], NOON, 'gull', '旁边每格水 +1。', (g, i) => g.adj(i, '水').forEach((j) => g.add(i, 1, j))),
  S('bench', '长椅', 0, 1, ['座'], GOLD, 'bench', '旁边每个人 +1，长椅也 +1。', (g, i) => g.adj(i, '人').forEach((j) => { g.add(j, 1, i); g.add(i, 1, j); })),
  S('umbrella', '撑伞的人', 0, 1, ['人'], BLUE, 'umbrella', '一个人走。旁边每有一盏灯或一个座位 +1。', (g, i) => g.adj(i, '灯', '座').forEach((j) => g.add(i, 1, j))),
  S('lamp', '煤气灯', 0, 1, ['灯'], NIGHT, 'lamp', '照亮旁边的人和楼，各 +1。', (g, i) => g.adj(i, '人', '楼').forEach((j) => g.add(j, 1, i))),
  S('lantern', '红灯笼', 0, 1, ['灯'], NIGHT, 'lantern', '旁边每盏灯 +1。', (g, i) => g.adj(i, '灯').forEach((j) => g.add(i, 1, j))),
  S('taxi', '黄出租', 0, 1, ['车'], NOON, 'taxi', '接走旁边一个人，他不再出现，得 9 银。', (g, i) => { const j = g.adj(i, '人').find((k) => !g.dead.has(k) && !g.safe(k) && g.def(k).r < 2); if (j != null) { g.kill(j, i); g.add(i, 9, j); } }),
  S('kayak', '一排皮划艇', 0, 1, ['船'], DAWN, 'kayak', '旁边有水时 +2。', (g, i) => { const a = g.adj(i, '水'); if (a.length) g.add(i, 2, a[0]); }),
  S('buoy', '救生圈', 0, 1, ['码头'], NOON, 'buoy', '旁边的船和水各 +1。', (g, i) => g.adj(i, '船', '水').forEach((j) => g.add(j, 1, i))),
  S('anchor', '铁锚', 0, 1, ['码头'], null, 'anchor', '旁边每条船 +2。', (g, i) => g.adj(i, '船').forEach((j) => g.add(i, 2, j))),
  S('baretree', '枯树', 0, 0, ['树'], GOLD, 'baretree', '等春天。出现 5 次后变成「花树」。', every(5, (g, i) => g.turn(i, 'pinktree'))),
  S('whitehouse', '白屋', 0, 2, ['楼'], NOON, 'whitehouse', '安安静静，每次都给 2 银。', null),
  S('hut', '尖顶小屋', 0, 1, ['楼'], GOLD, 'hut', '旁边每棵树、每朵花 +1。', (g, i) => g.adj(i, '树', '花').forEach((j) => g.add(i, 1, j))),
  S('palm', '棕榈', 0, 1, ['树'], NOON, 'palm', '落在最上面一行时 +4。', (g, i) => { if (g.r(i) === 0) g.add(i, 4, i); }),
  S('phone', '电话亭', 0, 1, ['楼'], GOLD, 'phone', '接通场上每一座另外的电话亭：各 +4。', (g, i) => g.where((k) => k !== i && g.id(k) === 'phone').forEach((j) => g.add(i, 4, j))),
  S('parasol', '草伞和空椅', 0, 1, ['座'], NOON, 'parasol', '旁边有水时 +2。', (g, i) => { const a = g.adj(i, '水'); if (a.length) g.add(i, 2, a[0]); }),
  // —— 少见 ——
  S('collie', '牧羊犬', 1, 2, ['动物'], BLUE, 'collie', '把羊赶拢：场上每只绵羊 +2，每赶一只自己 +1。', (g, i) => g.where((k) => g.id(k) === 'sheep').forEach((j) => { g.add(j, 2, i); g.add(i, 1, j); })),
  S('dog', '挖沙的狗', 1, 2, ['动物'], NOON, 'dog', '有两成机会挖出 14 银。', (g, i) => { if (g.rnd() < 0.2) g.cash(i, 14); }),
  S('sailboat', '帆船', 1, 2, ['船'], NOON, 'sailboat', '旁边每格水 +2。', (g, i) => g.adj(i, '水').forEach((j) => g.add(i, 2, j))),
  S('woodferry', '木渡轮', 1, 3, ['船'], NOON, 'woodferry', '每出现 4 次，渡来一位「撑伞的人」。', every(4, (g, i) => g.spawn('umbrella', i))),
  S('pinktree', '花树', 1, 3, ['树', '花'], DAWN, 'pinktree', '每次有 15% 的机会落下一朵「小黄花」。', (g, i) => { if (g.rnd() < 0.15) g.spawn('primrose', i); }),
  S('planetree', '老梧桐', 1, 2, ['树'], GOLD, 'planetree', '每出现 3 次，永久 +1。', every(3, (g, i) => g.grow(i, 1))),
  S('arch', '石拱门', 1, 2, ['楼'], DAWN, 'arch', '框住左右两格：各 +3。', (g, i) => g.side(i).forEach((j) => g.add(j, 3, i))),
  S('stonebridge', '石桥', 1, 2, ['楼'], NOON, 'stonebridge', '同一行每格水、每条船 +2。', (g, i) => g.row(i, '水', '船').forEach((j) => g.add(i, 2, j))),
  S('tent', '帐篷', 1, 2, ['座'], NIGHT, 'tent', '夜里才热闹：夜晚是 ×4。', null, { lm: 4 }),
  S('barrel', '橡木酒桶', 1, 1, ['食'], BLUE, 'barrel', '每次出现存 3 银。旁边有人就开桶，全部倒出来。', (g, i) => { const s = g.at(i), a = g.adj(i, '人'); s.st = (s.st || 0) + 3; if (a.length) { g.add(i, s.st, a[0]); s.st = 0; } }),
  S('fountain', '老喷泉', 1, 2, ['水'], GOLD, 'fountain', '投币许愿：6% 的机会得 45 银。', (g, i) => { if (g.rnd() < 0.06) g.cash(i, 45); }),
  S('ticket', '售票亭', 1, 2, ['楼'], NOON, 'ticket', '场上每辆车、每条船 +1。旁边的车和船再触发一次。', (g, i) => { g.all('车', '船').forEach((j) => g.add(i, 1, j)); g.adj(i, '车', '船').forEach((j) => g.again(j, i)); }),
  S('carriage', '老马车', 1, 3, ['车'], NOON, 'carriage', '同一行没有别的车时 +3。', (g, i) => { if (!g.row(i, '车').length) g.add(i, 3, i); }),
  S('motorbike', '摩托车', 1, 3, ['车'], GOLD, 'motorbike', '载一个人兜风：旁边每个人 +3。', (g, i) => g.adj(i, '人').forEach((j) => g.add(j, 3, i))),
  S('teatable', '竹椅茶桌', 1, 2, ['座', '食'], GOLD, 'teatable', '旁边每个人 +2，茶桌也 +2。', (g, i) => g.adj(i, '人').forEach((j) => { g.add(j, 2, i); g.add(i, 2, j); })),
  S('castle', '城堡废墟', 1, 2, ['楼'], GOLD, 'castle', '这一局每有一个元素消失，+1（最多 +30）。', (g, i) => { const n = Math.min(30, g.gone()); if (n) g.add(i, n, i); }),
  S('clocktower', '车站钟楼', 1, 3, ['楼'], NOON, 'clocktower', '每一站的最后一张 ×4。', (g, i) => { if (g.last) g.mul(i, 4, i); }),
  S('radiotower', '电波塔', 1, 1, ['楼'], DAWN, 'radiotower', '场上每一种不同的楼 +1。', (g, i) => { const seen = {}; g.all('楼').forEach((j) => { if (j !== i && !seen[g.id(j)]) { seen[g.id(j)] = 1; g.add(i, 1, j); } }); }),
  S('palacelantern', '门里的宫灯', 1, 2, ['灯'], NIGHT, 'palacelantern', '正下方那一格 ×2。', (g, i) => { const j = g.below(i); if (j != null) g.mul(j, 2, i); }),
  S('paifang', '红牌坊', 1, 2, ['楼'], null, 'paifang', '左右两格是同一类时，两格都 ×2。', (g, i) => { const a = g.side(i); if (a.length === 2 && g.def(a[0]).tags.some((t) => g.def(a[1]).tags.includes(t))) a.forEach((j) => g.mul(j, 2, i)); }),
  S('watchtower', '红顶岗亭', 1, 2, ['码头'], NOON, 'watchtower', '看着海滩：旁边每个座位、每个人 +2。', (g, i) => g.adj(i, '座', '人').forEach((j) => g.add(j, 2, i))),
  S('facade', '会眨眼的门面', 1, 0, ['楼'], NOON, 'facade', '每次眨一下眼，给 0 到 9 银。', (g, i) => g.add(i, Math.floor(g.rnd() * 10), i)),
  S('greenlight', '绿白灯塔', 1, 2, ['灯', '码头'], DAWN, 'greenlight', '旁边的船 ×2。', (g, i) => g.adj(i, '船').forEach((j) => g.mul(j, 2, i))),
  S('redbench', '一把红椅子', 1, 2, ['座'], BLUE, 'redbench', '旁边的人 ×2。', (g, i) => g.adj(i, '人').forEach((j) => g.mul(j, 2, i))),
  S('pavilion', '白亭子', 1, 1, ['楼', '座'], NOON, 'pavilion', '旁边每有一种不同的类别 +1。', (g, i) => { const seen = {}; g.adj(i).forEach((j) => g.def(j).tags.forEach((t) => { if (!seen[t]) { seen[t] = 1; g.add(i, 1, j); } })); }),
  // —— 稀有 ——
  S('sportscar', '白色跑车', 2, 4, ['车'], NOON, 'sportscar', '喜欢空旷：旁边每个空格 +2。', (g, i) => { const n = g.empt(i); if (n) g.add(i, n * 2, i); }),
  S('greenhouse', '玻璃温室', 2, 3, ['楼'], DAWN, 'greenhouse', '旁边的花和树 ×2。', (g, i) => g.adj(i, '花', '树').forEach((j) => g.mul(j, 2, i))),
  S('magnolia', '木兰树', 2, 4, ['树', '花'], DAWN, 'magnolia', '场上每朵其他的花 +1。', (g, i) => g.all('花').forEach((j) => { if (j !== i) g.add(i, 1, j); })),
  S('loco', '蒸汽火车头', 2, 4, ['车'], DAWN, 'loco', '拖着整行走：同一行其他元素各 +2，其他车再触发一次。', (g, i) => g.row(i).forEach((j) => { g.add(j, 2, i); if (g.def(j).tags.includes('车')) g.again(j, i); })),
  S('whiteferry', '白客轮', 2, 4, ['船'], GOLD, 'whiteferry', '旁边每个人、每格水 +2。', (g, i) => g.adj(i, '人', '水').forEach((j) => g.add(i, 2, j))),
  S('three', '逆光的三个人', 2, 4, ['人'], GOLD, 'three', '旁边每个座位、每条船 +3。', (g, i) => g.adj(i, '座', '船').forEach((j) => g.add(i, 3, j))),
  S('hotpot', '一锅两色', 2, 4, ['食'], NIGHT, 'hotpot', '旁边每个人 +4，火锅也 +2。', (g, i) => g.adj(i, '人').forEach((j) => { g.add(j, 4, i); g.add(i, 2, j); })),
  S('bus', '双层巴士', 2, 4, ['车'], NOON, 'bus', '场上每个人 +2。', (g, i) => g.all('人').forEach((j) => g.add(j, 2, i))),
  S('catsign', '猫脸招牌', 2, 3, ['楼', '动物'], NOON, 'catsign', '旁边的动物 ×3。', (g, i) => g.adj(i, '动物').forEach((j) => g.mul(j, 3, i))),
  S('pagoda', '屋脊上的塔', 2, 3, ['楼'], DAWN, 'pagoda', '站得越高越值：从下往上四行，×1、×2、×3、×4。', (g, i) => { const m = 4 - g.r(i); if (m > 1) g.mul(i, m, i); }),
  S('cathedral', '石头大教堂', 2, 4, ['楼'], BLUE, 'cathedral', '场上每座其他的楼 +1。', (g, i) => g.all('楼').forEach((j) => { if (j !== i) g.add(i, 1, j); })),
  S('cliff', '白崖', 2, 3, ['山'], NOON, 'cliff', '海水慢慢雕：每出现 2 次，永久 +1。', every(2, (g, i) => g.grow(i, 1))),
  S('lighthouse', '坡顶的灯塔', 2, 4, ['灯', '码头'], BLUE, 'lighthouse', '光扫过去：同一行、同一列的船 ×2，水 +2。', (g, i) => { [...g.row(i, '船'), ...g.col(i, '船')].forEach((j) => g.mul(j, 2, i)); [...g.row(i, '水'), ...g.col(i, '水')].forEach((j) => g.add(j, 2, i)); }),
  S('twintower', '江边双塔', 2, 4, ['楼', '灯'], NIGHT, 'twintower', '入夜亮灯：夜晚是 ×5。', null, { lm: 5 }),
  S('towerbridge', '塔桥', 2, 4, ['楼'], NOON, 'towerbridge', '开桥放行：同一行的车和船 ×2。', (g, i) => g.row(i, '车', '船').forEach((j) => g.mul(j, 2, i))),
  // —— 绝景 ——
  S('carousel', '旋转木马', 3, 6, ['灯'], NIGHT, 'carousel', '转一圈：周围每个元素各 +3，并且再触发一次。', (g, i) => g.adj(i).forEach((j) => { g.add(j, 3, i); g.again(j, i); })),
  S('ferris', '摩天轮', 3, 5, ['灯'], BLUE, 'ferris', '看得最远：再得一份全场最高的那一格。', null, { post: (g, i, T) => { let b = -1; T.forEach((v, k) => { if (k !== i && v > (b < 0 ? 0 : T[b])) b = k; }); if (b >= 0) g.cash(i, T[b], b); } }),
  S('bigben', '大本钟', 3, 6, ['楼'], GOLD, 'bigben', '每一站的最后一张敲钟：全场 ×2。', (g, i) => { if (g.last) g.where(() => true).forEach((j) => g.mul(j, 2, i)); }),
  S('monorail', '列车穿楼', 3, 6, ['车'], NOON, 'monorail', '旁边每座楼 +4，楼也 +2。', (g, i) => g.adj(i, '楼').forEach((j) => { g.add(i, 4, j); g.add(j, 2, i); })),
  S('tulou', '山坳里的圆楼', 3, 8, ['楼'], DAWN, 'tulou', '四面都有邻居时 ×3（周围没有空格就算）。', (g, i) => { if (!g.empt(i)) g.mul(i, 3, i); }),
  S('blossom', '一枝樱花', 3, 11, ['花'], DAWN, 'blossom', '开 7 次就谢。谢的时候，胶卷里每朵花永久 +1。', every(7, (g, i) => { g.kill(i, i); g.deck.forEach((s) => { if (g.D[s.id].tags.includes('花')) s.p = (s.p || 0) + 1; }); })),
  // —— S1 冬夜来信（赛季元素，s 标季号）——
  S('radiator', '白暖气片', 0, 1, ['暖'], BLUE, 'radiator', '暖着旁边：每个元素 +1。', (g, i) => g.adj(i).forEach((j) => g.add(j, 1, i)), { s: 's1' }),
  S('redcar', '小红车', 0, 1, ['车'], GOLD, 'redcar', '旁边有人就捎上：每人让它 +2。', (g, i) => g.adj(i, '人').forEach((j) => g.add(i, 2, j)), { s: 's1' }),
  S('shop', '黄招牌小店', 0, 1, ['楼'], DAWN, 'shop', '旁边每个人 +1，每盏灯 +1。', (g, i) => g.adj(i, '人', '灯').forEach((j) => g.add(i, 1, j)), { s: 's1' }),
  S('rainlamp', '雨夜路灯', 0, 1, ['灯'], NIGHT, 'rainlamp', '照着同一列：每个元素 +1。', (g, i) => g.col(i).forEach((j) => g.add(j, 1, i)), { s: 's1' }),
  S('moor', '荒原石', 1, 2, ['山'], NOON, 'moor', '旁边每只动物 +2。每出现 3 次，永久 +1。', (g, i) => { g.adj(i, '动物').forEach((j) => g.add(j, 2, i)); every(3, (h, k) => h.grow(k, 1))(g, i); }, { s: 's1' }),
  S('stall', '灯串木屋', 1, 2, ['食', '灯'], NIGHT, 'stall', '旁边每个人 +3，木屋也 +1。', (g, i) => g.adj(i, '人').forEach((j) => { g.add(j, 3, i); g.add(i, 1, j); }), { s: 's1' }),
  S('pair', '共伞的两个人', 1, 3, ['人'], NIGHT, 'pair', '旁边每个人、每盏灯 +2。', (g, i) => g.adj(i, '人', '灯').forEach((j) => g.add(i, 2, j)), { s: 's1' }),
  S('timber', '半木老屋', 1, 3, ['楼'], NIGHT, 'timber', '灯亮起来才好看：旁边每盏灯 +3。', (g, i) => g.adj(i, '灯').forEach((j) => g.add(i, 3, j)), { s: 's1' }),
  S('panda', '奖品熊猫', 2, 4, ['动物'], NIGHT, 'panda', '三成机会中奖：旁边所有元素 ×2。', (g, i) => { if (g.rnd() < 0.3) g.adj(i).forEach((j) => g.mul(j, 2, i)); }, { s: 's1' }),
  S('lens', '灯塔透镜', 2, 4, ['灯'], BLUE, 'lens', '把光放大：旁边的灯 ×2，并且再触发一次。', (g, i) => g.adj(i, '灯').forEach((j) => { g.mul(j, 2, i); g.again(j, i); }), { s: 's1' }),
  S('mill', '红砖磨坊', 3, 6, ['楼', '食'], NIGHT, 'mill', '场上每盏灯、每份吃的，让磨坊的倍数 +0.5。', (g, i) => { const a = g.all('灯', '食').filter((j) => j !== i); a.forEach((j) => g.add(i, 0, j)); if (a.length) g.mul(i, 1 + a.length * 0.5, i); }, { s: 's1' }),
  S('nightride', '冬夜木马', 3, 7, ['灯'], NIGHT, 'nightride', '周围每个元素再触发一次；夜晚再多转一圈。', (g, i) => g.adj(i).forEach((j) => { g.again(j, i); if (g.light === 4) g.again(j, i); }), { s: 's1' }),
  // —— 不进奖池 ——
  S('grain', '噪点', -1, -1, [], null, null, 'ISO 调高混进来的。每次扣 1 银，用剪刀剪掉它。', null, { hidden: 1 }),
];
export const SYM = Object.fromEntries(SYMBOLS.map((s) => [s.id, s]));
export const STARTER = ['umbrella', 'bench', 'pigeon', 'water', 'lamp'];

// 技法：名字多半来自作者「照片档案库 / 技法」里的笔记，每条变成一条规则。
// tag:{类别:加值} · again:[类别] 那些元素再触发一次 · board(g) 结算时跑 · 其余是引擎认识的开关
const I = (id, name, r, ph, desc, o) => ({ id, name, r, ph, desc, ...o });
const on = (g) => g.where(() => true);
export const ITEMS = [
  I('zones', '分区曝光', 0, 'lighthouse', '最上面一行各 +2。', { board: (g) => g.where((i) => g.r(i) === 0).forEach((i) => g.add(i, 2)) }),
  I('relation', '画面关系', 0, 'arch', '正中间一列各 +3。', { board: (g) => g.where((i) => i % 5 === 2).forEach((i) => g.add(i, 3)) }),
  I('corners', '广角近拍', 0, 'castle', '四个角各 +5。', { board: (g) => [0, 4, 15, 19].forEach((i) => g.B[i] && g.add(i, 5)) }),
  I('matte', '哑光影调', 0, 'crow', '一张照片不到 20 银时，补到 20 银。', { floor: 20 }),
  I('casual', '随手感', 0, 'pinktree', '不选新元素时，得 10 银，再送一次换一批。', { skip: 10, skipRedo: 1 }),
  I('upsea', '倒置的海', 0, 'water', '水和船各 +2。', { tag: { 水: 2, 船: 2 } }),
  I('glass', '玻璃手写字', 0, 'greenhouse', '马上得到 3 把剪刀、3 次换一批。', { now: { cut: 3, redo: 3 } }),
  I('tripod', '三脚架', 0, 'greenlight', '每一站多两次「等光」。', { wait: 2 }),
  I('raincoat', '备用雨伞', 0, 'parasol', '人各 +2，而且不会被接走。', { tag: { 人: 2 }, safe: '人' }),
  I('matches', '一盒火柴', 0, 'lantern', '灯各 +2。', { tag: { 灯: 2 } }),
  I('crumbs', '一袋面包屑', 0, 'pigeon', '动物各 +2。', { tag: { 动物: 2 } }),
  I('fuel', '长途车票夹', 0, 'bus', '车各 +2。', { tag: { 车: 2 } }),
  I('seeds', '一包花种', 0, 'blossom', '花和树各 +2。', { tag: { 花: 2, 树: 2 } }),
  I('brick', '街景速写本', 0, 'cathedral', '楼各 +2。', { tag: { 楼: 2 } }),
  I('mirror', '反射与倒影', 1, 'chimney', '每格水，正上方的元素 ×2。', { board: (g) => g.all('水').forEach((i) => { const j = g.above(i); if (j != null) g.mul(j, 2, i); }) }),
  I('backlight', '逆光', 1, 'phone', '金色和蓝调时刻，人和座位 ×2。', { board: (g) => { if (g.light === 2 || g.light === 3) g.all('人', '座').forEach((i) => g.mul(i, 2)); } }),
  I('smallman', '小人物大场景', 1, 'cliff', '场上正好只有一个人时，他 ×8。', { board: (g) => { const a = g.all('人'); if (a.length === 1) g.mul(a[0], 8); } }),
  I('darkbase', '暗底托亮部', 1, 'three', '蓝调和夜晚，每个空格给 5 银。', { flat: (g) => (g.light >= 3 ? g.B.filter((s) => !s).length * 5 : 0) }),
  I('ratio', '配色比例', 1, 'primrose', '哪一类在场上正好有 3 个，这 3 个都 ×2。', { board: (g) => { const c = {}; on(g).forEach((i) => g.def(i).tags.forEach((t) => (c[t] = c[t] || []).push(i))); Object.values(c).filter((a) => a.length === 3).forEach((a) => a.forEach((i) => g.mul(i, 2))); } }),
  I('portrait', '人像光位', 1, 'umbrella', '灯旁边的人 ×2。', { board: (g) => g.all('人').forEach((i) => { const a = g.adj(i, '灯'); if (a.length) g.mul(i, 2, a[0]); }) }),
  I('flash', '直闪', 1, 'motorbike', '每次随机闪一个元素，它 ×5。', { board: (g) => { const a = on(g); if (a.length) g.mul(a[Math.floor(g.rnd() * a.length)], 5); } }),
  I('spot', '舞台追光', 1, 'palacelantern', '正中间两格 ×3。', { board: (g) => [7, 12].forEach((i) => g.B[i] && !g.ice.has(i) && g.mul(i, 3)) }),
  I('drag', '慢门拖拽', 1, 'twintower', '正中间一列的元素，再触发一次。', { re: (g) => g.where((i) => i % 5 === 2) }),
  I('mix', '影视混剪', 1, 'facade', '场上每有一种不同的类别，连锁 +1。', { chain: (g) => { const c = {}; on(g).forEach((i) => g.def(i).tags.forEach((t) => { c[t] = 1; })); return Object.keys(c).length; } }),
  I('slow', '慢门', 1, 'lamp', '夜晚多停留一张。', { longNight: 1 }),
  I('palette', '配色方案库', 1, 'teatable', '选新元素时多一个选项。', { offer: 1 }),
  I('map', '旧地图', 1, 'baretree', '以后的车票便宜 15%。', { rent: 0.85 }),
  I('blank', '留白', 1, 'sportscar', '胶卷里每少于 20 个元素 1 个，每张得 4 银。', { flat: (g) => Math.max(0, 20 - g.deck.length) * 4 }),
  I('pencil', '红铅笔', 1, 'sailboat', '每张照片最值钱的那一格，再得它的一半。', { top: 0.5 }),
  I('host', '布景叙事', 1, 'bench', '座位和吃的，再触发一次。', { again: ['座', '食'] }),
  I('whistle', '遛狗绳', 2, 'collie', '动物再触发一次。', { again: ['动物'] }),
  I('sailor', '水手结', 2, 'anchor', '船和码头再触发一次。', { again: ['船', '码头'] }),
  I('timetable', '列车时刻表', 2, 'clocktower', '车再触发一次。', { again: ['车'] }),
  I('gardener', '园丁手套', 2, 'magnolia', '花和树再触发一次。', { again: ['花', '树'] }),
  I('lamplighter', '点灯人', 2, 'lantern', '灯再触发一次。', { again: ['灯'] }),
  I('mason', '石匠的尺', 2, 'pagoda', '楼再触发一次。', { again: ['楼'] }),
  I('film', '胶片感', 2, 'sheep', '以后每一站多拍 1 张。', { shots: 1 }),
  I('first', '第一直觉', 2, 'dog', '每一站的第一张，全场 ×3。', { first: 3 }),
  I('contact', '接触印样', 2, 'tulou', '场上只出现一次的元素 ×1.5。', { board: (g) => { const c = {}, a = on(g); a.forEach((i) => { c[g.id(i)] = (c[g.id(i)] || 0) + 1; }); a.forEach((i) => c[g.id(i)] === 1 && g.mul(i, 1.5)); } }),
  I('meter', '测光表', 2, 'lens', '拿手光线的倍数再 +1。', { lightPlus: 1 }),
];
// 合成：两条技法凑齐，自动多出一条更强的
export const FUSE = [
  I('f_sky', '天空之镜', 3, 'water', '每格水，上下左右的元素都 ×1.5。', { from: ['mirror', 'upsea'], board: (g) => g.all('水').forEach((i) => g.cross(i).forEach((j) => g.mul(j, 1.5, i))) }),
  I('f_shade', '剪影', 3, 'three', '蓝调和夜晚，场上所有人 ×4。', { from: ['backlight', 'darkbase'], board: (g) => { if (g.light >= 3) g.all('人').forEach((i) => g.mul(i, 4)); } }),
  I('f_trail', '光轨', 3, 'nightride', '每盏灯，让同一行其他元素 ×1.25。', { from: ['slow', 'matches'], board: (g) => g.all('灯').forEach((i) => g.row(i).forEach((j) => g.mul(j, 1.25, i))) }),
  I('f_peak', '高光时刻', 3, 'ferris', '每张照片最值钱的三格，再各得一份。', { from: ['spot', 'pencil'], tops: 3 }),
  I('f_third', '三分法', 3, 'towerbridge', '四条边上的元素，再触发一次。', { from: ['relation', 'corners'], re: (g) => g.where((i) => i % 5 === 0 || i % 5 === 4 || i < 5 || i > 14) }),
  I('f_sea', '花海', 3, 'pinktree', '场上每有一朵花，所有的花 +2。', { from: ['seeds', 'zones'], board: (g) => { const a = g.all('花'); a.forEach((i) => g.add(i, a.length * 2)); } }),
  I('f_walk', '傍晚遛弯', 3, 'collie', '人和动物挨在一起时，双方 ×2。', { from: ['crumbs', 'raincoat'], board: (g) => { g.all('人').forEach((i) => { const a = g.adj(i, '动物'); if (a.length) g.mul(i, 2, a[0]); }); g.all('动物').forEach((i) => { const a = g.adj(i, '人'); if (a.length) g.mul(i, 2, a[0]); }); } }),
  I('f_world', '环游', 3, 'monorail', '场上每有一种不同的车或船，全场多 0.3 倍。', { from: ['fuel', 'map'], whole: (g) => new Set(g.all('车', '船').map((i) => g.id(i))).size * 0.3 }),
];
// 镜头：大站才有，一支撑起一套打法。t 是它喜欢的类别，之后的元素会更常往这边来
const each = (g, a, m) => { if (m > 1) a.forEach((i) => g.mul(i, m)); };
export const LENSES = [
  I('l_tide', '潮汐镜头', 4, 'sailboat', '船旁边每有一格水，这条船 ×1.5。', { t: ['水', '船', '码头'], board: (g) => g.all('船').forEach((i) => g.adj(i, '水').forEach((j) => g.mul(i, 1.5, j))) }),
  I('l_bloom', '花期镜头', 4, 'blossom', '场上每有一朵花，花和树的倍数 +0.3。', { t: ['花', '树'], board: (g) => each(g, g.all('花', '树'), 1 + g.all('花').length * 0.3) }),
  I('l_neon', '夜景镜头', 4, 'lamp', '每盏灯，让旁边每个元素 ×1.25。', { t: ['灯'], board: (g) => g.all('灯').forEach((i) => g.adj(i).forEach((j) => g.mul(j, 1.25, i))) }),
  I('l_crowd', '人像镜头', 4, 'umbrella', '人旁边每有一个座位或一份吃的，这个人 ×1.6。', { t: ['人', '座', '食'], board: (g) => g.all('人').forEach((i) => g.adj(i, '座', '食').forEach((j) => g.mul(i, 1.6, j))) }),
  I('l_rail', '铁轨镜头', 4, 'loco', '每辆车，让同一行所有元素 ×1.3。', { t: ['车'], board: (g) => g.all('车').forEach((i) => { g.mul(i, 1.3); g.row(i).forEach((j) => g.mul(j, 1.3, i)); }) }),
  I('l_city', '城市镜头', 4, 'cathedral', '场上每有一种不同的楼，所有楼的倍数 +0.5。', { t: ['楼'], board: (g) => each(g, g.all('楼'), 1 + new Set(g.all('楼').map((i) => g.id(i))).size * 0.5) }),
  I('l_wild', '野生镜头', 4, 'gull', '场上每有一只动物，所有动物的倍数 +0.3。', { t: ['动物'], board: (g) => each(g, g.all('动物'), 1 + g.all('动物').length * 0.3) }),
  I('l_double', '双重曝光', 4, 'market', '所有元素都再触发一次。', { t: [], re: (g) => on(g) }),
  I('l_macro', '微距镜头', 4, 'primrose', '最值钱的那一格，周围每个元素都再得它的三成。', { t: [], macro: 0.3 }),
  I('l_burst', '连拍镜头', 4, 'dog', '连锁更快：每 5 次反应就多 0.5 倍（原本 8 次）。', { t: [], step: 5 }),
];
export const ITEM = Object.fromEntries([...ITEMS, ...FUSE, ...LENSES].map((s) => [s.id, s]));

// 十二站：按照片真实的拍摄时间排。rent 车票 · shots 张数
export const STOPS = [
  { name: '利物浦码头', date: '2024.9', ph: 'chimney', rent: 30, shots: 5 },
  { name: '冬夜集市', date: '2024.11', ph: 'market', rent: 100, shots: 5 },
  { name: '绿谷', date: '2024.11', ph: 'sheep', rent: 260, shots: 6 },
  { name: '石头老城', date: '2024.12', ph: 'cathedral', rent: 650, shots: 6 },
  { name: '苏格兰海岸', date: '2024.12', ph: 'crow', rent: 1500, shots: 6 },
  { name: '春天的公园', date: '2025.4', ph: 'greenhouse', rent: 3800, shots: 7 },
  { name: '湖区', date: '2025.4', ph: 'sailboat', rent: 9000, shots: 7 },
  { name: '伦敦', date: '2025.4', ph: 'towerbridge', rent: 20000, shots: 7 },
  { name: '白崖海岸', date: '2025.4', ph: 'cliff', rent: 42000, shots: 8 },
  { name: '山城', date: '2025.6', ph: 'monorail', rent: 80000, shots: 8 },
  { name: '海湾渡轮', date: '2025.8', ph: 'whiteferry', rent: 140000, shots: 9 },
  { name: '圆楼山村', date: '2025.9', ph: 'tulou', rent: 230000, shots: 10 },
];

// 难度：感光度越高，噪点越多。前面的效果会叠加。
export const ISO = [
  { n: 100, desc: '光线充足，照常出发。' },
  { n: 200, desc: '车票贵一成。', rent: 1.1 },
  { n: 400, desc: '开局胶卷里混进 2 格噪点。', grain: 2 },
  { n: 800, desc: '到站不再送「换一批」。', noRedo: 1 },
  { n: 1600, desc: '每过 3 站，又混进 1 格噪点。', grainEvery: 3 },
  { n: 3200, desc: '车票再贵两成。', rent: 1.2 },
];

// 连锁：每次元素之间起反应算 1 次。每 CHAIN 次，全场多 0.5 倍
export const CHAIN = 8, CAP = 99; // CAP：一格最多 ×99
export const CHEERS = [[120, '神作'], [70, '大片'], [40, '连拍'], [20, '好片'], [0, '']];

// 每日一卷：六站，当天所有人同一卷。照片、开局元素、镜头、条件都由日期算出来
export const DAILY_STOPS = [2, 3, 4, 5, 6, 7];
export const TWISTS = [
  { id: 'night', name: '整卷都是夜晚', cyc: [4] },
  { id: 'magic', name: '只有金色和蓝调', cyc: [2, 3] },
  { id: 'wide', name: '每次多两个选项', offer: 2 },
  { id: 'fuse', name: '开局就有一条合成技法', fuse: 1 },
  { id: 'chain', name: '连锁每 5 次就升一档', step: 5 },
  { id: 'twolens', name: '开局多一支镜头', lens: 1 },
  { id: 'rare', name: '新元素都从「少见」起', min: 1 },
  { id: 'rush', name: '每站少拍 1 张，车票便宜三成', shots: -1, rent: 0.7 },
  { id: 'cuts', name: '开局多 4 把剪刀', cut: 4 },
  { id: 'dawn', name: '只有清晨和正午', cyc: [0, 1] },
];
