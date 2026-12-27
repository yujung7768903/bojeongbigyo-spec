// 화면 정의서의 가짜 동작. 서버 없이 입력값을 sessionStorage 에 두고 화면만 넘긴다.
const [, id, sfx = ''] = location.pathname.match(/([A-Za-z]+?)(Mobile)?\.html$/);
if (top === self && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) location.replace(`../#${sfx ? 'mobile' : 'web'}:${id}`); // 공개 주소에서 화면만 열면 실제 사이트로 보일 수 있어 정의서로 보낸다
const query = new URLSearchParams(location.search), STATIC = query.has('static');
const S = STATIC ? {} : JSON.parse(sessionStorage.proto ?? '{}');
const save = () => { if (!STATIC) sessionStorage.proto = JSON.stringify(S); };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LEVELS = ['확실하게', '조금 확실하게', '적당히', '조금 자연스럽게', '자연스럽게'];
const REDO = ['더 확실하게', '지금이 좋아요', '더 자연스럽게'];
const TEL = '010-1234-5678', CODE = '123456';
const mask = t => t.replace(/^(\d{3})-?\d+-?(\d{4})$/, '$1-****-$2');
const go = (to, q = '') => { save(); location.href = `${to}${sfx}.html${q}`; };
const root = $('x-dc > div');
document.documentElement.classList.toggle('static', STATIC);
const tell = screen => { try { parent.specScreen?.(screen); } catch {} };

function toast(text) {
  $('.toast')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', role: 'status', textContent: text });
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}
function wait(text, then) {
  document.body.append(Object.assign(document.createElement('div'), { className: 'wait-cover', role: 'status', textContent: text }));
  setTimeout(then, 900);
}
const fromScreen = async (name, sel) => {
  const doc = new DOMParser().parseFromString(await (await fetch(`${name}${sfx}.html`)).text(), 'text/html');
  return document.adoptNode($(sel, doc));
};

// 로그인
async function showMenu() {
  const a = $('header a[href="#login"]');
  if (a) a.replaceWith(await fromScreen('MyPage', 'header .menu'));
}
function login() {
  S.login = true;
  S.tel ??= TEL;
  save();
  wait('로그인하고 있어요', async () => {
    if (!/^(Pick|Req(Photo|Style|Contact|Check))$/.test(id)) return go('MyPage');
    $('.wait-cover').remove(); closeLogin(); await showMenu(); toast('로그인됐어요'); // 요청을 쓰던 중이면 그 화면에 남는다
  });
}
function closeLogin() { $('.sheet.login')?.remove(); document.documentElement.classList.remove('lock'); tell(id); }
async function openLogin() {
  if ($('.sheet.login')) return;
  const sheet = id === 'ReqDone' ? $('.sheet').cloneNode(true) : await fromScreen('ReqDone', '.sheet');
  sheet.classList.add('open', 'login');
  root.append(sheet);
  document.documentElement.classList.add('lock');
  tell('ReqLogin');
  sheet.addEventListener('click', e => {
    const hit = e.target.closest('a, label, button');
    if (e.target === sheet || hit?.matches('label')) { e.preventDefault(); return closeLogin(); }
    if (hit?.matches('a')) {
      e.preventDefault(); e.stopPropagation();
      hit.textContent.includes('카카오') ? login() : phoneLogin(sheet, hit);
    }
  }, true);
}
// 샘플 받는 방법: 블라인드 또는 업체 선택
async function openStart() {
  if ($('.s-start')) return;
  const sheet = await fromScreen('Start', '.s-start'), pick = $('#pick', sheet);
  pick.checked = S.mode === 'pick';
  root.append(sheet);
  document.documentElement.classList.add('lock');
  tell('Start');
  sheet.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a) { e.preventDefault(); e.stopPropagation(); }
    if (e.target === sheet || a?.getAttribute('aria-label') === '닫기') { sheet.remove(); document.documentElement.classList.remove('lock'); return tell(id); }
    if (!a) return;
    for (const k of ['up', 'req', 'verified', 'agree1', 'agree2', 'paid', 'back', 'five']) delete S[k]; // 새 요청
    S.mode = pick.checked ? 'pick' : 'blind';
    go(pick.checked ? 'Pick' : 'ReqPhoto');
  }, true);
}
function phoneLogin(sheet, second) {
  const kakao = second.previousElementSibling, field = (label, value) => {
    const i = document.createElement('input');
    i.setAttribute('aria-label', label); i.placeholder = label; i.value = value; i.inputMode = 'numeric';
    i.style.cssText = 'width:100%;height:52px;padding:0 14px;border:1px solid #DAD9D5;border-radius:12px;font-size:16px;color:#1E1B17';
    return i;
  };
  const tel = field('휴대폰 번호', S.tel ?? ''), button = document.createElement('button');
  button.type = 'button'; button.style.cssText = kakao.style.cssText + ';background:#E9467C;color:#fff;cursor:pointer'; button.textContent = '인증번호 받기';
  kakao.replaceWith(tel); second.replaceWith(button);
  tel.focus();
  button.onclick = () => {
    tel.value ||= TEL;
    button.before(field('인증번호 6자리', CODE));
    button.textContent = '로그인';
    toast(`가짜 인증번호 ${CODE}를 넣어 두었어요`);
    button.onclick = () => { S.tel = hyphen(tel.value); login(); };
  };
}

