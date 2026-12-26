/* SLGFC 공통 : '법령 확인 필요' 알림 상자 (지침 15번, 2026-12-26)
   - 관리·보기 화면 모두 화면의 제일 아래에 표시합니다. 인쇄에는 나오지 않습니다.
   - 흰 바탕 테두리 상자, 검정 글자. 법인에게 불리한 구절(폐지·단축·감소 등)은 빨강.
   - 내용은 점검 파일(*_basis.json 의 pending, *_watch.json 의 확인 필요 항목)에서 읽습니다. 항목이 없으면 상자를 만들지 않습니다.
   - 관리 화면은 점검 원문을 그대로, 보기 화면은 consult/lawnote_public.json 의 요약 문구를 보여 줍니다.
     원문이 바뀐 항목에는 '추가 확인 중'을 붙이고, 요약이 없는 새 항목은 제목만 알립니다.
   - copyright.js, contacts.js 가 자동으로 불러옵니다. 페이지마다 따로 만들지 않습니다. */
(function () {
  if (window.__slgLawRun) return;
  window.__slgLawRun = 1;
  var me = document.currentScript, root = me ? me.src.replace(/[^\/]*(\?.*)?$/, '') : '';
  var SOURCES = [
    [/^empsupport/, 'empsupport_basis.json'], [/^empkeep/, 'empkeep_basis.json'],
    [/^(corptax|gifttax|inctax|inhtax)_info/, 'info_basis.json'], [/^aol/, 'aol_basis.json'],
    [/^policyfund_whitepaper/, 'policyfund_whitepaper_watch.json'], [/^cert_whitepaper/, 'cert_whitepaper_watch.json'],
    [/^insa_nomu/, 'insa_nomu_watch.json']
  ];
  var file = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/(_admin|_share)?\.html$/i, '');
  var src = null;
  SOURCES.forEach(function (s) { if (!src && /\/consult\//.test(location.pathname) && s[0].test(file)) src = s[1]; });
  if (!src) return;
  window.__slgLaw = 1; /* 점검 파일이 있는 화면 표시 */

  var ADMIN = /_admin(\.html)?$/i.test(location.pathname);
  var BAD = /폐지|축소|감소|삭감|인하|종료|중단|불산입|과태료|추징|중과|(적용기한|일몰|마감)[^,]*임박|의무고용률|(?<!근로시간 ?)단축|(요건|사후관리)[^,]*?(상향|강화|연장)/;
  function items(j) {
    if (j.pending) return j.pending.map(String);
    var seen = {};
    return (j.items || []).filter(function (x) { return /^(unknown|chg|changed)$/.test(x.status); }).map(function (x) {
      return x.name + ' : ' + (ADMIN ? (x.status === 'unknown' ? '원문 확인 필요' : '개정 감지') : '개정 여부 확인 중임');
    }).filter(function (t) { return seen[t] ? false : (seen[t] = 1); });
  }
  /* 보기 화면 : 점검 원문 대신 고객용 요약으로 바꿈 */
  function friendly(list, pub) {
    return list.map(function (t) {
      var p = (pub || []).filter(function (x) { return t.indexOf(x.head) === 0; })[0];
      if (!p) return { title: t.split(' : ')[0].slice(0, 60), lines: ['법령·제도 변경 사항 확인 중임'] };
      return { title: p.title.split(' : ')[0], law: p.law, lines: t.length === p.len ? p.lines : p.lines.concat(['이후 변경 사항을 추가 확인 중임']) };
    });
  }
  function el(d, tag, css, text) { var e = d.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  /* 긴 출처 표기(언론사·날짜·주소)는 문장 끝의 '원문1 원문2' 링크로 줄입니다 */
  function split(t) {
    var urls = [];
    t = t.replace(/\(([^()]*https?:\/\/[^()]*)\)/g, function (m, in_) { (in_.match(/https?:\/\/[^\s,)]+/g) || []).forEach(function (u) { urls.push(u); }); return ''; });
    t = t.replace(/https?:\/\/[^\s,)]+/g, function (u) { urls.push(u); return ''; });
    return { text: t.replace(/\s+([,.])/g, '$1').replace(/\s{2,}/g, ' ').trim(), urls: urls.filter(function (u, i) { return urls.indexOf(u) === i; }) };
  }
  function line(d, box, text) {
    var depth = 0, buf = '', out = [];
    for (var i = 0; i < text.length; i++) { /* 괄호 밖의 쉼표에서만 구절을 나눔 */
      var c = text[i]; buf += c;
      if (c === '(') depth++; else if (c === ')') depth--;
      else if (c === ',' && depth === 0 && text[i + 1] === ' ') { out.push(buf); buf = ''; }
    }
    out.push(buf);
    out.forEach(function (s) { box.appendChild(el(d, 'span', BAD.test(s) ? 'color:#c00000;font-weight:700' : '', s)); });
  }
  function build(d, list) {
    var box = el(d, 'div', 'display:block;box-sizing:border-box;flex:0 0 auto;grid-column:1/-1;align-self:center;width:calc(100% - 16px);max-width:210mm;margin:14px auto 10px;padding:9px 14px;background:#fff;color:#000;border:1px solid #555;border-radius:4px;font:400 13px/1.65 system-ui,-apple-system,"Malgun Gothic",sans-serif;text-align:left;word-break:keep-all;overflow-wrap:anywhere;clear:both');
    box.id = 'slg-lawnote'; box.className = 'll-off';
    ['data-adm', 'data-hl-skip', 'data-cp-skip', 'data-pn-skip', 'data-pt-skip'].forEach(function (a) { box.setAttribute(a, ''); });
    var head = el(d, 'div', 'display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;border-bottom:1px solid #999;padding-bottom:3px');
    head.appendChild(el(d, 'b', 'font-size:14px;color:#000', '법령 확인 필요'));
    head.appendChild(el(d, 'span', 'font-size:11.5px;color:#000', '※ 본 내용은 인쇄에는 나타나지 않습니다.'));
    box.appendChild(head);
    list.forEach(function (t, n) {
      if (typeof t !== 'string') { box.appendChild(card(d, t, n)); return; }
      var cut = t.indexOf(' : '), title = cut > 0 && cut < 90 ? t.slice(0, cut) : '', body = title ? t.slice(cut + 3) : t;
      var s = split(body), item = el(d, 'div', 'margin-top:7px');
      var lines = s.text.split(/\s+\/\s+|(?<=[함음됨임다요])\.\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
      var h = el(d, 'div', 'font-weight:700'); line(d, h, (n + 1) + '. ' + (title || lines.shift() || '')); item.appendChild(h);
      var last = h;
      lines.forEach(function (x, k) {
        var many = lines.length > 1;
        last = el(d, 'div', 'padding-left:' + (many ? '2.8em;text-indent:-1.4em' : '1.4em'));
        line(d, last, (many ? (k + 1) + ') ' : '') + x); item.appendChild(last);
      });
      s.urls.forEach(function (u, k) {
        var a = el(d, 'a', 'color:#0b4f9c;font-weight:400;margin-left:6px;white-space:nowrap;font-size:11.5px', '원문' + (s.urls.length > 1 ? k + 1 : ''));
        a.href = u; a.target = '_blank'; a.rel = 'noopener'; last.appendChild(a);
      });
      box.appendChild(item);
    });
    box.appendChild(el(d, 'style', '', '@media print{#slg-lawnote{display:none!important}}'));
    return box;
  }
  function card(d, t, n) {
    var item = el(d, 'div', 'margin-top:7px'), h = el(d, 'div', 'font-weight:700', (n + 1) + '. ' + t.title);
    if (t.law) { var a = el(d, 'a', 'color:#0b4f9c;font-weight:400;font-size:11.5px;margin-left:8px;white-space:nowrap', '법령 보기'); a.href = t.law; a.target = '_blank'; a.rel = 'noopener'; h.appendChild(a); }
    item.appendChild(h);
    t.lines.forEach(function (x, k) {
      var many = t.lines.length > 1, p = el(d, 'div', 'padding-left:' + (many ? '2.8em;text-indent:-1.4em' : '1.4em'), many ? (k + 1) + ') ' : '');
      x.split('**').forEach(function (part, i) { if (part) p.appendChild(el(d, 'span', i % 2 ? 'color:#c00000;font-weight:700' : '', part)); });
      item.appendChild(p);
    });
    return item;
  }
  /* 화면 대부분을 차지하는 탭(iframe) 화면이 있으면, 그 안의 맨 아래에 표시합니다 */
  function bigFrames() {
    return Array.prototype.filter.call(document.querySelectorAll('iframe'), function (f) { return f.offsetHeight > innerHeight * 0.4 && f.offsetWidth > innerWidth * 0.5; });
  }
  function followed(box) {
    for (var e = box.nextElementSibling; e; e = e.nextElementSibling) {
      var cs = e.ownerDocument.defaultView.getComputedStyle(e);
      if (e.offsetHeight > 0 && cs.position !== 'fixed' && cs.position !== 'absolute') return true;
    }
    return false;
  }
  function put(d, list) {
    if (!d || !d.body) return;
    var box = d.getElementById('slg-lawnote');
    if (box && !box.__live) { box.remove(); box = null; } /* 저장본에 남은 상자는 새로 만듭니다 */
    if (!box) {
      box = build(d, list); box.__live = 1;
      var cs = d.defaultView.getComputedStyle(d.body);
      if (/flex/.test(cs.display) && /row/.test(cs.flexDirection)) { d.body.style.flexWrap = 'wrap'; box.style.flexBasis = '100%'; }
      d.body.appendChild(box);
    } else if (followed(box)) d.body.appendChild(box);
  }
  function show(list) {
    var frames = bigFrames(), own = document.getElementById('slg-lawnote');
    if (!frames.length) { put(document, list); return; }
    if (own) own.remove();
    frames.forEach(function (f) {
      try {
        var d = f.contentDocument, w = f.contentWindow;
        if (!d || d.readyState !== 'complete' || w.__slgLaw) return;
        put(d, list);
      } catch (x) {}
    });
  }
  function start() {
    function get(n) { return fetch(root + 'consult/' + n + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    Promise.all([get(src), ADMIN ? null : get('lawnote_public.json')]).then(function (res) {
      var j = res[0];
      if (!j) return;
      var list = items(j);
      if (!list.length) return;
      if (!ADMIN && j.pending) list = friendly(list, res[1] && res[1][src]);
      var n = 0, run = function () { show(list); };
      run(); var t = setInterval(function () { run(); if (++n > 20) clearInterval(t); }, 600);
      window.addEventListener('load', run);
      window.addEventListener('hashchange', run);
      document.addEventListener('click', function () { setTimeout(run, 400); setTimeout(run, 1500); });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
