/* 점수와 문장 고르기. 같은 생일 + 같은 날짜면 언제 열어도 같은 결과가 나온다. */
const Fortune = (() => {
  const S = typeof Saju !== 'undefined' ? Saju : require('./saju.js');
  const TX = typeof T !== 'undefined' ? T : require('./texts.js');

  /* 배점표. 전통에 정해진 점수는 없어서 이 앱이 정한 값이다 */
  const BASE = 62;
  const REL = { 육합: 20, 삼합: 13, 같음: 4, 없음: 0, 해: -8, 형: -12, 충: -20 };
  const STEM = { // 비견 겁재 식신 상관 편재 정재 편관 정관 편인 정인
    연애: [-2, -6, 8, 2, 8, 10, -4, 8, -2, 4], 재물: [-4, -12, 10, 4, 12, 14, -6, 4, -4, 2], 건강: [6, 2, 10, -2, -2, 2, -12, 0, 0, 8],
    '일·공부': [2, -2, 8, 2, 4, 8, 4, 12, 2, 10], 사람: [8, -4, 8, -6, 6, 4, -6, 6, -6, 8]
  };
  /* 분야마다 보는 자리: 연지=바깥 사람, 월지=일과 사회, 일지=나와 짝 */
  const SEAT = { 연애: ['day', 1], 재물: ['month', .5], 건강: ['day', .5], '일·공부': ['month', 1], 사람: ['year', 1] };

  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; }
  const pick = (list, key) => list[hash(key) % list.length];
  /* 받침에 따라 조사를 고른다 */
  const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b);
  const birthKey = c => `${c.birth.y}-${c.birth.m}-${c.birth.d}`;
  const dateKey = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  /* 운세에는 연·월·일 여섯 글자만 쓴다. 시간을 넣어도 운세 결과는 바뀌지 않게 */
  const six = c => { const n = [0, 0, 0, 0, 0]; for (const p of [c.year, c.month, c.day]) { n[p.s >> 1]++; n[S.BRANCH_EL[p.b]]++; } return n; };
  const level = v => v >= 72 ? 2 : v >= 54 ? 1 : 0;

  function score(c, p) {
    const ss = S.sipsin(c.day.s, p.s), n = six(c), el = p.s >> 1, fields = {};
    for (const f of TX.fields) {
      const [seat, w] = SEAT[f], rel = S.relation(p.b, c[seat].b); let v = BASE + STEM[f][ss] + REL[rel] * w;
      if (f === '건강' || f === '재물') v += n[el] === 0 ? 8 : n[el] >= 3 ? -8 : 0;
      v = Math.max(15, Math.min(99, Math.round(v))); fields[f] = { f, v, level: level(v), rel };
    }
    return { p, ss, rel: S.relation(p.b, c.day.b), fields, total: Math.round(TX.fields.reduce((a, f) => a + fields[f].v, 0) / 5) };
  }

  function day(c, y, m, d) {
    const s = score(c, S.dayPillar(y, m, d)), key = birthKey(c) + '|' + dateKey(y, m, d), g = s.ss >> 1;
    const n = six(c), min = Math.min(...n), el = pick([0, 1, 2, 3, 4].filter(i => n[i] === min), key + 'el'), b = TX.boost[el];
    return {
      ...s, y, m, d, level: level(s.total), title: TX.day[s.ss].t, body: TX.day[s.ss].b,
      list: TX.fields.map(f => { const x = s.fields[f]; return { ...x, punch: TX.punch[f][g][x.level], tip: pick(TX.tail[f][x.level], key + f), more: TX.more[f][g] }; }),
      boost: { el, color: b.c, hex: b.x, food: pick(b.f, key + 'food'), act: pick(b.a, key + 'act') }
    };
  }
  const month = (c, y, m) => { const s = score(c, S.monthPillar(y, m)); return { ...s, y, m, v: s.total, level: level(s.total), title: TX.month[s.ss] }; };
  function year(c, y) {
    const s = score(c, S.yearPillar(y)), g = S.sipsin(c.day.s, S.BRANCH_MAIN[s.p.b]) >> 1, months = Array.from({ length: 12 }, (_, i) => month(c, y, i + 1));
    const rank = [...months].sort((a, b) => b.v - a.v || a.m - b.m);
    return { ...s, y, level: level(s.total), title: TX.year[s.ss].t, body: TX.year[s.ss].b, list: TX.fields.map(f => ({ ...s.fields[f], punch: TX.yearField[f][g] })), months, best: rank[0], worst: rank[11] };
  }

  /* 타고난 기질 네 가지 */
  function read(c) {
    const me = c.day.s, others = [c.year, c.month, c.hour].filter(Boolean).map(p => p.s), branches = [c.year, c.month, c.day, c.hour].filter(Boolean).map(p => S.BRANCH_MAIN[p.b]);
    const g = [0, 0, 0, 0, 0]; for (const o of others.concat(branches)) g[S.sipsin(me, o) >> 1]++;
    const wealth = g[2]; g[S.sipsin(me, S.BRANCH_MAIN[c.month.b]) >> 1] += .5; // 월지는 비중을 조금 더 준다
    const top = g.indexOf(Math.max(...g)), weak = c.count.indexOf(Math.min(...c.count));
    const row = (f, t) => ({ f, short: t[0], more: t[1] });
    return [row('연애', TX.spouse[S.sipsin(me, S.BRANCH_MAIN[c.day.b])]), row('재물', TX.wealth[wealth === 0 ? 0 : wealth < 3 ? 1 : 2]), row('건강', TX.weak[weak]), row('일·공부', TX.career[top])];
  }

  /* 두 사람 케미 */
  const best = s => (s + 5) % 10, tense = s => (s + 6) % 10; // 천간합, 나를 누르는 천간
  function chem(a, b) {
    const d = S.mod(b.day.s - a.day.s, 10), ab = S.sipsin(a.day.s, b.day.s) >> 1;
    let v = 64 + (d === 5 ? 20 : d === 4 || d === 6 ? -10 : ab === 1 || ab === 4 ? 10 : ab === 0 ? 4 : -2);
    v += REL[S.relation(a.day.b, b.day.b)] * .8 + REL[S.relation(a.year.b, b.year.b)] * .4;
    v = Math.max(28, Math.min(99, Math.round(v))); const k = v >= 76 ? 2 : v >= 56 ? 1 : 0;
    return { v, level: k, title: TX.chem[k][0], text: TX.chem[k][1] };
  }
  return { day, month, year, read, chem, best, tense, level, dateKey, birthKey, josa, hash };
})();
if (typeof module !== 'undefined') module.exports = Fortune;
