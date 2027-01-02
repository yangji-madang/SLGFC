/* listlevel.js : SLGFC 보기 페이지 공통 「항목 레벨 구조」 (2026.12.26)
   1단계 "1.", 2단계 "1)" 로 표시. 글머리(·, •, -)·원문자(①②③)·점 목록을 화면과 인쇄에서 번호로 바꿈.
   관리(_admin)·고객관리 화면, 입력칸·버튼·편집영역은 건드리지 않으며 저장 데이터는 그대로임.
   pagefind.js 가 자동으로 불러옴. 제외하려면 요소에 class="ll-off". */
(function () {
  if (window.__slgLL) return; window.__slgLL = 1;
  if (/([_-]admin\.html$)|\/crm\/|luvmom-(db|osm)|kms_gate|yo_portal|\/index\.html$/.test(location.pathname)) return;
  var SKIP = 'script,style,textarea,input,select,option,button,svg,code,pre,nav,[contenteditable]:not([contenteditable="false"]),.ll-off';
  var C = '\u2460-\u2473';
  var HEAD = new RegExp('^(\\s*)([·•▪‣]\\s*|[-–]\\s+|[' + C + ']\\s*)(?=[가-힣A-Za-z0-9「『(\\[\'"“]|$)');
  var css = document.createElement('style');
  css.textContent = '@counter-style ll-paren{system:extends decimal;suffix:") "}'
    + '.ll1{list-style:decimal outside!important;padding-left:1.7em!important}.ll2{list-style:ll-paren outside!important;padding-left:1.8em!important}'
    + '.ll1>li,.ll2>li{list-style:inherit!important}'
    + '.llp{counter-reset:llc;padding-left:0!important}.llp>li{counter-increment:llc;position:relative;padding-left:1.6em!important}'
    + '.llp>li::before{content:counter(llc) "."!important;position:absolute!important;left:0!important;top:auto!important;width:auto!important;height:auto!important;background:none!important;border:0!important;border-radius:0!important;margin:0!important;transform:none!important}'
    + '.llp.llsub>li::before{content:counter(llc) ")"!important}';
  document.head.appendChild(css);

  function lists(root) {
    root.querySelectorAll('ul').forEach(function (ul) {
      if (ul.__ll || ul.closest(SKIP)) return;
      var li = ul.querySelector(':scope>li'); if (!li) return;
      var s = getComputedStyle(li), b = getComputedStyle(li, '::before'), type = null;
      if (s.display === 'list-item' && /^(disc|circle|square|["'])/.test(s.listStyleType)) type = 'n';
      else if (/^"\s*[·•▪‣\-–]\s*"$/.test(b.content) || (b.content === '""' && b.position === 'absolute' && parseFloat(b.width) > 0 && parseFloat(b.width) < 10)) type = 'p';
      if (!type) return;
      ul.__ll = 1;
      var sub = !!(ul.parentElement && ul.parentElement.closest('li'));
      if (type === 'n') ul.classList.add(sub ? 'll2' : 'll1');
      else { ul.classList.add('llp'); if (sub) ul.classList.add('llsub'); }
    });
  }

  function inline(el) { return el && el.nodeType === 1 && /^inline/.test(getComputedStyle(el).display); }
  /* 줄의 첫 글자이면 {block, br} 반환 */
  function lineStart(t) {
    var n = t;
    while (true) {
      var p = n.previousSibling;
      while (p && (p.nodeType === 8 || (p.nodeType === 3 && !p.nodeValue.trim()))) p = p.previousSibling;
      if (p) {
        if (p.nodeName === 'BR') return { block: n.parentNode };
        if (p.nodeType === 1 && !inline(p) && p.nodeName !== 'INPUT') return { block: n.parentNode };
        return null;
      }
      var up = n.parentNode; if (!up || up === document.body) return { block: up };
      if (!inline(up)) return { block: up };
      n = up;
    }
  }
  var state = new WeakMap();
  function texts(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), t, all = [];
    while ((t = w.nextNode())) if ((t.nodeValue.trim() || t.nodeValue.indexOf('\n') >= 0) && t.parentElement && !t.parentElement.closest(SKIP)) all.push(t);
    var pre = new WeakMap();
    all.forEach(function (t) {
      var v = t.nodeValue, ls = lineStart(t);
      var box = t.parentElement.closest('li,td,div,p');
      if (box && /^(pre|pre-wrap|pre-line|break-spaces)$/.test(getComputedStyle(box).whiteSpace) && box.textContent.indexOf('\n') >= 0) {
        /* 줄바꿈 문자로 나열한 글 : 항목(li) 안이거나 "1." 줄 아래면 2단계 "1)" */
        var q = pre.get(box) || { start: true, n: 0, top: !!box.closest('li'), has: /(^|\n)\s*\d+\)\s/.test(box.textContent) };
        v = v.split('\n').map(function (line, i) {
          if (i === 0 && !q.start) return line;
          var h = line.match(/^([ \t\u00a0]*)([-–]\s+|[·•▪‣]\s*)(?=[가-힣A-Za-z0-9「『(\[]|$)/);
          if (h) {
            /* 뒤에 「1)」 줄이 따로 있으면 이 줄은 1단계 */
            var mk = q.paren ? ') ' : q.has ? '. ' : q.top ? ') ' : '. ';
            return h[1] + (++q.n) + mk + line.slice(h[0].length);
          }
          var num2 = line.match(/^\s*(\d+)\)\s/);
          if (num2) { q.n = +num2[1]; q.paren = true; }
          else if (line.trim()) { q.n = 0; q.paren = false; if (/^\s*\d+\.\s/.test(line)) q.top = true; }
          return line;
        }).join('\n');
        q.start = /\n[ \t\u00a0]*$/.test(v) || (q.start && !v.trim());
        pre.set(box, q);
      } else if (ls && ls.block) {
        var blk = ls.block, hasBr = !!blk.querySelector(':scope>br');
        var key = hasBr || !/^(DIV|P|LI|SPAN)$/.test(blk.nodeName) ? blk : blk.parentNode;
        var st = state.get(key) || { n: 0, sub: false };
        var m = v.match(HEAD);
        if (m && (m[0].length < v.length || t.nextSibling)) {
          var c = m[2].charCodeAt(0), circ = c >= 0x2460 && c <= 0x2473;
          st.n = circ ? c - 0x2460 + 1 : st.n + 1;
          v = m[1] + st.n + (st.sub ? ') ' : '. ') + v.slice(m[0].length);
        } else if (!/^\s*\d+[.)]\s/.test(v) || !st.n) {
          st.n = 0; st.sub = /^\s*\d+\.\s/.test(v) && !/^H\d$/.test(blk.nodeName) && !/(^|\s)(hd|sh|tit|title)(\s|$)/.test(blk.className || '');
        }
        state.set(key, st);
      }
      /* 문장 안에 나열한 ①②… : 법령 항 표시(제3조①, §27의6 ⑥)와 수식은 그대로 둠 */
      var whole = (t.parentElement.closest('p,li,td,div') || t.parentElement).textContent;
      if (new RegExp('[' + C + ']').test(v) && /①/.test(whole) && /②/.test(whole)) {
        v = v.replace(new RegExp('[' + C + ']', 'g'), function (ch, i, s) {
          var before = s.slice(0, i), after = s.charAt(i + 1);
          if (/(조|항|호|§[\d의]+)\s?$/.test(before) || /[(,~∼\-]\s?$/.test(before) || /^[)~∼,\-]/.test(after) || !/(^|\s)$/.test(before)) return ch;
          if (!/^(\s|[가-힣A-Za-z「])/.test(after)) return ch;
          return (ch.charCodeAt(0) - 0x2460 + 1) + ')' + (after === ' ' ? '' : ' ');
        });
      }
      if (v !== t.nodeValue) t.nodeValue = v;
    });
  }
  var mo, timer;
  function run() {
    if (mo) mo.disconnect();
    try { state = new WeakMap(); lists(document.body); texts(document.body); } catch (e) { if (window.console) console.warn('listlevel', e); }
    if (mo) mo.observe(document.body, { childList: true, subtree: true });
  }
  function start() {
    run();
    mo = new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(run, 60); });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('beforeprint', run);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
