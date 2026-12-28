/* 상담 봇 '구슬이'의 기본 답변. 사주 계산 결과와 정해진 문장으로 대답한다. AI(ai.js)를 못 쓸 때 대신 답한다.
   Bot.reply(질문, 상태) → { say: [말풍선...], card, chips, mood, act } */
const Bot = (() => {
  const S = typeof Saju !== 'undefined' ? Saju : require('./saju.js');
  const TX = typeof T !== 'undefined' ? T : require('./texts.js');
  const F = typeof Fortune !== 'undefined' ? Fortune : require('./fortune.js');
  const { josa } = F, WEEK = '일월화수목금토';

  /* ---------- 질문 읽기 ---------- */
  const TOPIC = [
    ['연애', /연애|사랑|썸|고백|소개팅|미팅|남친|여친|남자친구|여자친구|애인|결혼|데이트|재회|전남|전여|헤어|이별|솔로|짝사랑|좋아하는(사람|애)|연락(올|해|이|할)/],
    ['재물', /돈(?!까스|가스|카츠)|재물|금전|로또|복권|주식|코인|투자|월급|쇼핑|지름|지를|살까|부업|대출|사업|창업|통장|저축|텅장|부자/],
    ['건강', /건강|컨디션|운동|다이어트|피곤|아파|아프|병원|스트레스|몸이|몸은|체력|잠이|불면|헬스/],
    ['일·공부', /직장|회사|이직|퇴사|취업|취직|면접|시험|공부|합격|승진|알바|프로젝트|상사|업무|학업|자격증|수능|일운|직업운|발표|커리어|진로/],
    ['사람', /친구|인간관계|대인|가족|부모|엄마|아빠|동료|모임|싸웠|싸움|화해|손절|사람운/]
  ];
  const topicOf = q => { for (const [f, re] of TOPIC) if (re.test(q)) return f; return null; };
  const at = (t, n) => { const d = new Date(t.y, t.m - 1, t.d + n, 12); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: d.getDay() }; };
  function birthOf(raw) {
    const m = raw.match(/(19\d\d|20\d\d)\s*[.\-\/년]?\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/) || raw.match(/(?<!\d)(19\d\d|20\d\d)(\d\d)(\d\d)(?!\d)/) || raw.match(/(?<!\d)([09]\d)(\d\d)(\d\d)(?!\d)/);
    if (!m) return null; let y = +m[1]; if (y < 100) y += y < 30 ? 2000 : 1900;
    return S.valid(y, +m[2], +m[3]) ? { y, m: +m[2], d: +m[3] } : { bad: true };
  }
  function whenOf(q, t) {
    if (/그저께|그제/.test(q)) return { days: [at(t, -2)], name: '그저께' };
    if (/어제/.test(q)) return { days: [at(t, -1)], name: '어제' };
    if (/내일모레|모레/.test(q)) return { days: [at(t, 2)], name: '모레' };
    if (/글피/.test(q)) return { days: [at(t, 3)], name: '글피' };
    if (/내일/.test(q)) return { days: [at(t, 1)], name: '내일' };
    if (/주말/.test(q)) { const w = at(t, 0).w, s = (w === 0 ? 0 : 6 - w) + (/다음/.test(q) ? 7 : 0); return { days: w === 0 && !/다음/.test(q) ? [at(t, 0)] : [at(t, s), at(t, s + 1)], name: /다음/.test(q) ? '다음 주말' : '이번 주말' }; }
    const monday = -((at(t, 0).w + 6) % 7), wd = q.match(/([월화수목금토일])요일/);
    if (wd) { const i = (WEEK.indexOf(wd[1]) + 6) % 7, next = /다음주/.test(q); let n = monday + i + (next ? 7 : 0); if (n < 0) n += 7; return { days: [at(t, n)], name: (next ? '다음 주 ' : '') + wd[1] + '요일' }; }
    if (/다음주/.test(q)) return { days: [0, 1, 2, 3, 4, 5, 6].map(i => at(t, monday + 7 + i)), name: '다음 주' };
    if (/이번주|일주일/.test(q)) return { days: [0, 1, 2, 3, 4, 5, 6].map(i => at(t, i)), name: '앞으로 일주일' };
    const md = q.match(/(\d{1,2})월(\d{1,2})일/); if (md) { const y = q.match(/(20\d\d)년/); const yy = y ? +y[1] : t.y; if (S.valid(yy, +md[1], +md[2])) return { days: [{ ...at({ y: yy, m: +md[1], d: +md[2] }, 0) }], name: `${md[1]}월 ${md[2]}일` }; return { bad: true }; }
    const mo = /다음달/.test(q) ? { y: t.m === 12 ? t.y + 1 : t.y, m: t.m % 12 + 1 } : /이번달/.test(q) ? { y: t.y, m: t.m } : null;
    if (mo) return { month: mo, name: /다음/.test(q) ? '다음 달' : '이번 달' };
    const ym = q.match(/(?:(20\d\d)년)?(\d{1,2})월/); if (ym && +ym[2] >= 1 && +ym[2] <= 12) { const y = ym[1] ? +ym[1] : /내년/.test(q) ? t.y + 1 : t.y; return { month: { y, m: +ym[2] }, name: `${y === t.y ? '' : y + '년 '}${+ym[2]}월` }; }
    if (/내년|새해/.test(q)) return { year: t.y + 1, name: '내년' };
    if (/작년/.test(q)) return { year: t.y - 1, name: '작년' };
    if (/올해|한해/.test(q)) return { year: t.y, name: '올해' };
    const yy = q.match(/(20\d\d)년/); if (yy) return { year: +yy[1], name: yy[1] + '년' };
    if (/오늘|지금|이따|저녁|점심/.test(q)) return { days: [at(t, 0)], name: '오늘' };
    return null;
  }

  /* ---------- 어려운 말 풀이 ---------- */
  const WORD = [
    [/일간|일주/, '일간은 태어난 날의 글자예요. 사주에서 "나"를 뜻해서, 이 앱의 캐릭터가 바로 일간이에요.'],
    [/대운/, '대운은 10년마다 바뀌는 인생의 큰 배경이에요. 날씨로 치면 하루 날씨가 아니라 계절 같은 거예요.'],
    [/용신|신강|신약/, '용신이나 신강·신약은 내 사주의 균형을 따지는 개념이에요. 보는 사람마다 기준이 달라서 이 앱에서는 일부러 계산하지 않아요.'],
    [/오행/, '오행은 나무, 불, 흙, 쇠, 물 다섯 가지 재료예요. 사주는 이 재료가 얼마나 섞였는지로 성격을 봐요.'],
    [/삼재/, '삼재는 태어난 띠로 따지는 3년짜리 조심 기간이에요. 이 앱은 하루하루의 기운을 보는 방식이라 삼재는 따로 안 봐요.'],
    [/절기|입춘/, '절기는 태양의 위치로 나눈 달력이에요. 사주에서는 1월 1일이 아니라 입춘(2월 4일쯤)에 해가 바뀌어요.'],
    [/십성|비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인/, '십성은 "그 글자가 나한테 어떤 사이인지"를 열 가지로 나눈 거예요. 친구 같은지, 돈 같은지, 선생님 같은지요.'],
    [/천간|지지|팔자|여덟글자/, '태어난 연, 월, 일, 시를 각각 두 글자로 바꾸면 여덟 글자가 돼요. 위 글자가 천간, 아래 글자가 지지예요.'],
    [/사주(가|란|는|이)?(뭐|무엇|뭔)/, '사주는 태어난 연, 월, 일, 시를 여덟 글자로 바꿔서 성격과 흐름을 읽는 거예요. 오래된 MBTI라고 생각하면 쉬워요.']
  ];

  const START = ['오늘 연애운', '이번 주 언제가 좋아?', '내 성격 알려줘', '친구랑 케미'];
  const verdict = l => [['살살 가는 게 좋아요.', '힘 좀 빼고 가요.', '무리하지 않는 게 이득이에요.'], ['무난해요. 하던 대로 하면 돼요.', '나쁘지 않아요. 평소 페이스로 가요.', '잔잔하게 흘러가요.'], ['오, 흐름 좋아요!', '이건 꽤 괜찮아요!', '기운이 붙었어요!']][l];
  const say = (list, key) => list[F.hash(key) % list.length];
  const dName = (d, t) => { const n = Math.round((Date.UTC(d.y, d.m - 1, d.d) - Date.UTC(t.y, t.m - 1, t.d)) / 864e5); return n === 0 ? '오늘' : n === 1 ? '내일' : `${d.m}월 ${d.d}일(${WEEK[at(d, 0).w]})`; };
  const val = (x, f) => f ? x.fields[f].v : x.total;
  const NAME = f => f ? TX.label[f] : '전체 운';

  function caution(q, f) {
    if (/주식|코인|투자|로또|복권|대출|창업|사업/.test(q)) return '참, 투자나 대출 같은 큰돈 결정은 운세로 하면 안 돼요. 저는 분위기만 봐드려요!';
    if (/아파|아프|병원|불면/.test(q)) return '몸이 진짜 안 좋다면 운세 말고 병원이 먼저예요.';
    return null;
  }

  function reply(raw, st) {
    const text = String(raw).slice(0, 200).trim(), q = text.replace(/\s+/g, '').toLowerCase(), { chart: c, today: t, last = {} } = st, me = c && TX.type[c.day.s];
    const out = (say_, x = {}) => ({ say: [].concat(say_).filter(Boolean), chips: START, mood: 1, ...x });
    if (!q) return out('궁금한 걸 편하게 적어주세요!');

    /* 1. 운세보다 사람이 먼저인 질문 */
    if (/죽고싶|자살|자해|살기싫|살고싶지|사라지고싶|죽어버/.test(q)) return out(['그 말을 꺼내기까지 많이 힘들었을 것 같아요. 지금은 운세보다 사람 목소리가 더 필요한 순간이에요.', '자살예방 상담전화 109는 24시간 열려 있어요. 지금 위험하다면 119로 바로 연락해주세요. 가까운 사람에게 "나 지금 힘들어" 한마디만 보내도 괜찮아요.'], { mood: 0, chips: [], last: {}, urgent: true });
    if (/언제죽|몇살까지|수명|단명/.test(q)) return out('수명은 사주로 알 수 없고, 저도 말하지 않아요. 대신 오늘을 잘 보내는 법은 알려줄 수 있어요.', { chips: ['오늘 건강운', '오늘의 치트키'] });

    /* 2. 앱 사용법 */
    if (/사람이야|사람이에요|진짜사람|상담원이야|ai야|ai에요|ai예요|인공지능|챗봇|로봇|누구야|누구세요|이름이뭐|정체/.test(q)) return out('저는 운세 전용 챗봇 구슬이예요. 사람은 아니에요! 지금은 정해진 답변으로 말하는 중이라 엉뚱한 질문엔 버벅일 수 있어요.', { mood: 3 });
    if (/음력/.test(q)) return out('지금은 양력 생일만 볼 수 있어요. 음력 생일이라면 양력으로 바꿔서 넣어주세요.');
    if (/(시간|시)(을|를|은|이)?(몰라|모르|모름)/.test(q)) return out('태어난 시간은 몰라도 괜찮아요! 오늘 운세랑 올해 운세는 생일만으로 나오고, 시간을 알면 사주 글자 두 개가 더 채워져요.');
    if (/개인정보|저장(돼|되|하|은)|서버|유출|기록(을|이)?(지|삭)/.test(q)) return out('입력한 생일은 이 브라우저에만 저장돼요. AI로 답할 때는 질문과 운세 결과가 Claude로 전달되고, 이름과 내 생일은 빼고 보내요. 이 화면의 대화는 새로고침하면 사라져요. 지우고 싶으면 맨 아래 "내 정보 지우기"를 누르면 돼요.');
    if (/이미지|공유|자랑|캡처/.test(q)) return out('맨 위 "자랑하기" 버튼을 누르면 운세 카드가 이미지로 만들어져요.', c ? { act: 'share' } : {});
    if (/생일(바꾸|수정|다시)|다시입력|다른사람(운세|걸로)/.test(q)) return out('생일을 바꾸려면 아래 버튼을 눌러주세요.', { act: 'edit', chips: [] });
    if (/(맞아|맞나|믿어|믿을|정확|과학|진짜야|사기|구라|거짓|안맞)/.test(q) && !topicOf(q) && !/궁합|케미|잘맞|안맞는(사람|타입)/.test(q)) return out(['솔직히 말하면, 사주가 미래를 맞힌다는 과학적 근거는 없어요.', '대신 하루를 가볍게 시작하는 재미로는 최고예요. 좋은 말은 챙기고 안 좋은 말은 흘려보내기!'], { mood: 3 });

    /* 3. 인사와 잡담 */
    if (/^(안녕|하이|헬로|ㅎㅇ|hi|hello|반가)/.test(q)) return out(c ? `안녕하세요! ${josa(me.full, '이', '가')} 오셨네요. 뭐가 궁금해요?` : '안녕하세요, 구슬이예요! 생년월일을 알려주면 바로 봐드릴게요. 예: 1995.05.20', { mood: 2 });
    if (/고마워|고맙|감사|땡큐|최고|짱/.test(q)) return out('헤헤, 도움이 됐다니 좋아요. 또 궁금하면 불러주세요!', { mood: 3 });
    if (/바보|멍청|꺼져|쓸모없|짜증나네|못하네/.test(q)) return out('앗, 제가 아직 배울 게 많아요. 질문을 조금 바꿔주면 다시 해볼게요.', { mood: 0 });
    if (/^(잘가|바이|안녕히|ㅂㅂ|bye|그만)/.test(q)) return out('좋은 하루 보내요! 저는 여기 둥둥 떠 있을게요.', { mood: 3, chips: [] });

    if (/우울|힘들어|힘들다|외로|불안|속상|슬퍼|슬프|눈물|지쳤/.test(q) && !topicOf(q)) return out(['에고, 오늘 마음이 무거웠겠어요. 말해줘서 고마워요.', '지금은 큰 결정 말고 따뜻한 거 하나 먹고 일찍 누워요. 계속 힘들면 믿을 만한 사람한테 꼭 얘기하기!'], { mood: 0, chips: ['오늘의 치트키', '내일 어때?'] });

    /* 4. 생일이 들어온 질문 */
    const b = birthOf(text);
    const futureYear = b && !b.bad && (b.y * 1e4 + b.m * 100 + b.d > t.y * 1e4 + t.m * 100 + t.d);
    if (b?.bad) return out('달력에 없는 날짜 같아요. 1995.05.20처럼 다시 적어주세요.', { mood: 0, chips: [], last });
    if (b && !futureYear && !(b.y === t.y)) {
      if (!c) return out('생일 받았어요! 바로 봐드릴게요.', { act: 'birth', birth: b, mood: 2, chips: [] });
      const o = S.chart(b.y, b.m, b.d), k = F.chem(c, o), ot = TX.type[o.day.s];
      return out([`그분은 ${ot.full}이네요! ${ot.one}`.replace(ot.full + '이네요', josa(ot.full, '이네요', '네요')), k.text], { card: { type: 'chem', a: c.day.s, b: o.day.s, v: k.v, title: k.title }, mood: k.level + 1 > 2 ? 2 : k.level, last: { topic: '케미' }, chips: ['다른 사람이랑 케미', '오늘 연애운', '나랑 찰떡인 타입'] });
    }
    for (const [re, ans] of WORD) if (re.test(q) && /뭐|무엇|뭔|뜻|설명|알려|의미|\?|궁금|이란|^.{1,6}$/.test(q) && !/(내|나의)대운/.test(q)) return out(ans, { chips: ['오행이 뭐야?', '대운이 뭐야?', '내 성격 알려줘'] });

    if (!c) return out(['그건 생일을 알아야 봐드릴 수 있어요.', '양력 생년월일을 여기에 바로 적어주세요. 예: 1995.05.20'], { chips: ['태어난 시간 몰라요', '이거 진짜 맞아?', '사주가 뭐야?'] });

    /* 5. 나에 대한 질문 */
    if (/찰떡|잘맞는(사람|타입|캐릭)|안맞는(사람|타입|캐릭)|이상형/.test(q)) { const x = F.best(c.day.s), y = F.tense(c.day.s); return out(`찰떡은 ${TX.type[x].full}, 긴장감 도는 상대는 ${josa(TX.type[y].full, '이에요', '예요')}. 실제 사람이랑 보고 싶으면 그분 생일을 적어주세요!`, { card: { type: 'pair', a: x, b: y }, mood: 2, last: { topic: '케미' }, chips: ['친구랑 케미', '내 성격 알려줘'] }); }
    if (/궁합|케미|랑잘맞|이랑맞|다른사람이랑/.test(q)) return out('상대방 생일을 적어주면 둘의 케미를 바로 봐드려요. 예: 1996.03.14', { mood: 2, last: { topic: '케미' }, chips: ['나랑 찰떡인 타입'] });
    if (/성격|나는어떤|내가어떤|장점|단점|캐릭터|타입|나에대해|나알려/.test(q)) return out([`${josa(me.full, '이에요', '예요')}! ${me.one}`, `좋은 점은 ${josa(me.good, '', '')}, 조심할 점은 ${me.bad}. 딱 내 얘기 같나요?`], { card: { type: 'me', a: c.day.s, tag: me.tag }, mood: 2, chips: ['나한테 맞는 일', '나랑 찰떡인 타입', '내 연애 스타일'] });
    const R = F.read(c);
    if (/적성|맞는일|맞는직업|어울리는(일|직업)|무슨일을|직업추천/.test(q)) return out([`나한테 맞는 건 "${R[3].short}"!`, R[3].more], { mood: 2, chips: ['오늘 일·공부운', '이직하기 좋은 달', '내 성격 알려줘'], last: { topic: '일·공부' } });
    if (/연애스타일|연애타입|연애성향/.test(q)) return out([`연애할 때 나는 "${R[0].short}".`, R[0].more], { mood: 2, chips: ['오늘 연애운', '나랑 찰떡인 타입'], last: { topic: '연애' } });
    if (/재물복|부자(될|되)|돈복/.test(q)) return out([`내 돈 스타일은 "${R[1].short}".`, R[1].more], { mood: 2, chips: ['오늘 재물운', '돈 들어오는 달'], last: { topic: '재물' } });
    if (/부족한|모자란|많은기운|기운(이|은)?(뭐|어)/.test(q)) { const mx = c.count.indexOf(Math.max(...c.count)), mn = c.count.indexOf(Math.min(...c.count)); return out([`제일 많은 재료는 ${TX.element[mx]}, 제일 적은 재료는 ${josa(TX.element[mn], '이에요', '예요')}.`, `${R[2].more} 추천은 "${R[2].short}"!`], { chips: ['오늘의 치트키', '오행이 뭐야?'] }); }
    if (/대운|인생|전성기|내미래|앞으로(의)?(나|인생|10년)/.test(q)) {
      if (!c.luck) return out('10년짜리 큰 흐름은 성별까지 알아야 계산돼요. 아래 버튼으로 성별을 넣어주세요.', { act: 'edit', chips: [] });
      const age = t.y - c.birth.y - (t.m * 100 + t.d < c.birth.m * 100 + c.birth.d ? 1 : 0), i = c.luck.list.reduce((a, x, k) => age >= x.age ? k : a, -1), now = c.luck.list[i], nx = c.luck.list[i + 1], nm = x => TX.luck[S.sipsin(c.day.s, x.s)];
      return out([now ? `지금은 "${nm(now)}" 시기예요. 만 ${now.age}세부터 10년 동안의 배경이에요.` : '아직 첫 번째 큰 흐름이 시작되기 전이에요.', nx && `만 ${nx.age}세부터는 "${nm(nx)}" 시기로 넘어가요.`], { chips: ['내년 운세', '대운이 뭐야?'] });
    }

    const W = whenOf(q, t); let f = topicOf(q);
    if (W?.bad) return out('달력에 없는 날짜 같아요. 다시 한번 적어줄래요?', { mood: 0 });
    if (/색|컬러|뭐먹|뭘먹|먹을까|먹고싶|음식|메뉴|밥|치트키|행운|럭키/.test(q)) { const d = W?.days?.[0] || at(t, 0), x = F.day(c, d.y, d.m, d.d).boost; return out(`${W?.name || '오늘'}의 치트키! 색은 ${x.color}, 음식은 ${x.food}, 행동은 "${x.act}".`, { mood: 2, chips: ['내일 치트키', '오늘 연애운', '왜 그게 나한테 좋아?'], last: { topic: '치트키', el: x.el } }); }

    /* 왜? 앞에서 한 말의 이유를 쉬운 말로 */
    if (/^왜|이유|근거|어떻게(나온|계산)|점수(가|는)?(뭐|왜|어떻게)|왜그/.test(q)) {
      if (last.topic === '치트키') return out(`내 사주에서 제일 적은 재료가 ${josa(TX.element[last.el], '이라서', '라서')}, 그걸 채워주는 색과 음식을 골랐어요.`);
      const d = F.day(c, t.y, t.m, t.d), w = { 육합: '서로 끌어당기는 사이라 점수가 올라갔어요', 삼합: '한 팀이라 점수가 올라갔어요', 같음: '같은 글자라 조금 올라갔어요', 없음: '서로 영향이 거의 없어요', 충: '정면으로 부딪히는 사이라 점수가 내려갔어요', 형: '까칠하게 스치는 사이라 점수가 내려갔어요', 해: '살짝 어긋난 사이라 점수가 내려갔어요' };
      const seat = { 연애: c.day, 건강: c.day, 재물: c.month, '일·공부': c.month, 사람: c.year }[last.topic] || c.day, rel = S.relation(d.p.b, seat.b);
      return out([`날마다 글자가 있는데, 오늘 글자는 ${josa(d.p.name, '이에요', '예요')}. 이게 내 글자 ${josa(S.BRANCHES[seat.b], '이랑', '랑')} ${w[rel]}.`, '글자끼리의 사이는 전통 규칙이고, 몇 점을 줄지는 이 앱이 정했어요. 그래서 점수는 재미로만!'], { chips: ['내일은?', '사주가 뭐야?', '이거 진짜 맞아?'], last });
    }

    /* 앞 질문에 이어서 묻기: "내일은?", "연애는?" */
    if (!f && W && TX.fields.includes(last.topic) && q.length <= 9) f = last.topic;
    const warn = caution(q, f), ends = x => ({ last: { topic: f, w: x }, chips: [x === '내일' ? '이번 주 언제가 좋아?' : '내일은?', '왜?', f === '연애' ? '친구랑 케미' : '오늘 연애운'] });
    const long = /결혼|취업|취직|이직|이사|퇴사|창업|합격|부자|애인|남친|여친|좋은달|무슨달|들어오는달|몇월/;

    /* 언제가 좋아? */
    if (/언제|좋은날|좋은달|무슨요일|몇월|날잡|날짜추천|들어오는달/.test(q)) {
      if (long.test(q) && !W?.days) {
        const ms = Array.from({ length: 12 }, (_, i) => { const m = t.m + i; return F.month(c, t.y + Math.floor((m - 1) / 12), (m - 1) % 12 + 1); }).sort((a, b) => val(b, f) - val(a, f)).slice(0, 2).sort((a, b) => a.y - b.y || a.m - b.m);
        return out([`앞으로 1년 중에는 ${ms.map(m => (m.y === t.y ? '' : m.y + '년 ') + m.m + '월').join('이랑 ')}이 ${NAME(f)} 흐름이 제일 좋아요.`, /결혼|합격|취업|취직/.test(q) ? '그때 꼭 된다는 뜻은 아니에요. 움직이기 좋은 때라고 생각해주세요!' : '준비는 지금부터 슬슬!', warn], { mood: 2, card: { type: 'rank', title: NAME(f), rows: ms.map(m => [`${m.y}년 ${m.m}월`, val(m, f)]) }, ...ends('달') });
      }
      const pool = (W?.days?.length > 1 ? W.days : Array.from({ length: W?.month ? 0 : 14 }, (_, i) => at(t, i))), src = pool.length ? pool : Array.from({ length: new Date(W.month.y, W.month.m, 0).getDate() }, (_, i) => at({ y: W.month.y, m: W.month.m, d: 1 }, i));
      const top = src.map(d => ({ d, x: F.day(c, d.y, d.m, d.d) })).sort((a, b) => val(b.x, f) - val(a.x, f)).slice(0, 3);
      return out([`${W?.name || '앞으로 2주'} 중에는 ${josa(dName(top[0].d, t), '이', '가').replace(')가', ')이')} 제일 좋아요!`, warn], { mood: 2, card: { type: 'rank', title: NAME(f), rows: top.map(z => [dName(z.d, t), val(z.x, f)]) }, ...ends('주') });
    }
    if (W?.year) { const y = F.year(c, W.year), g = f && y.list.find(x => x.f === f); return out([g ? `${W.name} ${NAME(f)}은 "${g.punch}".`.replace('인간관계은', '인간관계는') : `${josa(W.name, '은', '는')} "${y.title}". ${josa(y.body, '예요', '예요').replace(/해예요$/, '해예요.')}`, `제일 좋은 달은 ${y.best.m}월, 살살 갈 달은 ${y.worst.m}월이에요.`, warn], { mood: Math.max(1, g ? g.level : y.level), card: { type: 'score', f, v: g ? g.v : y.total, title: `${W.year}년 ${NAME(f)}` }, ...ends('해') }); }
    if (W?.month) { const m = F.month(c, W.month.y, W.month.m), v = val(m, f); return out([`${W.name}은 "${m.title}"이에요. ${say(verdict(F.level(v)), q)}`, warn], { mood: F.level(v), card: { type: 'score', f, v, title: `${W.name} ${NAME(f)}` }, ...ends('달') }); }

    /* 할까 말까 */
    const should = /할까|해도(돼|될|되|괜찮)|갈까|가도|살까|사도(돼|될)|말까|볼까|지를까|될까|좋을까|괜찮을까/.test(q);
    if (should || f || W || /운세|어때|어떨|어떤날|봐줘|여행|이사|약속|외출/.test(q)) {
      const days = W?.days || [at(t, 0)], xs = days.map(d => F.day(c, d.y, d.m, d.d));
      if (days.length > 2) { const s = days.map((d, i) => [dName(d, t), val(xs[i], f)]).sort((a, b) => b[1] - a[1]); return out([`${W.name} ${NAME(f)}, 제일 좋은 날은 ${s[0][0]}! 살살 갈 날은 ${josa(s[s.length - 1][0], '이에요', '예요').replace(')예요', ')이에요')}.`, warn], { mood: 2, card: { type: 'rank', title: NAME(f), rows: [s[0], s[1], s[s.length - 1]] }, ...ends('주') }); }
      if (days.length === 2) return out([`${W.name} 중에는 ${val(xs[0], f) >= val(xs[1], f) ? '토요일' : '일요일'}이 더 좋아요.`, warn], { mood: 2, card: { type: 'rank', title: NAME(f), rows: days.map((d, i) => [dName(d, t), val(xs[i], f)]) }, ...ends('주') });
      const x = xs[0], n = W?.name || '오늘', g = f && x.list.find(z => z.f === f), v = val(x, f), l = F.level(v), card = { type: 'score', f, v, title: `${n} ${NAME(f)}` };
      if (should) {
        const alt = Array.from({ length: 7 }, (_, i) => at(days[0], i + 1)).map(d => ({ d, v: val(F.day(c, d.y, d.m, d.d), f) })).sort((a, b) => b.v - a.v)[0];
        const go = [`${n}은 조금 아껴두는 쪽! 기운이 살짝 약해요.`, `나쁘지 않아요. 마음이 이미 기울었다면 해도 괜찮은 날이에요.`, `${n}이라면 고! 흐름이 받쳐줘요.`][l].replace('어제은', '어제는').replace('모레은', '모레는').replace('글피은', '글피는').replace('그저께은', '그저께는').replace(/(어제|모레|글피|그저께)이라면/, '$1라면');
        return out([go, l < 2 && alt.v > v + 5 ? `일주일 안에는 ${josa(dName(alt.d, t), '이', '가').replace(')가', ')이')} 더 좋아요(${alt.v}점).` : g?.tip, warn || '마지막 결정은 내 마음이 하는 거 알죠?'], { mood: l, card, ...ends(n) });
      }
      return out(g ? [/싸웠|피곤|헤어|이별|스트레스|아파|아프/.test(q) ? '에고, 고생이 많아요.' : null, `"${g.punch}" ${say(verdict(l), q + v)}`, g.more, warn || g.tip] : [`"${x.title}" ${x.body}`, `제일 좋은 건 ${TX.label[[...x.list].sort((a, b) => b.v - a.v)[0].f]}, 살살 갈 건 ${josa(TX.label[[...x.list].sort((a, b) => a.v - b.v)[0].f], '이에요', '예요')}.`], { mood: l, card, ...ends(n) });
    }
    if (/심심|놀아|재밌는|ㅋㅋ|ㅎㅎ/.test(q)) return out('심심하면 친구 생일 하나 적어봐요. 둘이 얼마나 잘 맞는지 바로 나와요!', { mood: 3, last: { topic: '케미' } });
    if (/^(응|네|넵|예|ㅇㅇ|그래|오|와|헐|대박|진짜|아니|ㄴㄴ|노)/.test(q)) return out('더 궁금한 거 있으면 골라보세요!', { mood: 3 });
    return out(['음, 그건 제가 잘 모르는 얘기예요.', '연애, 돈, 건강, 일, 사람에 대해서나 "내일 어때?"처럼 날짜로 물어보면 잘 대답할 수 있어요.'], { mood: 0, miss: true });
  }
  return { reply, START, birthOf, whenOf };
})();
if (typeof module !== 'undefined') module.exports = Bot;
