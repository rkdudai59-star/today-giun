{
  const APP_VERSION = '2.4.0', KEY = 'giun.v2', OLD = 'gyeol.v1';
  const $ = s => document.querySelector(s), { josa } = Fortune, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pic = (k, m = 1) => 'data:image/webp;base64,' + SPRITES[k + '-' + m];
  const img = (k, m, alt = '') => `<img src="${pic(k, m)}" alt="${alt}" draggable="false">`;
  /* 캐릭터 바탕색, 분야별 색과 아이콘, 오행을 대표하는 캐릭터 */
  const BG = ['#c9eb9b', '#dcf09a', '#ffb7a0', '#ffc9b0', '#ffd877', '#ffcd94', '#cdd2f0', '#f6cfe5', '#a6d7ff', '#c5e2ff'];
  const COLOR = { 연애: 'var(--pink)', 재물: 'var(--yellow)', 건강: 'var(--green)', '일·공부': 'var(--blue)', 사람: 'var(--lilac)' }, ICON = { 연애: 11, 재물: 12, 건강: 13, '일·공부': 14, 사람: 15 };
  const ELEMENT = [0, 2, 5, 6, 8], ELBG = ['#c9eb9b', '#ffb7a0', '#ffd877', '#d5d5ee', '#a6d7ff'];
  const meter = v => `<span class="meter"><i style="width:${v}%"></i></span>`;

  /* ---------- 저장 (이 브라우저에만) ---------- */
  let profile = null;
  try { profile = JSON.parse(localStorage.getItem(KEY))?.profile || JSON.parse(localStorage.getItem(OLD))?.profile || null; } catch (e) { /* 저장소를 못 쓰면 이번 화면에서만 기억한다 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ profile })); } catch (e) { /* 위와 같음 */ } };
  const good = p => p && [p.y, p.m, p.d].every(Number.isInteger) && p.y >= 1900 && Saju.valid(p.y, p.m, p.d) && (p.min === null || (Number.isInteger(p.min) && p.min >= 0 && p.min < 1440)) && typeof p.name === 'string' && ['', 'm', 'f'].includes(p.sex);
  if (!good(profile)) profile = null;

  const now = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
  let today = now(), chart = null, day = null, shown = today.y, month = today.m, timers = [];
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  function show(id) { for (const s of ['form', 'loading', 'result']) $('#' + s).hidden = s !== id; $('#fab').hidden = id === 'loading' || !$('#chat').hidden; scrollTo({ top: 0, behavior: 'instant' }); }
  const paint = c => document.documentElement.style.setProperty('--bg', c);
  function boing(el, k, m) { el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing'); if (k !== undefined) { el.src = pic(k, 3); setTimeout(() => { el.src = pic(k, m); }, 600); } }

  /* ---------- 1. 입력 ---------- */
  $('#pile').innerHTML = [[0, 0, 5, 34], [2, 24, -3, 34], [3, 47, 1, 32], [4, 68, 6, 33], [1, 9, 30, 32], [9, 35, 27, 34], [7, 62, 31, 33], [8, -1, 55, 37], [5, 34, 54, 34], [6, 65, 57, 35]].map(([k, x, y, w], i) => `<img src="${pic(k, i % 3 === 1 ? 2 : 1)}" data-k="${k}" data-m="${i % 3 === 1 ? 2 : 1}" alt="" draggable="false" style="left:${x}%;top:${y}%;width:${w}%;animation-delay:${-i * .7}s">`).join('');
  $('#pile').addEventListener('pointerdown', e => { const i = e.target.closest('img'); if (i) { boing(i, i.dataset.k, i.dataset.m); setTimeout(() => i.classList.remove('boing'), 600); } });

  const birth = $('#birth');
  function tidy(raw) {
    const one = raw.match(/^\s*(\d{4})\D+(\d)\D+(.*)$/); if (one) raw = one[1] + '0' + one[2] + one[3];
    const n = raw.replace(/\D/g, '').slice(0, 8); return [n.slice(0, 4), n.slice(4, 6), n.slice(6)].filter(Boolean).join('.');
  }
  function readBirth() {
    let n = tidy(birth.value).replace(/\D/g, ''); if (!n) return { err: '생일을 알려주세요!' };
    if (n.length === 7) n = n.slice(0, 6) + '0' + n[6]; if (n.length < 8) return { err: '여덟 자리로 적어주세요. 예: 1995.05.20' };
    const y = +n.slice(0, 4), m = +n.slice(4, 6), d = +n.slice(6), t = now();
    if (!Saju.valid(y, m, d)) return { err: '달력에 없는 날짜예요.' }; if (y < 1900) return { err: '1900년 이후 생일만 볼 수 있어요.' };
    if (y * 1e4 + m * 100 + d > t.y * 1e4 + t.m * 100 + t.d) return { err: '아직 오지 않은 날이에요!' };
    return { y, m, d };
  }
  const dots = p => Fortune.dateKey(p.y, p.m, p.d).replaceAll('-', '.');
  birth.addEventListener('input', e => { if (e.inputType?.startsWith('delete') || birth.selectionStart < birth.value.length) return; birth.value = tidy(birth.value); $('#birthMsg').textContent = ''; });
  birth.addEventListener('blur', () => { if (birth.value) { const b = readBirth(); birth.value = b.err ? tidy(birth.value) : dots(b); $('#birthMsg').textContent = b.err || ''; } });
  $('#entry').addEventListener('submit', e => {
    e.preventDefault(); const b = readBirth(); $('#birthMsg').textContent = b.err || ''; birth.setAttribute('aria-invalid', !!b.err); if (b.err) return birth.focus();
    const [h, mi] = $('#time').value.split(':').map(Number);
    profile = { ...b, min: $('#time').value ? h * 60 + mi : null, name: $('#name').value.trim().slice(0, 10), sex: document.querySelector('[name=sex]:checked')?.value || '' };
    save(); document.activeElement?.blur(); load(true);
  });
  function openForm(focus) {
    stop(); paint('#ffdf78'); show('form'); const p = profile;
    if (p) { birth.value = dots(p); $('#name').value = p.name; $('#time').value = p.min === null ? '' : `${String(Math.floor(p.min / 60)).padStart(2, '0')}:${String(p.min % 60).padStart(2, '0')}`; $(p.sex === 'f' ? '#sexF' : p.sex === 'm' ? '#sexM' : '#sexN').checked = true; }
    $('#more').open = !!focus || !!(p && (p.name || p.sex || p.min !== null)); if (focus) $(focus).focus();
  }

  /* ---------- 2. 뽑기 ---------- */
  function load(animate) {
    stop(); today = now(); shown = today.y; month = today.m; chart = Saju.chart(profile.y, profile.m, profile.d, profile.min, profile.sex); day = Fortune.day(chart, today.y, today.m, today.d); last = {}; if (animate) resetChat(); else turns = [];
    const k = chart.day.s, done = () => { stop(); if (location.hash !== '#result') history.pushState(null, '', '#result'); render(); };
    if (!animate) return done();
    show('loading'); const s = $('#spin'), t = $('#spinText');
    const reveal = () => { s.className = ''; s.src = pic(k, 2); paint(BG[k]); boing(s); t.textContent = `${T.type[k].full} 등장!`; later(done, 1300); };
    if (calm.matches) return reveal();
    s.className = 'roll'; t.textContent = '내 기운 뽑는 중'; let i = 0, wait = 90;
    (function roll() { const n = (k + 1 + i) % 10; s.src = pic(n, 1); paint(BG[n]); i++; if (i > 14) return later(reveal, 160); wait *= i > 8 ? 1.18 : 1; later(roll, wait); })();
  }

  /* ---------- 3. 결과 ---------- */
  function star(v) { let d = ''; const n = 16; for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.28319, r = 46 + 3.4 * Math.cos(a * n); d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); } return `<svg viewBox="0 0 100 100" role="img" aria-label="오늘 기운 ${v}점"><path d="${d}Z" fill="#221d2b"/><text x="50" y="59" text-anchor="middle" font-size="42" fill="#fff">${v}</text><text x="50" y="76" text-anchor="middle" font-size="13" fill="#fff">점</text></svg>`; }
  function render() {
    const k = chart.day.s, me = T.type[k], who = profile.name ? esc(profile.name) + '님은' : '나는'; paint(BG[k]);
    $('#result').innerHTML = `
    <section class="hero"><button id="shareTop" type="button" data-do="share" aria-label="공유하기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button><p class="chip">${today.m}월 ${today.d}일, ${who} ${me.full}</p><h1>${day.title}</h1>
      <div class="doll"><button type="button" id="doll" aria-label="${me.n} 캐릭터 콕 찌르기">${img(k, day.level)}</button><i class="floor"></i><div class="star">${star(day.total)}</div></div>
      <p class="say">${day.body}</p><div class="act"><button class="cta" type="button" data-do="share">자랑하기</button><button class="line" type="button" data-do="edit">다시 뽑기</button></div></section>
    <section class="band"><h2>오늘의 운세</h2><p>누르면 구슬이가 더 자세히 알려줘요.</p>
      <div class="tiles">${day.list.map(x => `<button type="button" class="tile" style="--c:${COLOR[x.f]}" data-ask="오늘 ${T.label[x.f]}"><span class="pt">${T.label[x.f]}<b>${x.v}</b></span>${img(ICON[x.f])}<span class="fat">${x.punch}</span><p>${x.tip}</p>${meter(x.v)}</button>`).join('')}
      <div class="cheat"><h3>오늘의 치트키</h3><div><i class="dot" style="background:${day.boost.hex}"></i><span><small>색</small>${day.boost.color}</span></div><div><span><small>음식</small>${day.boost.food}</span></div><div><span><small>행동</small>${day.boost.act}</span></div></div></div></section>
    <section class="band year" id="year"></section>
    <section class="band me"><h2>나는 ${me.full}</h2><p style="color:var(--ink)">${me.one}</p><ul class="tags">${me.tag.map(t => `<li>${t}</li>`).join('')}</ul>
      <div class="two"><div class="card"><small>이건 자신 있음</small><p class="fat">${me.good}</p></div><div class="card"><small>이건 조심</small><p class="fat">${me.bad}</p></div>
      <div class="card pal">${img(Fortune.best(k), 2)}<small>찰떡 케미</small><p class="fat">${T.type[Fortune.best(k)].full}</p></div><div class="card pal">${img(Fortune.tense(k), 0)}<small>긴장감 케미</small><p class="fat">${T.type[Fortune.tense(k)].full}</p></div></div>
      <p class="center"><button class="cta" type="button" data-ask="친구랑 케미">친구랑 케미 보기</button></p></section>
    <section class="band" id="saju"></section>
    <section class="band call">${img(10, 2)}<h2>더 궁금한 게 있어요?</h2><p>고백 타이밍, 이직하기 좋은 달, 뭐든 물어보세요.</p><button class="cta" type="button" data-ask="">구슬이랑 얘기하기</button></section>
    <footer><p>재미로 보는 운세예요. 점수는 이 앱이 정한 규칙으로 매겨요. 생일은 이 브라우저에만 저장돼요. 버전 ${APP_VERSION}</p><button type="button" data-do="wipe">내 정보 지우기</button></footer>`;
    renderYear(); renderSaju(); show('result');
    if (!calm.matches && day.level) { (function blink() { later(() => { const i = $('#doll img'); if (i && !i.classList.contains('boing')) { i.src = pic(k, 3); setTimeout(() => { if (i.isConnected) i.src = pic(k, day.level); }, 170); } blink(); }, 2600 + Math.random() * 2200); })(); }
  }
  function renderYear() {
    const y = Fortune.year(chart, shown), k = chart.day.s, past = shown === today.y;
    $('#year').innerHTML = `<div class="seg" role="group" aria-label="연도">${[today.y, today.y + 1].map((v, i) => `<button type="button" data-year="${v}" aria-pressed="${v === shown}">${v} ${i ? '미리보기' : '결산'}</button>`).join('')}</div>
      <h2>${y.title}</h2><p>${y.body}${past ? '였어요' : '가 될 거예요'}. 막대가 높을수록 잘 풀리는 달이에요.</p>
      <div class="bars">${y.months.map(x => `<button type="button" class="l${x.level}" data-month="${x.m}" aria-pressed="${x.m === month}" aria-label="${x.m}월 ${x.v}점, ${x.title}" style="--h:${Math.round(8 + Math.max(0, x.v - 38) / 57 * 58)}%">${x.m === y.best.m ? img(k, 2) : x.m === y.worst.m ? img(k, 0) : ''}<i></i>${x.m}</button>`).join('')}</div>
      <div class="pick" id="pick" aria-live="polite"></div>
      <ul class="recap"><li>${img(k, 2)}<span><small>${past ? '제일 잘 풀린 달' : '제일 기대되는 달'}</small>${y.best.m}월, ${y.best.title}</span></li><li>${img(k, 0)}<span><small>${past ? '제일 고생한 달' : '살살 갈 달'}</small>${y.worst.m}월, ${y.worst.title}</span></li>${y.list.map(x => `<li>${img(ICON[x.f])}<span><small>${T.label[x.f]} ${x.v}</small>${x.punch}</span></li>`).join('')}</ul>`;
    pickMonth(month);
  }
  function pickMonth(m) {
    month = m; const x = Fortune.month(chart, shown, m); document.querySelectorAll('[data-month]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.month === m));
    $('#pick').innerHTML = `<b>${m}월 ${x.v}점</b>${x.title}`;
  }
  function renderSaju() {
    const c = chart, me = c.day.s, mx = Math.max(...c.count), R = Fortune.read(c), age = today.y - profile.y - (today.m * 100 + today.d < profile.m * 100 + profile.d ? 1 : 0);
    const cell = (e, a, b) => `<i style="--c:${ELBG[e]}">${a}<small>${b}</small></i>`, col = (n, p) => `<div><b>${n}</b>${p ? cell(p.s >> 1, Saju.STEMS[p.s], Saju.STEMS_H[p.s]) + cell(Saju.BRANCH_EL[p.b], Saju.BRANCHES[p.b], Saju.BRANCHES_H[p.b]) : '<i class="none">시간<br>모름</i><i class="none">시간<br>모름</i>'}</div>`;
    const cur = c.luck ? c.luck.list.reduce((a, x, i) => age >= x.age ? i : a, -1) : -1;
    $('#saju').innerHTML = `<h2>내 사주 재료</h2><p>사주는 다섯 가지 재료로 만든 레시피예요. 큰 친구일수록 많이 들어 있어요.</p>
      <div class="stuff">${c.count.map((n, i) => `<div class="${n ? '' : 'no'}"><div class="box" style="--w:${n ? 46 + 54 * n / mx : 46}%">${img(ELEMENT[i], n ? 1 : 0)}</div><b>${T.element[i]}</b><small>${n ? n + '개' : '없음'}</small></div>`).join('')}</div>
      <ul class="reads">${R.map(x => `<li style="--c:${COLOR[x.f]}">${img(ICON[x.f])}<small>${{ 연애: '연애 스타일', 재물: '돈 스타일', 건강: '건강 처방', '일·공부': '맞는 일' }[x.f]}</small><p class="fat">${x.short}</p></li>`).join('')}</ul>
      <details class="deep"><summary>진짜 사주 글자 볼래요</summary><div><div class="eight">${col('시', c.hour)}${col('일(나)', c.day)}${col('월', c.month)}${col('연', c.year)}</div>${c.hour ? '' : '<p style="margin-top:14px"><button class="line" type="button" data-do="time">태어난 시간 넣기</button></p>'}
      <h3>10년마다 바뀌는 큰 흐름</h3>${c.luck ? `<ol class="luck" tabindex="0" aria-label="대운">${c.luck.list.map((x, i) => `<li class="${i === cur ? 'now' : ''}">만 ${x.age}세부터<b>${T.luck[Saju.sipsin(me, x.s)]}</b>${x.name}${i === cur ? ', 지금' : ''}</li>`).join('')}</ol>` : '<p>성별을 넣으면 볼 수 있어요. 성별에 따라 흐르는 방향이 달라요.</p><p style="margin-top:10px"><button class="line" type="button" data-do="sex">성별 넣기</button></p>'}
      <h3>계산 메모</h3><ul class="notes"><li>${josa(c.term.name, '이', '가')} 지난 뒤 태어나서 ${c.month.name}월이에요. 해는 입춘에 바뀌어요.</li>${c.notes.map(n => `<li>${n}</li>`).join('')}<li>한국에서 태어난 것을 기준으로 계산했어요.</li></ul></div></details>`;
    const D = $('#saju details'); D.addEventListener('toggle', () => { const b = D.querySelector('.luck'), n = b?.querySelector('.now'); if (n) b.scrollLeft = Math.max(0, n.offsetLeft - b.offsetLeft - 20); });
  }

  /* ---------- 자랑하기 이미지 ---------- */
  let shareURL = '', shareBlob = null, downloads = null;
  /* claude.ai 페이지에서는 링크로 저장할 수 없어서 전용 기능을 쓴다. 그것도 안 되면 길게 눌러 저장한다 */
  if (window.claude) { $('#shareSave').hidden = true; Promise.resolve().then(() => window.claude.use('downloads')).then(d => { downloads = d; $('#shareSave').hidden = !d; }).catch(() => {}); }
  /* 카톡 같은 앱 안의 브라우저는 파일 저장을 막는다. 카톡은 기본 브라우저로 열어서 저장하고, 나머지는 길게 눌러 저장한다 */
  const UA = navigator.userAgent, KAKAO = /KAKAOTALK/i.test(UA), INAPP = KAKAO || /Instagram|FBAN|FBAV|NAVER\(|Line\/|DaumApps|; wv\)/i.test(UA);
  const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), tip = t => { $('#shareTip').textContent = t; };
  $('#shareSave').addEventListener('click', async e => {
    if (window.claude) {
      e.preventDefault();
      try { await downloads.save({ filename: 'today-giun.png', data: shareBlob }); tip('저장했어요!'); } catch (err) { tip(err?.code === 'declined' ? '저장을 취소했어요.' : '저장이 안 되면 이미지를 길게 누르거나 오른쪽 클릭해 보세요.'); }
    } else if (KAKAO) setTimeout(() => { if (!document.hidden) tip('브라우저가 안 열리면 이미지를 길게 누르거나, 카톡 메뉴에서 ‘다른 브라우저로 열기’를 눌러주세요.'); }, 1800);
    else if (IOS) {
      /* 아이폰은 링크로 저장하면 사진첩이 아니라 파일 앱으로 간다. 공유 창의 '이미지 저장'을 쓴다 */
      const files = [new File([shareBlob], 'today-giun.png', { type: 'image/png' })]; if (!navigator.canShare?.({ files })) return;
      e.preventDefault(); try { await navigator.share({ files }); } catch (err) { if (err?.name !== 'AbortError') tip('이미지를 길게 눌러 ‘사진 앱에 저장’을 골라주세요.'); }
    }
  });
  /* 친구에게 보내기. 카카오 디벨로퍼스의 JavaScript 키를 넣으면 카톡 친구 고르는 창이 바로 열린다 (방법은 BACKLOG.md).
     키가 없으면 휴대폰의 공유 창을 열고, 그것도 없으면 링크를 복사한다 */
  const KAKAO_KEY = '', SITE = new URL('./', location.href.split('#')[0]).href; let sent = null;
  const kakaoReady = !KAKAO_KEY || window.claude ? null : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'; s.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => { if (!Kakao.isInitialized()) Kakao.init(KAKAO_KEY); $('#shareSend').textContent = '카톡으로 공유'; return true; }).catch(() => false);
  $('#shareSend').hidden = !!window.claude;
  $('#shareSend').addEventListener('click', async () => {
    if (!sent) return; const title = `나는 ${T.type[sent.k].full}, 오늘 ${sent.total}점!`, text = `${title}\n“${sent.title}”\n너도 생일만 넣고 뽑아봐`, link = { mobileWebUrl: SITE, webUrl: SITE };
    if (kakaoReady && window.Kakao?.isInitialized?.()) try { Kakao.Share.sendDefault({ objectType: 'feed', content: { title, description: `“${sent.title}” 너도 생일만 넣고 뽑아봐`, imageUrl: SITE + 'og.jpg?v=1', link }, buttons: [{ title: '나도 뽑기', link }] }); return; } catch (e) { /* 아래 방법으로 */ }
    if (navigator.share) try { await navigator.share({ text, url: SITE }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${SITE}`); tip('링크를 복사했어요! 카톡 채팅방에 붙여넣어 주세요.'); } catch (e) { tip(`이 주소를 복사해서 보내주세요. ${SITE}`); }
  });
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const cardOf = (k, total, y, m, d) => { const t = T.day[Saju.sipsin(k, Saju.dayPillar(y, m, d).s)]; return { k, total, y, m, d, level: Fortune.level(total), title: t.t, body: t.b, name: '' }; };
  const share = () => shareCard({ ...cardOf(chart.day.s, day.total, today.y, today.m, today.d), name: profile.name });
  /* 다른 브라우저로 넘기는 주소. 캐릭터 번호, 점수, 날짜만 담고 이름과 생일은 넣지 않는다 */
  const cardURL = c => `${SITE}#card=${c.k}.${c.total}.${c.y * 10000 + c.m * 100 + c.d}`;
  function cardFrom(hash) { const m = /^#card=(\d)\.(\d\d)\.(20\d\d)(\d\d)(\d\d)$/.exec(hash); if (!m) return null; const [k, v, y, mo, d] = m.slice(1).map(Number); return v >= 15 && Saju.valid(y, mo, d) ? cardOf(k, v, y, mo, d) : null; }
  async function shareCard(card) {
    sent = card;
    const k = card.k, me = T.type[k]; try { await Promise.all([document.fonts.load('88px "Bagel Fat One"', card.title + '점오늘기운0123456789'), document.fonts.load('600 38px "Pretendard Variable"', card.body + me.full)]); } catch (e) { /* 기본 글꼴로 그린다 */ }
    const css = getComputedStyle(document.documentElement), fat = css.getPropertyValue('--fat'), sans = css.getPropertyValue('--sans'), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
    x.fillStyle = BG[k]; x.fillRect(0, 0, 1080, 1350); x.fillStyle = 'rgba(34,29,43,.13)'; x.beginPath(); x.ellipse(540, 1022, 210, 20, 0, 0, 7); x.fill(); x.drawImage(await loadImg(pic(k, card.level)), 190, 330, 700, 700);
    x.fillStyle = '#221d2b'; x.textAlign = 'center'; x.font = `700 38px ${sans}`; x.fillText(`${card.name ? card.name + '님은 ' : '나는 '}${me.full}`, 540, 130);
    let z = 104; do { x.font = `${z}px ${fat}`; z -= 4; } while (x.measureText(card.title).width > 960 && z > 48); x.fillText(card.title, 540, 262);
    x.save(); x.translate(868, 420); x.rotate(.17); x.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.28319, r = 122 + 9 * Math.cos(a * 16); x.lineTo(r * Math.cos(a), r * Math.sin(a)); } x.fill(); x.fillStyle = '#fff'; x.font = `112px ${fat}`; x.fillText(card.total, 0, 28); x.font = `34px ${fat}`; x.fillText('점', 0, 74); x.restore();
    x.font = `600 40px ${sans}`; const words = card.body.split(' '), lines = ['']; for (const w of words) { const n = lines.length - 1; if (x.measureText(lines[n] + ' ' + w).width > 860) lines.push(w); else lines[n] = (lines[n] + ' ' + w).trim(); } lines.forEach((l, i) => x.fillText(l, 540, 1126 + i * 58));
    x.font = `34px ${fat}`; x.fillText(`오늘기운  ${card.y}.${card.m}.${card.d}`, 540, 1296);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) return; if (shareURL) URL.revokeObjectURL(shareURL); shareURL = URL.createObjectURL(blob); shareBlob = blob;
    /* 길게 눌러 저장하려면 blob 주소가 아니라 그림 자체가 들어 있어야 한다 */
    const save = $('#shareSave'); $('#shareImg').src = INAPP ? c.toDataURL('image/png') : shareURL; save.href = shareURL;
    if (!window.claude) {
      save.hidden = INAPP && !KAKAO; if (KAKAO) { save.removeAttribute('download'); save.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(cardURL(card)); save.textContent = '브라우저에서 저장'; }
      tip(KAKAO ? '카톡 안에서는 저장이 막혀 있어요. 브라우저가 열리면 한 번만 더 눌러주세요.' : INAPP ? '이미지를 길게 눌러 저장해 주세요. 안 되면 메뉴에서 ‘다른 브라우저로 열기’를 눌러주세요.' : '저장이 안 되면 이미지를 길게 눌러보세요.');
    }
    if (!$('#share').open) $('#share').showModal();
  }
  $('#shareClose').onclick = () => $('#share').close();
  $('#share').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  /* ---------- 상담 봇 ---------- */
  const chat = $('#chat'), log = $('#log'); var last = {}; let queue = Promise.resolve();
  $('#fabImg').src = $('#botFace').src = pic(10, 1);
  const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms)), down = () => { log.scrollTop = log.scrollHeight; };
  function bubble(html, cls = '') { const d = document.createElement('div'); d.className = 'b ' + cls; d.innerHTML = html; log.append(d); down(); return d; }
  function cardHTML(c) {
    if (c.type === 'score') return `<small>${c.title}</small><div class="num">${c.v}<small> 점</small></div>${meter(c.v)}`;
    if (c.type === 'rank') return `<small>${c.title}</small><ol>${c.rows.map(([n, v]) => `<li><span>${n}</span><b>${v}</b>${meter(v)}</li>`).join('')}</ol>`;
    if (c.type === 'chem') return `<div class="duo">${img(c.a, c.v >= 56 ? 2 : 0)}${img(c.b, c.v >= 56 ? 2 : 0)}</div><p class="t">${c.title}</p><div class="num">${c.v}<small> 점</small></div>${meter(c.v)}`;
    if (c.type === 'pair') return `<div class="duo">${img(c.a, 2)}${img(c.b, 0)}</div>`;
    return `<div class="duo">${img(c.a, 2)}</div><ul class="tags">${c.tag.map(t => `<li>${t}</li>`).join('')}</ul>`;
  }
  const chips = list => { $('#chips').innerHTML = list.map(t => `<button type="button">${esc(t)}</button>`).join(''); $('#chips').hidden = !list.length; $('#chips').scrollLeft = 0; down(); };
  /* AI 연결. claude.ai 페이지로 열렸을 때만 sample이 생긴다. 없으면 규칙 답변(bot.js)이 대신한다 */
  let sample = null, resting = 0, turns = [], ctl = null, gen = 0, known = !window.claude;
  const status = () => { $('#botRole').textContent = sample ? 'Claude로 답하는 AI 챗봇' : '운세 전용 챗봇'; $('#myAi').hidden = !!sample || !known || !chart; };
  const aiReady = window.claude ? Promise.resolve().then(() => window.claude.use('sample')).catch(() => null).then(s => { sample = s; known = true; status(); notice(); }) : Promise.resolve();
  const NOTICE = '이제부터는 AI로 답해요. 질문과 운세 결과가 Claude로 전달되고, 이름과 내 생일은 빼고 보내요. 처음 한 번은 허용을 묻는 창이 떠요.';
  function notice() { if (sample && log.childElementCount && !log.querySelector('.notice')) bubble(NOTICE, 'notice'); }
  function resetChat() { gen++; ctl?.abort(); if ($('#chips [data-stop]')) chips(Bot.START); turns = []; last = {}; queue = Promise.resolve(); }
  const remember = (role, content) => { if (content) turns.push({ role, content }); turns = turns.slice(-16); while (turns[0]?.role === 'assistant') turns.shift(); };
  const WAIT = ['구슬 들여다보는 중', '사주 재료 섞는 중', '별자리한테 물어보는 중', '거의 다 보였어요'];

  async function answer(text, g) {
    const r = Bot.reply(text, { chart, today, last }); if (r.last) last = r.last; chips([]); status(); if (r.urgent) $('#myAi').hidden = true;
    if (!known) await Promise.race([aiReady, wait(2500)]); if (g !== gen) return;
    /* 위급한 말, 화면 조작, 생일 입력은 기다리게 하지 않고 바로 답한다 */
    if (!sample || Date.now() < resting || r.urgent || r.act) return byRule(r, text, g);
    /* 카드는 점수를 물은 게 분명할 때만. 고민 얘기에 점수부터 내밀지 않는다 */
    if (r.miss || (r.card?.type === 'score' && !r.card.f && !/운세|전체|점수|어때/.test(text))) r.card = null;
    if (r.card) { bubble(cardHTML(r.card), 'wide'); $('#botFace').src = pic(10, r.mood); }
    await byAI(r, text, g);
  }
  async function byAI(r, text, g) {
    const dots = bubble('<i></i><i></i><i></i><span></span>', 'typing'), line = dots.lastChild, out = []; let k = 0;
    const tick = setInterval(() => { line.textContent = WAIT[Math.min(k++, WAIT.length - 1)]; down(); }, 4000);
    const draw = say => { dots.remove(); say.forEach((t, i) => { (out[i] ||= bubble('')).textContent = t; }); out.splice(say.length).forEach(b => b.remove()); down(); };
    const mine = ctl = new AbortController(); stopChip();
    remember('user', text);
    try {
      const res = await sample(Ai.input(turns, Ai.facts(chart, today, text, r.card)), { cache: false, signal: mine.signal, onText: ({ text: t }) => { if (g === gen) { const p = Ai.parse(t); if (p.say.length) draw(p.say); } } });
      if (g !== gen) return; const p = Ai.parse(res.text); draw(p.say.length ? p.say : ['음, 한 번만 다시 물어봐 줄래요?']); remember('assistant', p.say.join('\n\n')); chips(p.chips);
    } catch (e) {
      if (g !== gen) return; const f = Ai.failure(e), part = f.clear ? [] : Ai.parse(e?.text || '').say; draw(part); dots.remove();
      if (f.off) { sample = null; status(); } if (f.rest) resting = Date.now() + f.rest;
      if (f.clear) turns.pop(); else remember('assistant', part.join('\n\n'));
      if (part.length && f.rule) { bubble('앗, 말이 끊겼어요. 다시 물어봐 주세요!'); return chips([text.slice(0, 24), ...r.chips].slice(0, 3)); }
      bubble(f.note, 'notice'); if (f.rule) return byRule({ ...r, card: null }, null, g); chips(Bot.START);
    } finally { clearInterval(tick); dots.remove(); if (ctl === mine) ctl = null; }
  }
  /* 정해진 문장으로 답하기 */
  async function byRule(r, text, g) {
    const dots = bubble('<i></i><i></i><i></i>', 'typing'); await wait(520); dots.remove(); if (g !== gen) return; $('#botFace').src = pic(10, r.mood);
    for (let i = 0; i < r.say.length; i++) { if (i) await wait(380); if (g !== gen) return; bubble(esc(r.say[i])); if (!i && r.card) { await wait(240); if (g !== gen) return; bubble(cardHTML(r.card), 'wide'); } }
    if (r.act === 'share' || r.act === 'edit') bubble(`<button class="cta" type="button" data-do="${r.act}">${r.act === 'share' ? '카드 만들기' : '정보 바꾸기'}</button>`);
    if (r.act === 'birth') { profile = { ...r.birth, min: null, name: '', sex: '' }; save(); load(false); bubble(`${josa(T.type[chart.day.s].full, '이에요', '예요')}! 오늘은 "${day.title}". 뒤에 결과도 펼쳐뒀어요.`); bubble(cardHTML({ type: 'score', title: '오늘 전체 운', v: day.total }), 'wide'); status(); return chips(Bot.START); }
    if (text) { remember('user', text); remember('assistant', r.say.join('\n\n')); } else remember('assistant', r.say.join('\n\n'));
    chips(r.chips);
  }
  /* 다른 서비스의 로그인은 이 앱에 붙일 수 없다. 대신 질문과 운세 결과를 복사해서 내 AI 앱으로 넘긴다 */
  const APPS = [['ChatGPT', 'https://chatgpt.com/'], ['Claude', 'https://claude.ai/new'], ['Gemini', 'https://gemini.google.com/app']];
  $('#myAi').addEventListener('click', () => {
    log.querySelector('.hand')?.remove();
    bubble(`<p class="t">내 AI한테 이어서 물어봐요</p><p>누르면 내 질문과 운세 결과가 복사되고 새 창이 열려요. 거기에 붙여넣기만 하면 끝! 이름과 생일은 빼고 복사해요.</p><div class="go">${APPS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer" data-hand="${n}">복사하고 ${n} 열기</a>`).join('')}</div><p class="done" role="status"></p>`, 'wide hand');
  });
  log.addEventListener('click', e => {
    const a = e.target.closest('[data-hand]'); if (!a || !chart) return; const card = a.closest('.hand'), done = card.querySelector('.done'), text = Ai.handoff(chart, today, turns);
    const manual = () => { done.textContent = '자동 복사가 막혀 있어요. 아래 글을 직접 복사해 주세요.'; if (!card.querySelector('textarea')) { const x = document.createElement('textarea'); x.readOnly = true; x.setAttribute('aria-label', '복사할 글'); x.value = text; card.append(x); } card.querySelector('textarea').select(); down(); };
    try { navigator.clipboard.writeText(text).then(() => { done.textContent = `복사했어요! ${a.dataset.hand}에 붙여넣어 주세요.`; down(); }, manual); } catch (err) { manual(); }
  });
  const stopChip = () => { $('#chips').innerHTML = '<button type="button" data-stop="1">그만 듣기</button>'; $('#chips').hidden = false; };
  function ask(text) {
    text = text.trim(); if (!text) return; const g = gen;
    queue = queue.then(() => { if (g !== gen) return; bubble(esc(text), 'u'); return answer(text, g); }).catch(e => { console.error(e); if (g !== gen) return; bubble('앗, 잠깐 멍때렸어요. 다시 한번 물어봐 줄래요?'); chips(Bot.START); });
  }
  function openChat(text) {
    if (chat.hidden) { chat.hidden = false; $('#fab').hidden = true; $('#fab').setAttribute('aria-expanded', 'true'); $('#fabHint').hidden = true; if (matchMedia('(min-width: 601px)').matches) $('#q').focus({ preventScroll: true }); }
    if (!log.childElementCount) { bubble('안녕하세요, 운세 전용 챗봇 구슬이예요!'); bubble(chart ? '연애, 돈, 일, 날짜, 친구랑 케미까지 물어보세요.' : '생일을 적어주면 바로 봐드릴게요. 예: 1995.05.20'); chips(chart ? Bot.START : ['사주가 뭐야?', '태어난 시간 몰라요', '이거 진짜 맞아?']); }
    status(); notice(); if (text) ask(text); fit();
  }
  function closeChat() { if (chat.hidden) return; chat.hidden = true; $('#fab').hidden = false; $('#fab').setAttribute('aria-expanded', 'false'); $('#fab').focus({ preventScroll: true }); }
  /* 휴대폰 키보드가 올라오면 채팅창을 그 위로 맞춘다 */
  function fit() { const v = visualViewport; if (!v || chat.hidden) return; const up = innerHeight - v.height - v.offsetTop > 80 && innerWidth <= 600; chat.style.bottom = up ? innerHeight - v.height - v.offsetTop + 'px' : ''; chat.style.height = up ? v.height - 8 + 'px' : ''; down(); }
  visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', fit);
  /* 안내 말풍선은 잠깐만. 스크롤하면 바로 비켜준다 */
  setTimeout(() => $('#fabHint').classList.add('bye'), 7000); addEventListener('scroll', () => { if (scrollY > 60) $('#fabHint').classList.add('bye'); }, { passive: true });
  $('#fab').onclick = () => openChat(); $('#chatClose').onclick = closeChat;
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#share').open) closeChat(); });
  $('#ask').addEventListener('submit', e => { e.preventDefault(); if (e.isComposing) return; const v = $('#q').value; $('#q').value = ''; ask(v); });
  $('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.stop) ctl?.abort(); else ask(b.textContent); });

  /* ---------- 조작 ---------- */
  const toForm = f => { if (innerWidth <= 600) closeChat(); if (location.hash === '#result') history.pushState(null, '', '#start'); openForm(f); };
  function act(e) {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (b.id === 'doll') boing(b.firstElementChild, chart.day.s, day.level);
    else if (s.ask !== undefined) openChat(s.ask);
    else if (s.do === 'share') share(); else if (s.do === 'edit') toForm(); else if (s.do === 'time') toForm('#time'); else if (s.do === 'sex') toForm('#sexF');
    else if (s.do === 'wipe') { if (!s.sure) { s.sure = 1; b.textContent = '한 번 더 누르면 지워져요'; return; } profile = chart = day = null; resetChat(); try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch (err) { /* 저장소 없음 */ } $('#entry').reset(); log.innerHTML = ''; $('#chips').innerHTML = ''; closeChat(); toForm(); }
    else if (s.year) { shown = +s.year; month = shown === today.y ? today.m : 1; renderYear(); $(`[data-year="${shown}"]`).focus({ preventScroll: true }); }
    else if (s.month) pickMonth(+s.month);
  }
  $('#result').addEventListener('click', act); log.addEventListener('click', act);

  /* ---------- 시작, 뒤로 가기, 자정 ---------- */
  function route() {
    const card = cardFrom(location.hash); if (card) { history.replaceState(null, '', location.pathname); openForm(); shareCard(card); return; }
    if (location.hash === '#result' && profile) { if ($('#result').hidden) load(false); } else openForm();
  }
  addEventListener('popstate', route); addEventListener('hashchange', () => { if (cardFrom(location.hash)) route(); });
  document.addEventListener('visibilitychange', () => { const t = now(); if (!document.hidden && t.d !== today.d && !$('#result').hidden) load(false); });
  route();
}