// 요청서 표
const row = (dl, name) => $$('div', dl).find(d => $('dt', d)?.textContent === name);
function setRow(dl, name, strong, text) {
  let r = row(dl, name);
  if (!r) { r = dl.lastElementChild.cloneNode(true); $('dt', r).textContent = name; dl.append(r); }
  const dd = $('dd', r);
  dd.replaceChildren();
  if (strong) { const b = document.createElement('strong'); b.style.cssText = 'display:block;font-weight:700'; b.textContent = strong; dd.append(b); }
  dd.append(text || (strong ? '' : '없음'));
}
function fillRequest(dl, q = S.req) {
  if (q) {
    setRow(dl, '피부', LEVELS[q.skin - 1], q.skinT);
    setRow(dl, '몸매', LEVELS[q.body - 1], q.bodyT);
    setRow(dl, '해주세요', '', q.want);
    setRow(dl, '하지 말아주세요', '', q.dont);
  }
  if (S.tel && row(dl, '휴대폰 번호')) setRow(dl, '휴대폰 번호', '', mask(S.tel));
  if (q === S.req && row(dl, '받을 샘플')) S.mode === 'pick' && S.picks?.length ? setRow(dl, '받을 샘플', `${S.picks.length}개 업체`, S.picks.join(', ')) : setRow(dl, '받을 샘플', '', `블라인드 ${S.five ? 5 : 3}개 업체`);
}
const many = () => (S.mode === 'pick' ? (S.picks?.length ?? 0) > 3 : !!S.five); // 2,900원 요금
const count = () => (S.mode === 'pick' && S.picks?.length) || (S.five ? 5 : 3);
function bill() { // 하단 금액과 내역
  $('main').classList.toggle('four', many());
  $('details div .p3 > span').textContent = `${count()}개 업체 샘플받기`;
}
const level = g => +($(`input[name=${g}]:checked`)?.id.slice(-1) ?? $(`[data-g=${g}]`)?.dataset.d ?? 3);
const readRequest = ids => { const v = ids.map(i => $('#' + i).value.trim()); return { skin: level('skin'), body: level('body'), skinT: v[0], bodyT: v[1], want: v[2], dont: v[3] }; };
function writeRequest(q, ids) {
  $(`#skin${q.skin}`).checked = true;
  $(`#body${q.body}`).checked = true;
  [q.skinT, q.bodyT, q.want, q.dont].forEach((v, i) => { $('#' + ids[i]).value = v; });
}

