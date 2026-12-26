/* pagefind.js - SLGFC 보기 페이지 공통 「상단 도구줄」(담당자 선택 · 인쇄 · 본문 검색)
   - 담당자 선택과 인쇄 버튼은 페이지 어디에 있든 제목 상자 위의 도구줄 한 곳으로 모읍니다(프로젝트 지침 23번). 버튼 동작은 그대로입니다.
   - 페이지(제목 영역) 맨 위에 검색 줄을 넣고, 지금 보이는 화면(선택한 탭·탭 안의 화면 포함)의 글자를 찾아 표시합니다.
   - 페이지에 원래 있는 검색(제도·상품 검색 등)과는 별개이며, 화면 내용을 거르거나 바꾸지 않습니다. 인쇄에는 나오지 않습니다.
   - Enter 다음, Shift+Enter 이전, Esc 지우기. 띄어쓰기는 무시하고 찾습니다.
   - 사용법 : contacts.js 또는 copyright.js 를 쓰는 페이지는 자동으로 불러옵니다. 그 밖의 페이지는 <script src="pagefind.js"></script> 한 줄.
   - 관리(_admin) 화면, 탭 안(iframe) 화면에는 넣지 않습니다. */
(function () {
  if (window.__slgFind) return; window.__slgFind = 1;
  /* 항목 레벨 구조 공통 스크립트 (탭 안 화면 포함) */
  try { var me = document.currentScript; if (me && !window.__slgLL) { var ll = document.createElement('script'); ll.src = me.src.replace(/pagefind\.js.*$/, 'listlevel.js?v=20261226'); document.head.appendChild(ll); } } catch (e) { }
  var file = location.pathname.split('/').pop() || '';
  if (/_admin(\.html)?$/i.test(file)) return;
  try { if (window.parent !== window && window.parent.document) return; } catch (e) { } /* 같은 사이트의 탭·인쇄 틀 안 */

  var CSS = '::highlight(slg-find){background:#f6e3a1;color:#1d232b}::highlight(slg-find-cur){background:#e0913a;color:#111}' +
    '@media print{::highlight(slg-find),::highlight(slg-find-cur){background:transparent;color:inherit}}';
  var UI = '#slg-find{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:4px 6px;box-sizing:border-box;width:100%;max-width:100vw;min-height:40px;margin:0;padding:4px 8px;flex:0 0 auto;align-self:stretch;grid-column:1/-1;position:relative;z-index:900;text-align:right}' +
    '#slg-find>#ctPr{display:inline-flex!important;align-items:center;gap:4px;position:static!important;margin:0!important;max-width:100%;font:700 12px/1.2 system-ui,-apple-system,"Malgun Gothic",sans-serif!important;color:#1f2f4a!important}' +
    '#slg-find>#ctPr select{box-sizing:border-box;height:32px;min-width:0;max-width:min(520px,calc(100vw - 70px))!important;margin:0!important;padding:4px 8px!important;border:1px solid #9fb0c6!important;border-radius:16px!important;background:#fff!important;color:#1f2f4a!important;font:13px system-ui,-apple-system,"Malgun Gothic",sans-serif!important}' +
    '#slg-find>button,#slg-find .prw>button{box-sizing:border-box;flex:0 0 auto;width:auto!important;height:32px!important;min-width:0;margin:0!important;padding:0 14px!important;border:1px solid #1f3a5f!important;border-radius:16px!important;background:#1f3a5f!important;color:#fff!important;font:700 13px/1 system-ui,-apple-system,"Malgun Gothic",sans-serif!important;box-shadow:none!important;white-space:nowrap;cursor:pointer}' +
    '#slg-find>button.slg-all{background:#fff!important;color:#1f3a5f!important}' +
    '@media (max-width:600px){#slg-find>#ctPr{flex:1 1 100%;justify-content:flex-end}#slg-find .bx{flex:1 1 170px;min-width:170px}#slg-find .bx input{width:40px!important;min-width:0!important;flex:1 1 40px!important}#slg-find .prw>div{left:0!important;right:auto!important}#slg-find>button,#slg-find .prw>button{padding:0 10px!important}}' +
    '#slg-find #prm{text-align:left;width:max-content;max-width:calc(100vw - 20px)}' +
    '#slg-find .prw{position:relative;display:inline-block;margin:0!important}' +
    '.slg-emptied{display:none!important}' +
    '#slg-find .bx{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;height:32px;max-width:100%;margin:0;padding:2px 6px 2px 10px;background:#f3f5f8;border:1px solid #9fb0c6;border-radius:16px;font:13px/1.2 system-ui,-apple-system,"Malgun Gothic",sans-serif;color:#1f2f4a;white-space:nowrap;text-align:left;letter-spacing:0}' +
    '#slg-find.fl .bx{position:fixed;top:6px;right:6px;margin:0;box-shadow:0 2px 10px rgba(0,0,0,.28);z-index:2147482000}' +
    '#slg-find label{font-weight:700;font-size:12px;margin:0;padding:0;width:auto;flex:0 0 auto;color:#1f2f4a}' +
    '#slg-find input{box-sizing:border-box;flex:1 1 auto;width:220px;min-width:0;height:26px;margin:0;padding:2px 8px;border:1px solid #c3cedd;border-radius:12px;background:#fff;color:#111;font:inherit;font-size:13px;box-shadow:none}' +
    '#slg-find output{flex:0 0 auto;min-width:54px;text-align:center;font-size:12px;color:#44536b}' +
    '#slg-find .bx button{flex:0 0 auto;width:26px;height:26px;min-width:0;margin:0;padding:0;border:1px solid #c3cedd;border-radius:50%;background:#fff;color:#1f2f4a;font:12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:none}' +
    '@media (max-width:480px){#slg-find label{display:none}#slg-find input{width:150px}}' +
    '@media print{#slg-find{display:none!important}.pt-btn{display:none!important}}';

  var box, inp, out, hits = [], cur = -1, timer = 0;

  function addCss(doc, id, text) {
    if (!doc.head || doc.getElementById(id)) return;
    var s = doc.createElement('style'); s.id = id; s.textContent = text; doc.head.appendChild(s);
  }
  function docs() { /* 바깥 화면 + 지금 보이는 탭 안 화면 */
    var list = [document];
    for (var i = 0; i < list.length && i < 12; i++) {
      var fr = list[i].querySelectorAll('iframe');
      for (var j = 0; j < fr.length; j++) {
        try {
          var r = fr[j].getBoundingClientRect(), d = fr[j].contentDocument;
          if (d && d.body && r.width > 100 && r.height > 60 && getComputedStyle(fr[j]).visibility !== 'hidden') list.push(d);
        } catch (e) { }
      }
    }
    return list;
  }
  function norm(s) { return s.toLowerCase().replace(/\s+/g, ''); }

  function scan(doc, q, found) {
    var win = doc.defaultView, w = doc.createTreeWalker(doc.body, 4, null), n;
    var text = '', map = [], lastBlock = null, styles = new win.Map();
    function style(e) { var s = styles.get(e); if (!s) { s = win.getComputedStyle(e); styles.set(e, s); } return s; }
    var rg = doc.createRange();
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || !n.nodeValue.trim() || p.closest('#slg-find,#slg-wm,script,style,noscript,textarea,select,title')) continue;
      var st = style(p);
      if (st.visibility === 'hidden' || st.opacity === '0') continue;
      rg.selectNodeContents(n);
      var shown = rg.getClientRects().length > 0;
      var det = p.closest('details:not([open])');
      if (det && !p.closest('summary')) shown = det.getClientRects().length > 0; else det = null;
      if (!shown) continue;
      var b = p;
      while (b.parentElement && /^(inline|contents)$/.test(style(b).display)) b = b.parentElement;
      if (b !== lastBlock) { text += '\u0001'; map.push(null); lastBlock = b; }
      var v = n.nodeValue;
      for (var i = 0; i < v.length; i++) {
        if (/\s/.test(v[i])) continue;
        var low = v[i].toLowerCase();
        text += low.length === 1 ? low : v[i]; map.push([n, i]);
      }
    }
    for (var at = text.indexOf(q); at >= 0 && found.length < 2000; at = text.indexOf(q, at + q.length)) {
      var a = map[at], z = map[at + q.length - 1];
      var r = doc.createRange(); r.setStart(a[0], a[1]); r.setEnd(z[0], z[1] + 1);
      found.push({ doc: doc, range: r });
    }
  }
  function clearMarks() {
    docs().forEach(function (d) {
      try { var h = d.defaultView.CSS.highlights; if (h) { h.delete('slg-find'); h.delete('slg-find-cur'); } } catch (e) { }
    });
  }
  function paint() {
    var by = new Map();
    hits.forEach(function (h, i) { var a = by.get(h.doc) || []; a.push(i); by.set(h.doc, a); });
    by.forEach(function (idx, d) {
      try {
        var win = d.defaultView; if (!win.CSS.highlights) return;
        addCss(d, 'slg-find-mark', CSS);
        var all = new win.Highlight(), one = new win.Highlight();
        idx.forEach(function (i) { (i === cur ? one : all).add(hits[i].range); });
        win.CSS.highlights.set('slg-find', all); win.CSS.highlights.set('slg-find-cur', one);
      } catch (e) { }
    });
    out.textContent = !norm(inp.value) ? '' : hits.length ? (cur + 1) + ' / ' + hits.length : '없음';
  }
  function show() {
    var h = hits[cur]; if (!h) return;
    var el = h.range.startContainer.parentElement;
    for (var d = el.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) d.open = true;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    if (!(h.doc.defaultView.CSS && h.doc.defaultView.CSS.highlights)) { /* 강조 기능이 없는 옛 브라우저 : 선택 표시 */
      var s = h.doc.defaultView.getSelection(); s.removeAllRanges(); s.addRange(h.range);
    }
    setTimeout(floatCheck, 30);
  }
  function run(move) {
    var keep = cur;
    clearMarks(); hits = []; cur = -1;
    var q = norm(inp.value);
    if (q) {
      docs().forEach(function (d) { try { scan(d, q, hits); } catch (e) { } });
      if (hits.length) cur = move || keep < 0 ? 0 : Math.min(keep, hits.length - 1);
    }
    paint(); if (move) show(); floatCheck();
  }
  function step(n) {
    if (!hits.length || !hits[0].range.startContainer.isConnected) { run(true); return; }
    cur = (cur + n + hits.length) % hits.length; paint(); show();
  }
  function reset() { inp.value = ''; cur = -1; run(false); inp.focus({ preventScroll: true }); }
  function floatCheck() {
    if (!box) return;
    var r = box.getBoundingClientRect();
    var on = !!inp.value && (r.bottom < 8 || r.top > window.innerHeight);
    box.classList.toggle('fl', on);
  }

  /* 담당자 선택칸·인쇄 버튼을 도구줄로 모읍니다. 비게 된 상자는 숨깁니다. */
  var PRINT = /^(전체 ?인쇄(\(탭 전체\))?|인쇄|인쇄 \/ PDF 저장|인쇄하기|개요 인쇄|내 회사 인쇄|인포그래픽 인쇄|인쇄 ▾)$/;
  function leftEmpty(e) {
    while (e && e !== document.body && e !== box) {
      var has = (e.textContent || '').replace(/담당자/g, '').trim();
      var vis = Array.prototype.some.call(e.querySelectorAll('input,select,button,img,svg,iframe,canvas,table'), function (c) { return c.getClientRects().length > 0; });
      if (has || vis || /^(H1|H2|HEADER|MAIN|SECTION)$/.test(e.tagName) || e.id === 'app') return;
      var p = e.parentElement; e.classList.add('slg-emptied'); e = p;
    }
  }
  function gather() {
    var mine = box.querySelector('.bx'), moved = [];
    Array.prototype.forEach.call(document.querySelectorAll('.pt-btn'), function (b) { b.remove(); }); /* 「제목 변경」은 관리화면 전용 */
    var ct = document.getElementById('ctPr');
    if (ct && ct.parentNode !== box) { moved.push(ct.parentNode); ct.classList.remove('slgct-fl'); box.insertBefore(ct, box.firstChild); }
    Array.prototype.forEach.call(document.querySelectorAll('button'), function (b) {
      if (box.contains(b) || !PRINT.test(b.textContent.replace(/^[^가-힣]+/, '').trim()) || b.closest('table,dialog,[role=dialog]')) return;
      var r = b.getBoundingClientRect();
      if (!r.width || r.top + window.scrollY > (window.innerWidth < 700 ? 520 : 260)) return; /* 화면 위쪽의 인쇄 버튼만(본문 안의 기능 버튼은 그대로) */
      var n = b.parentElement && b.parentElement.classList.contains('prw') ? b.parentElement : b;
      moved.push(n.parentNode);
      box.insertBefore(n, mine);
    });
    moved.forEach(leftEmpty);
    var label = { '인쇄 / PDF 저장': '인쇄', '인쇄하기': '인쇄', '전체 인쇄': '전체인쇄', '전체인쇄(탭 전체)': '전체인쇄' };
    var all = null;
    Array.prototype.forEach.call(box.querySelectorAll(':scope>button'), function (b) {
      var t = b.textContent.replace(/^[^가-힣]+/, '').trim();
      if (t === '인쇄' && !b.children.length) b.textContent = t;
      if (label[t] && !b.children.length) { b.title = b.title || t; b.textContent = label[t]; t = label[t]; }
      if (t === '전체인쇄') { b.classList.add('slg-all'); all = b; }
    });
    if (all && all.nextElementSibling !== mine) box.insertBefore(all, mine);
  }

  function mount() {
    if (!document.body || document.getElementById('slg-find')) return;
    addCss(document, 'slg-find-ui', UI);
    box = document.createElement('div'); box.id = 'slg-find'; box.setAttribute('role', 'search');
    box.setAttribute('data-cp-skip', ''); box.setAttribute('data-pn-skip', ''); box.setAttribute('data-pt-skip', '');
    box.innerHTML = '<span class="bx"><label for="slg-find-q">본문 검색</label><input id="slg-find-q" type="text" autocomplete="off" placeholder="이 화면에서 찾기" enterkeyhint="search">' +
      '<output aria-live="polite"></output><button type="button" data-f="p" title="이전 (Shift+Enter)" aria-label="이전">▲</button>' +
      '<button type="button" data-f="n" title="다음 (Enter)" aria-label="다음">▼</button><button type="button" data-f="x" title="지우기 (Esc)" aria-label="지우기">✕</button></span>';
    document.body.insertBefore(box, document.body.firstChild);
    /* 본문이 가로 배치(flex·grid)인 페이지는 첫 칸을 차지하지 않도록 화면 위에 겹쳐 둡니다 */
    var bs = getComputedStyle(document.body);
    if ((/flex/.test(bs.display) && !/column/.test(bs.flexDirection)) || /grid/.test(bs.display)) {
      box.style.cssText = 'position:absolute;top:0;right:0;left:auto;width:auto';
    }
    inp = box.querySelector('input'); out = box.querySelector('output');
    [0, 800, 2500].forEach(function (t) { setTimeout(gather, t); });
    var composing = false;
    inp.addEventListener('compositionstart', function () { composing = true; });
    inp.addEventListener('compositionend', function () { composing = false; });
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { cur = -1; run(false); if (hits.length) show(); }, 280); });
    inp.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); if (!composing && !e.isComposing) { clearTimeout(timer); step(e.shiftKey ? -1 : 1); } }
      else if (e.key === 'Escape') { e.preventDefault(); reset(); }
    });
    box.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.bx')) return; /* 도구줄로 옮긴 인쇄 버튼은 페이지의 클릭 처리에 그대로 전달 */
      e.stopPropagation();
      var f = e.target.getAttribute('data-f');
      if (f === 'p') step(-1); else if (f === 'n') step(1); else if (f === 'x') reset();
    });
    window.addEventListener('scroll', floatCheck, { passive: true });
    /* 탭을 바꾸거나 화면이 다시 그려지면 같은 검색어로 다시 찾습니다 */
    function again() { if (!norm(inp.value)) return; setTimeout(function () { run(false); }, 350); setTimeout(function () { run(false); }, 1300); }
    var hooked = new WeakSet();
    function hook(d) {
      if (hooked.has(d)) return; hooked.add(d);
      d.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#slg-find')) { again(); setTimeout(function () { docs().forEach(hook); }, 1500); } }, true);
    }
    hook(document);
    setTimeout(function () { docs().forEach(hook); }, 2000);
    window.addEventListener('hashchange', again);
    window.addEventListener('beforeprint', clearMarks);
    window.addEventListener('afterprint', again);
  }
  if (document.readyState === 'complete') mount(); else window.addEventListener('load', mount);
})();
