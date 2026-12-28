/* 사주 계산. 화면과 무관한 순수 함수만 둔다. */
const Saju = (() => {
  const STEMS = '갑을병정무기경신임계', BRANCHES = '자축인묘진사오미신유술해';
  const STEMS_H = '甲乙丙丁戊己庚辛壬癸', BRANCHES_H = '子丑寅卯辰巳午未申酉戌亥';
  const ELEMENTS = '목화토금수';
  const BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지의 본기(대표 천간)
  const SIPSIN = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const TERMS = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];
  const mod = (a, n) => ((a % n) + n) % n;

  // 태어난 날의 기운 10가지 중 하나를 구하는 함수 (양력) — 요청서에 있던 원본 그대로
  function ilgan(y, m, d) {
    const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return '갑을병정무기경신임계'[((days + 17) % 10 + 10) % 10];
  }

  const pillar = (s, b) => ({ s: mod(s, 10), b: mod(b, 12), name: STEMS[mod(s, 10)] + BRANCHES[mod(b, 12)] });
  function dayPillar(y, m, d) {
    const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    return pillar(STEMS.indexOf(ilgan(y, m, d)), days + 17);
  }

  /* 태양 황경(도). 절기 시각 계산용 (Bretagnon & Simon 급수) */
  const SUN = [[403406, .9287892, 270.54861], [195207, 35999.1376958, 340.19128], [119433, 35999.4089666, 63.91854], [112392, 35998.7287385, 331.2622], [3891, 71998.20261, 317.843], [2819, 71998.4403, 86.631], [1721, 36000.35726, 240.052], [660, 71997.4812, 310.26], [350, 32964.4678, 247.23], [334, -19.441, 260.87], [314, 445267.1117, 297.82], [268, 45036.884, 343.14], [242, 3.1008, 166.79], [234, 22518.4434, 81.53], [158, -19.9739, 3.5], [132, 65928.9345, 132.75], [129, 9038.0293, 182.95], [114, 3034.7684, 162.03], [99, 33718.148, 29.8], [93, 3034.448, 266.4], [86, -2280.773, 249.2], [78, 29929.992, 157.6], [72, 31556.493, 257.8], [68, 149.588, 185.1], [64, 9037.75, 69.9], [46, 107997.405, 8], [38, -4444.176, 197.1], [37, 151.771, 250.4], [32, 67555.316, 65.3], [29, 31556.08, 162.7], [28, -4561.54, 341.5], [27, 107996.706, 291.6], [27, 1221.655, 98.5], [25, 62894.167, 146.7], [24, 31437.369, 110], [21, 14578.298, 5.2], [21, -31931.757, 342.6], [20, 34777.243, 230.9], [18, 1221.999, 256.1], [17, 62894.511, 45.3], [14, -4442.039, 242.9], [13, 107997.909, 115.2], [13, 119.066, 151.8], [13, 16859.071, 285.3], [12, -4.578, 53.3], [10, 26895.292, 126.6], [10, -39.127, 205.7], [10, 12297.536, 85.9], [10, 90073.778, 146.1]];
  const RAD = Math.PI / 180;
  function sunLongitude(ms) {
    const year = 1970 + ms / 31556952000, u = year - 2000;
    const deltaT = year < 1955 ? 27 : year < 2005 ? 29 + (year - 1955) * .7 : 62.92 + .32217 * u + .005589 * u * u;
    const c = ((ms / 1000 + deltaT) / 86400 - 10957.5) / 36525;
    let sum = 0;
    for (const [k, mul, add] of SUN) sum += k * Math.sin((add + mul * c) * RAD);
    const aberration = .0000974 * Math.cos((177.63 + 35999.01848 * c) * RAD) - .005575;
    const nutation = -.004778 * Math.sin((124.9 - 1934.134 * c) * RAD) - .0003667 * Math.sin((201.11 + 72001.5377 * c) * RAD);
    return mod(282.7771834 + 36000.76953744 * c + .000005729577951308232 * sum + aberration + nutation, 360);
  }
  /* ms 이전(dir=-1) 또는 이후(dir=1) 가장 가까운 절(節). 30도 간격 */
  function nearTerm(ms, dir) {
    const gap = mod(sunLongitude(ms) - 315, 30);
    const target = 315 + Math.floor(mod(sunLongitude(ms) - 315, 360) / 30) * 30 + (dir > 0 ? 30 : 0);
    let t = ms + (dir > 0 ? 30 - gap : -gap) * 365.2422 / 360 * 86400000;
    for (let i = 0; i < 8; i++) t -= (mod(sunLongitude(t) - target + 180, 360) - 180) * 365.2422 / 360 * 86400000;
    return { ms: t, name: TERMS[mod(Math.round((target - 315) / 30), 12)] };
  }

  /* 한국 표준시 기록(1954~61년 UTC+8:30, 서머타임 포함)은 브라우저 시간대 자료를 쓴다 */
  let fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* 아래에서 +9시간으로 대체 */ }
  function seoulOffset(ms) { // 분
    if (!fmt) return 540;
    const p = {};
    for (const x of fmt.formatToParts(new Date(ms))) p[x.type] = +x.value;
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
  }
  function seoulToMs(y, m, d, min) {
    const wall = Date.UTC(y, m - 1, d, 0, min);
    let off = seoulOffset(wall - 540 * 60000);
    off = seoulOffset(wall - off * 60000);
    return { ms: wall - off * 60000, off };
  }

  function yearMonth(ms, y, m) {
    const lon = sunLongitude(ms), k = Math.floor(mod(lon - 315, 360) / 30);
    const sy = m <= 2 && lon >= 270 && lon < 315 ? y - 1 : y;
    const year = pillar(sy - 4, sy - 4);
    return { year, month: pillar((year.s % 5) * 2 + 2 + k, 2 + k), sy };
  }

  /* 기둥 세우기. min: 태어난 시각(0~1439분) 또는 null, sex: 'm' | 'f' | '' */
  function chart(y, m, d, min = null, sex = '') {
    const notes = [], known = min !== null;
    const { ms, off } = seoulToMs(y, m, d, known ? min : 720);
    let [dy, dm, dd] = [y, m, d], hour = null;
    const standard = off >= 570 && off !== 540 ? off - 60 : off; // 서머타임이면 1시간을 뺀다
    if (known) {
      if (off !== standard) {
        notes.push('서머타임이 시행되던 때라 1시간을 뺐어요.');
        if (min < 60) {
          const p = new Date(Date.UTC(y, m - 1, d - 1));
          [dy, dm, dd] = [p.getUTCFullYear(), p.getUTCMonth() + 1, p.getUTCDate()];
          notes.push('빼고 나니 전날 밤이라 일주도 전날로 잡았어요.');
        }
      }
      const std = mod(min - (off - standard), 1440);
      const local = mod(std - (standard - 508), 1440); // 서울 경도 127도 = UTC+8:28
      const shift = Math.round(standard - 508);
      if (shift > 5) notes.push(`서울의 해 위치에 맞춰 ${shift}분을 뺀 시각으로 시주를 정했어요.`);
      const b = Math.floor((local + 60) / 120) % 12;
      const next = b === 0 && std >= 720; // 밤 자시: 일주는 그날, 시간의 천간은 다음 날 기준
      const ds = dayPillar(dy, dm, dd).s + (next ? 1 : 0);
      hour = pillar((ds % 5) * 2 + b, b);
      const edge = mod(local + 60, 120);
      if (edge < 10 || edge > 110) notes.push('시진이 바뀌는 경계와 가까워요. 몇 분 차이로 시주가 달라질 수 있어요.');
      if (std >= 1410 || std < 30) notes.push('자정 근처 출생은 학파에 따라 일주를 다르게 잡기도 해요. 여기서는 자정에 날이 바뀌는 것으로 계산했어요.');
    }
    const day = dayPillar(dy, dm, dd), { year, month, sy } = yearMonth(ms, y, m);
    const prev = nearTerm(ms, -1), next = nearTerm(ms, 1);
    if (!known) {
      const a = yearMonth(seoulToMs(y, m, d, 0).ms, y, m), z = yearMonth(seoulToMs(y, m, d, 1439).ms, y, m);
      if (a.month.name !== z.month.name) notes.push('태어난 날에 절기가 바뀌었어요. 시간을 넣으면 월주가 달라질 수 있어요. 지금은 정오 기준이에요.');
    } else if (Math.min(ms - prev.ms, next.ms - ms) < 5 * 60000) notes.push('절기가 바뀐 시각과 5분도 차이 나지 않아요. 월주가 달라질 수 있어요.');

    let luck = null;
    if (sex) {
      const forward = (year.s % 2 === 0) === (sex === 'm');
      const years = Math.abs((forward ? next : prev).ms - ms) / 86400000 / 3;
      const start = Math.max(1, Math.round(years));
      luck = { forward, start, list: Array.from({ length: 9 }, (_, i) => ({ age: start + i * 10, ...pillar(month.s + (forward ? 1 : -1) * (i + 1), month.b + (forward ? 1 : -1) * (i + 1)) })) };
    }
    const pillars = [hour, day, month, year].filter(Boolean), count = [0, 0, 0, 0, 0];
    for (const p of pillars) { count[p.s >> 1]++; count[BRANCH_EL[p.b]]++; }
    return { hour, day, month, year, sy, luck, notes, count, term: prev, birth: { y, m, d, min, sex } };
  }

  /* 십성: 내 일간(me)이 볼 때 상대 천간(o)이 무엇인가 */
  function sipsin(me, o) { return mod((o >> 1) - (me >> 1), 5) * 2 + (me % 2 === o % 2 ? 0 : 1); }

  const pair = (a, b, list) => list.includes(BRANCHES[Math.min(a, b)] + BRANCHES[Math.max(a, b)]);
  /* 지지 관계. 겹치면 앞의 것을 우선한다 */
  function relation(a, b) {
    if (a === b) return '같음';
    if (mod(a - b, 12) === 6) return '충';
    if (pair(a, b, ['자축', '인해', '묘술', '진유', '사신', '오미'])) return '육합';
    if (a % 4 === b % 4) return '삼합';
    if (pair(a, b, ['인사', '축술', '미술', '자묘'])) return '형';
    if (pair(a, b, ['자미', '축오', '묘진', '신해', '유술'])) return '해';
    return '없음';
  }
  const valid = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };
  const monthPillar = (y, m) => yearMonth(Date.UTC(y, m - 1, 16, 3), y, m).month;
  const yearPillar = y => pillar(y - 4, y - 4);

  return { STEMS, BRANCHES, STEMS_H, BRANCHES_H, ELEMENTS, BRANCH_EL, BRANCH_MAIN, SIPSIN, ilgan, dayPillar, monthPillar, yearPillar, sunLongitude, nearTerm, seoulToMs, chart, sipsin, relation, valid, mod };
})();
if (typeof module !== 'undefined') module.exports = Saju;