// 휴대폰 인증
const hyphen = v => v.replace(/\D/g, '').slice(0, 11).replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
let timer;
function phoneAuth() {
  const tel = $('#tel'), send = $('#send'), label = send.closest('label'), otp = $('#otp'), box = otp.closest('.code');
  const left = $(':scope > span', box);
  const done = () => { clearInterval(timer); send.checked = false; send.disabled = true; $('.send span', label).textContent = '인증 완료'; label.style.pointerEvents = 'none'; label.style.opacity = .6; tel.readOnly = true; };
  tel.oninput = () => { tel.value = hyphen(tel.value); S.verified = false; };
  send.onchange = () => {
    if (!send.checked) { send.checked = true; toast('인증번호를 다시 보냈어요'); }
    tel.value ||= TEL;
    let s = 180;
    const tick = () => { left.textContent = `남은 시간 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s-- <= 0) clearInterval(timer); };
    clearInterval(timer); tick(); timer = setInterval(tick, 1000);
    setTimeout(() => { otp.value = CODE; toast(`가짜 인증번호 ${CODE}를 넣어 두었어요`); }, 500);
  };
  $('button', box).onclick = () => {
    if (!otp.value) return toast('인증번호를 넣어 주세요');
    S.tel = tel.value; S.verified = true; save(); done(); toast('인증됐어요');
  };
  return done;
}

const STYLE = ['skin-t', 'body-t', 'do', 'dont'], EDIT = ['e1', 'e2', 'e3', 'e4'];
const POPUPS = { edit: 'ReqEdit', t1: 'ReqTerm1', t2: 'ReqTerm2', t3: 'ReqTerm3' };
const leave = {}; // 링크를 따라가기 전에 할 일. false 를 돌려주면 멈춘다

const setup = {
  ReqPhoto() {
    bill();
    leave.Home = () => { S.mode === 'pick' ? go('Pick') : go('Home', '?open=start'); return false; };
    $('#up').checked = !!S.up;
    $('#up').onchange = e => {
      if (S.up) { e.target.checked = true; return toast('사진 선택창이 열려요'); } // 사진 바꾸기
      S.up = true; save();
    };
  },
  ReqStyle() {
    bill();
    if (S.req) writeRequest(S.req, STYLE);
    root.addEventListener('input', () => { S.req = readRequest(STYLE); save(); });
    leave.ReqContact = () => { S.req = readRequest(STYLE); };
  },
  ReqContact() {
    const done = phoneAuth();
    if (S.tel) $('#tel').value = S.tel;
    if (S.verified) done();
    const five = $('#five'), show = () => { bill(); $$('.foot a span').forEach(e => { e.textContent = `${count()}개 업체 샘플받기`; }); };
    five.checked = S.mode !== 'pick' && !!S.five;
    five.onchange = () => { S.five = five.checked; save(); show(); };
    if (S.mode === 'pick') $('.extra').style.display = 'none'; // 업체 수를 이미 골랐다
    show();
    leave.ReqCheck = () => { if (!S.verified) { toast('휴대폰 번호를 먼저 인증해 주세요'); $('#tel').focus(); return false; } };
  },
  Pick() {
    const box = $$('.v'), picked = () => box.filter(v => v.checked).map(v => v.value);
    const full = () => toast('최대 5곳까지 고를 수 있어요');
    for (const v of box) { v.checked = !!S.picks?.includes(v.value); v.onchange = () => { if (picked().length > 5) { v.checked = false; full(); } }; }
    for (const l of $$('.vli')) l.onclick = e => { if (e.target === l) full(); }; // 5곳을 고르면 나머지 줄은 눌리지 않는다
    $('.foot a').onclick = () => { S.picks = picked(); S.mode = 'pick'; };
    leave.ReqPhoto = () => { if (!S.back) return; delete S.back; go('ReqCheck'); return false; };
    leave.Home = () => { if (!S.back) go('Home', '?open=start'); else { delete S.back; go('ReqCheck'); } return false; };
  },
  ReqCheck() {
    const dl = $('main dl'), five = $('#five');
    phoneAuth();
    five.checked = many();
    if (S.mode === 'pick' && S.picks?.length) { // 업체 추가 옵션 대신 고른 업체를 보여준다
      const card = five.closest('label'), a = document.createElement('a'), names = document.createElement('span');
      card.style.display = 'none'; card.parentElement.querySelector('h2').textContent = `고른 업체 ${S.picks.length}곳`;
      names.textContent = S.picks.join(', '); names.style.cssText = 'font-size:15px;line-height:1.55;word-break:keep-all';
      a.href = `Pick${sfx}.html`; a.textContent = '바꾸기'; a.style.cssText = 'align-self:flex-start;font-size:15px;font-weight:600;color:#625F5B;text-underline-offset:3px;padding:10px 0;margin:-10px 0';
      card.after(names, a);
      leave.Pick = () => { S.req = readRequest(EDIT); S.back = 'ReqCheck'; };
      $$('.p3 > span:first-child').forEach(e => { if (e.textContent === '3개 업체 샘플받기') e.textContent = `${S.picks.length > 3 ? 3 : S.picks.length}개 업체 샘플받기`; });
    }
    if (S.req) writeRequest(S.req, EDIT);
    fillRequest(dl);
    for (const [k, key] of [['a1', 'agree1'], ['a2', 'agree2'], ['a3', 'news']]) { $('#' + k).checked = !!S[key]; $('#' + k).onchange = e => { S[key] = e.target.checked; save(); }; }
    let before;
    for (const [k, screen] of Object.entries(POPUPS)) $('#' + k).onchange = e => {
      const on = e.target.checked;
      document.documentElement.classList.toggle('lock', on);
      tell(on ? screen : id);
      if (k === 'edit' && on) before = { req: readRequest(EDIT), five: five.checked };
    };
    for (const l of $$('label[for=edit]')) l.addEventListener('click', e => {
      if (l.getAttribute('aria-label') === '닫기') { writeRequest(before.req, EDIT); five.checked = before.five; $('#tel').value = ''; return; } // 고친 내용을 버린다
      if ($('#tel').value && $('#tel').value !== S.tel) { e.preventDefault(); return toast('바뀐 번호를 먼저 인증해 주세요'); }
      S.req = readRequest(EDIT); if (S.mode !== 'pick') S.five = five.checked; save(); fillRequest(dl);
    });
    leave.ReqDone = () => { S.paid = true; S.up = false; save(); wait('결제하고 있어요', () => go('ReqDone')); return false; };
  },
  ReqDone() {
    fillRequest($('main dl'));
    for (const e of $$('main p, main span')) if (!e.children.length) {
      if (S.tel) e.textContent = e.textContent.replace('010-****-5678', mask(S.tel));
      if (many() && e.textContent === '1,100원') e.textContent = '2,900원';
    }
    $('#save').onchange = e => { e.target.checked = false; S.login ? go('MyPage') : openLogin(); };
  },
  MyPage() {
    const card = t => $$('main li').find(l => $('h2', l).textContent === t);
    if (S.paid) { fillRequest($('dl', card('보정 중'))); if (many()) $('.paid', card('보정 중')).textContent = '2,900원'; }
    if (S.redo) { const c = card('보정 완료'); $('h2', c).textContent = '재수정 중'; $$('p', c)[1].textContent = '완료되면 문자로 알려드릴게요.'; $('a[href^=Redo]', c).remove(); }
    if (S.more) {
      const c = card('샘플 3개 도착'), a = $('a[href^=More]', c), dl = $('dl', c), added = dl.cloneNode(true);
      const title = t => { const h = document.createElement('h3'); h.textContent = t; h.style.cssText = 'margin:12px 0 -20px;font-size:16px;font-weight:700'; return h; };
      a.textContent = '3개 업체에 더 요청했어요'; a.removeAttribute('href'); a.style.opacity = .55;
      $('.paid', c).textContent = '8,000원'; $('p', c).textContent = '12월 26일 3개 업체 추가';
      dl.before(title('12월 24일 요청')); dl.after(title('12월 26일 추가 요청'), added); fillRequest(added, S.more); setRow(added, '받을 샘플', '', '3개 업체');
    }
    if (S.tel) for (const e of $$('main span')) if (e.textContent === '010-****-5678') e.textContent = mask(S.tel);
    for (const r of $$('.ask')) r.onchange = () => { document.documentElement.classList.toggle('lock', r.checked); tell(r.checked ? 'MyRequest' : id); };
    const news = $$('main input[type=checkbox]').at(-1);
    news.checked = !!S.news;
    news.onchange = () => { S.news = news.checked; save(); toast(news.checked ? '혜택 문자를 받아요' : '혜택 문자를 받지 않아요'); };
  },
  More() {
    $('.foot a').addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      S.more = readRequest(STYLE);
      wait('결제하고 있어요', () => go('MyPage'));
    });
  },
  Redo() {
    leave.RedoDone = () => {
      const pick = g => { const i = $$(`input[name=${g}]`).findIndex(x => x.checked); return REDO[i < 0 ? 1 : i]; };
      const q = { rs: pick('rs'), rb: pick('rb'), rsT: $('#rs-t').value.trim(), rbT: $('#rb-t').value.trim(), want: $('#rdo').value.trim(), keep: $('#rk').value.trim() };
      if (q.rs === REDO[1] && q.rb === REDO[1] && !(q.rsT || q.rbT || q.want || q.keep)) { toast('아쉬운 점을 하나 이상 알려 주세요'); return false; }
      S.redo = q;
    };
  },
  RedoDone() {
    const q = S.redo, dl = $('main dl');
    if (!q) return;
    setRow(dl, '피부', q.rs, q.rsT);
    setRow(dl, '몸매', q.rb, q.rbT);
    setRow(dl, '그대로 두세요', '', q.keep);
    if (q.want) setRow(dl, '다시 해주세요', '', q.want);
  },
};

const HASH = {
  '#login': openLogin,
  '#top': () => (id === 'Home' ? scrollTo({ top: 0, behavior: 'smooth' }) : go('Home')),
  '#vendors': () => go('List'),
  '#sample': openStart,
  '#compare': () => toast('샘플 비교 화면은 아직 디자인하지 않았어요'),
};

document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || STATIC) return;
  const href = a.getAttribute('href') ?? '', to = href.match(/^([A-Za-z]+?)(Mobile)?\.html$/)?.[1];
  e.preventDefault();
  if (HASH[href]) return HASH[href]();
  if (href.startsWith('https:')) return open(href, '_blank', 'noopener'); // 하단 약관 등은 실제 사이트로
  if (/^(tel|mailto):/.test(href)) return toast('실제로는 전화나 메일 앱이 열려요');
  if (to === 'MyPage' && !S.login) return openLogin();
  if (!to) return;
  if (a.textContent.trim() === '로그아웃') { sessionStorage.removeItem('proto'); location.href = `Home${sfx}.html`; return; }
  if (leave[to]?.() !== false) go(to);
});
document.addEventListener('submit', e => e.preventDefault());

// 정의서가 쓰는 함수: 설명 번호 표시
const find = sel => {
  if (!sel.startsWith('text:')) return $$(sel).find(e => e.offsetParent || e.getClientRects().length);
  const t = sel.slice(5);
  return $$('body *').filter(e => e.getClientRects().length && e.textContent.trim().startsWith(t)).at(-1);
};
window.specMark = items => items.forEach((it, i) => {
  const el = it.sel && find(it.sel);
  if (!el) return;
  const r = el.getBoundingClientRect(), m = Object.assign(document.createElement('span'), { className: 'mark', textContent: i + 1 });
  m.dataset.n = i;
  m.style.left = Math.max(2, r.left + scrollX - 13) + 'px';
  m.style.top = Math.max(2, r.top + scrollY - 13) + 'px';
  document.body.append(m);
});

window.specReady = (async () => {
  if (!STATIC) {
    if (/^(MyPage|More|Redo|RedoDone)$/.test(id)) { S.login = true; save(); }
    setup[id]?.();
    const opts = $('.opts');
    if (opts) root.addEventListener('wheel', e => { if (!opts.contains(e.target) && !e.target.closest('.sheet')) opts.scrollTop += e.deltaY; }, { passive: true }); // 사진 위에서도 옵션이 스크롤된다
    if (S.login) await showMenu();
  }
  const open = query.get('open');
  if (open === 'save') await openLogin();
  else if (open === 'start') await openStart();
  else if (open) { const c = $('#' + open); c.checked = true; c.dispatchEvent(new Event('change')); }
  await document.fonts.ready;
  if (STATIC) {
    if (open) document.documentElement.classList.add('lock');
    document.body.inert = true;
  }
})();
