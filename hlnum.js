/* SLGFC 공통 : 핵심 수치 빨간색 굵은 글자 (2026-12-26)
   - 대상 : 정부지원제도·세금·경정청구·가업승계·인사노무·정관 보기 페이지(아래 PAGES). 관리(_admin) 페이지는 저장 내용 보호를 위해 제외.
   - 강조 : 요건·제한의 수치, 금액·한도, 지원·상환기간, 금리, 비율·인원 등
   - 제외 : 법령 조문·고시 번호, 전화번호, 연도, 달력 날짜, 번호, 쪽 번호, 어두운 배경 위 글자, 제목·버튼·바닥글
   - 사용법 : copyright.js, contacts.js 가 자동으로 불러옵니다. */
(function () {
  if (window.__slgHl) return;
  var PAGES = /\/(consult\/(gov_support|empsupport|empkeep|edu|policyfund_whitepaper|cert_whitepaper|budget2027_compare|corptax_info|inctax_info|inhtax_info|gifttax_info|tax_simul|tax_refund|biz_succession|insa_nomu|aol)[^\/]*|luvmom\/baby_child[^\/]*)\.html$/i;
  var me = document.currentScript, FORCE = !!(me && me.hasAttribute('data-force')), SRC = me ? me.src : '';
  if (!FORCE && (!PAGES.test(location.pathname) || /_admin\.html$/i.test(location.pathname))) return;
  window.__slgHl = 1; /* 실제로 적용할 때만 표시 : 탭 안 화면에서 다시 불러올 수 있게 */

  /* 탭 안 화면(iframe)에도 같은 기준을 적용합니다 */
  function frame(f) {
    function inject() {
      try {
        var d = f.contentDocument;
        if (!d || !d.body || !d.head || f.contentWindow.__slgHl) return;
        if (/_admin\.html$/i.test(f.contentWindow.location.pathname)) return;
        var sc = d.createElement('script'); sc.src = SRC; sc.setAttribute('data-force', ''); d.head.appendChild(sc);
      } catch (x) {}
    }
    if (!f.__hl) { f.__hl = 1; f.addEventListener('load', inject); }
    inject();
  }
  function frames() { if (SRC) Array.prototype.forEach.call(document.querySelectorAll('iframe'), frame); }

  var N = '\\d+(?:,\\d{3})*(?:\\.\\d+)?';
  var BIG = '(?:천만|백만|십만|조|억|만|천|백)';
  var AMT = N + '\\s?' + BIG + '(?:\\s?' + N + '\\s?' + BIG + ')*(?:\\s?여)?\\s?원?|' + N + '\\s?원';
  var UNIT = '(?:%p|％p|%|％|퍼센트|년간|개년|년|개월간|개월|주간|주일|주(?![가-힣])|주(?=[이은을간당])|일간|일|시간|세|명|인|개사|개소|개|곳|회|건|배|㎡|평|점|등급|점포|대(?=\\s?(?:이상|이하|미만|초과|까지)))';
  var SEP = '\\s?[~∼〜\\-–]\\s?';
  var ONE = '(?:' + AMT + '|' + N + UNIT + ')';
  var RANGE = '(?:(?:' + AMT + '|' + N + UNIT + '|' + N + ')' + SEP + ')?' + ONE;
  var RATE = '(?:(?:정책자금\\s?)?기준\\s?금리(?:\\([^()]{0,20}\\))?\\s?[+＋\\-−]\\s?' + N + '(?:\\s?[~∼\\-–]\\s?' + N + ')?\\s?(?:%p|％p|%)?)';
  var FRAC = '(?<![\\d\\/.])[1-9]\\/(?:[2-9]|10)(?![\\d\\/])';
  var RE = new RegExp(RATE + '|' + RANGE + '|' + FRAC, 'g');

  function excluded(s, i, m) {
    var before = s.slice(Math.max(0, i - 12), i), head = m.match(/^\d[\d,]*/);
    if (/[\d.,]$/.test(before)) return true;                       /* 숫자 중간에서 시작 */
    if (/제\s?$/.test(before)) return true;                        /* 제5조, 제2026-30호 */
    if (/^(19|20)\d{2}\s?(년|년간)?$/.test(m) || /^(19|20)\d{2}\s?년/.test(m)) return true; /* 연도 */
    if (/^(19|20)\d{2}(\.\d+)?(\s|[~∼〜\-–])/.test(m) && !/원$/.test(m)) return true; /* 연도 범위·연도 뒤 낱말 */
    if (/(개|가지)$/.test(m) && /^\s?(의\s)?(제도|주제)/.test(s.slice(i + m.length))) return true; /* 목록 건수(17개 제도)는 수치 강조 대상 아님 */
    if (/['’]$/.test(before)) return true;                         /* '26년 */
    if (/\d\s?월\s?$/.test(before) && /일$/.test(m)) return true;   /* 6월 30일 */
    if (head && /^-\d/.test(s.slice(i + m.length))) return true;    /* 전화번호 */
    return false;
  }
  var SKIP = 'script,style,noscript,textarea,input,select,option,button,canvas,title,h1,header,footer,nav,hl-n,[contenteditable],[data-hl-skip],[data-cp-skip],[role=tab],.tabs,.tab,.pagefind,.no-hl';

  function darkBg(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (cs.backgroundImage.indexOf('gradient') >= 0) {
        var g = cs.backgroundImage.match(/rgba?\([^)]*\)/); if (g) return lum(g[0]) < 140;
      }
      var c = cs.backgroundColor, p = c.match(/[\d.]+/g);
      if (p && (p.length < 4 || +p[3] > 0.5)) return lum(c) < 140;
    }
    return false;
  }
  function lum(c) { var p = c.match(/[\d.]+/g); return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]; }

  function mark(node) {
    var s = node.nodeValue, p = node.parentElement;
    if (!p || !/\d/.test(s) || p.closest(SKIP)) return;
    RE.lastIndex = 0;
    var m, hits = [];
    while ((m = RE.exec(s))) if (!excluded(s, m.index, m[0])) hits.push([m.index, m[0]]);
    var svg = p.namespaceURI === 'http://www.w3.org/2000/svg';
    if (svg && (!/^(text|tspan)$/.test(p.tagName) || p.classList.contains('hl-t'))) return;
    if (!hits.length || (svg ? lum(getComputedStyle(p).fill || 'rgb(0,0,0)') > 190 : darkBg(p))) return; /* 흰 글자(어두운 바탕)는 제외 */
    var f = document.createDocumentFragment(), last = 0;
    hits.forEach(function (h) {
      f.appendChild(document.createTextNode(s.slice(last, h[0])));
      var b = svg ? document.createElementNS(p.namespaceURI, 'tspan') : document.createElement('hl-n');
      if (svg) b.setAttribute('class', 'hl-t');
      b.textContent = h[1]; f.appendChild(b);
      last = h[0] + h[1].length;
    });
    f.appendChild(document.createTextNode(s.slice(last)));
    /* flex·grid 안에서는 글자 조각이 흩어지지 않도록 한 덩어리로 감쌉니다 */
    if (!svg && /flex|grid/.test(getComputedStyle(p).display)) { var w = document.createElement('hl-w'); w.appendChild(f); p.replaceChild(w, node); }
    else p.replaceChild(f, node);
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { mark(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(mark);
  }
  function start() {
    var st = document.createElement('style');
    st.textContent = 'hl-n{color:#c00000!important;font-weight:800!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.hl-t{fill:#c00000!important;font-weight:800!important}';
    document.head.appendChild(st);
    var queue = [], timer = 0, mo;
    function watch() { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
    function flush() {
      timer = 0; var q = queue; queue = []; mo.disconnect();
      q.forEach(function (x) { if (x.isConnected) scan(x); });
      watch();
    }
    mo = new MutationObserver(function (rs) {
      rs.forEach(function (r) {
        if (r.type === 'characterData') queue.push(r.target);
        else Array.prototype.push.apply(queue, r.addedNodes);
      });
      if (!timer) timer = setTimeout(flush, 30);
    });
    scan(document.body); watch(); frames();
    new MutationObserver(frames).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('beforeprint', function () { mo.disconnect(); queue = []; scan(document.body); watch(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
