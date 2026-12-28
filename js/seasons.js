// 赛季：每季两周，一季接一季。开新赛季 = 往 SEASONS 里加一条 + data.js 里加一组带 s 标记的元素 + 抠图和照片。
const T = (at, kind, v, name) => ({ at, kind, v, name });
export const SEASONS = [
  {
    id: 's1', no: 1, name: '冬夜来信', start: '2026-12-25', end: '2027-01-07', ph: 'stall', seal: '火漆',
    blurb: '2024 年冬天的夜里，集市、雨和旋转木马。',
    mode: {
      name: '炉火', cyc: [3, 4, 4, 0, 2], lensAt: [2, 4, 6],
      rules: ['冬天夜长：光线按蓝、夜、夜、晨、金轮换。', '每张照片会有几格结霜。结霜的元素不给银，也不起反应。', '旁边有灯、吃的或暖气片，霜就化开，化开的元素 ×2。', '12 个冬夜元素全程可用。'],
      starter: ['umbrella', 'bench', 'lamp', 'radiator', 'stall', 'redcar'],
      stops: [['灯串集市', 'stall', 80, 5], ['老屋广场', 'timber', 260, 5], ['熊猫摊位', 'panda', 800, 6], ['雨夜街角', 'rainlamp', 2400, 6], ['荒原', 'moor', 7000, 6], ['石头老城', 'shop', 18000, 7], ['透镜大厅', 'lens', 42000, 7], ['冬夜木马', 'nightride', 90000, 8]],
    },
    road: [
      T(40, 'pencil', 'snow', '雪白铅笔'), T(100, 'sym', ['radiator', 'redcar'], '白暖气片、小红车'), T(170, 'film', 'pine', '松针绿胶片'), T(250, 'sym', ['shop', 'rainlamp'], '黄招牌小店、雨夜路灯'),
      T(330, 'perk', 'redo', '赛季内每局多一次换一批'), T(420, 'sym', ['moor', 'stall'], '荒原石、灯串木屋'), T(510, 'pencil', 'gold', '金箔铅笔'), T(600, 'sym', ['pair', 'timber'], '共伞的两个人、半木老屋'),
      T(700, 'film', 'red', '圣诞红胶片'), T(800, 'sym', ['panda', 'lens'], '奖品熊猫、灯塔透镜'), T(900, 'perk', 'cut', '赛季内每局多一把剪刀'), T(1000, 'sym', ['mill', 'nightride'], '红砖磨坊、冬夜木马，称号「冬夜寄信人」'),
    ],
    title: '冬夜寄信人',
  },
];
export const SEASON = Object.fromEntries(SEASONS.map((s) => [s.id, s]));
export const FILMS = { black: ['黑白片', '#15130f'], pine: ['松针绿', '#12362a'], red: ['圣诞红', '#74161b'] };
export const PENCILS = { red: ['红铅笔', '#d3231a', '#fff'], snow: ['雪白', '#ffffff', '#1b1712'], gold: ['金箔', '#b9810a', '#fff'] };
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const seasonNow = (day = localDay()) => SEASONS.find((s) => s.start <= day && day <= s.end) || null;
export const daysLeft = (s, day = localDay()) => Math.round((new Date(s.end + 'T12:00') - new Date(day + 'T12:00')) / 864e5) + 1;
export const stopsOf = (s) => s.mode.stops.map(([name, ph, rent, shots]) => ({ name, ph, date: '', rent, shots }));
