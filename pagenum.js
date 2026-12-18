/* pagenum.js - 인쇄 쪽번호 공통 표시 : 하단 copyright 라인에 '-현재쪽/전체쪽-' (예: -1/8-)
   - 위치 : 담당자 정보(왼쪽)와 copyright(오른쪽) 사이 중앙. 담당자 정보를 인쇄하지 않을 때도 그 라인의 중앙.
   - 인쇄 전용 : 화면에는 새로 표시하지 않습니다(이미 화면에 '1 / 2' 식 쪽표시가 있던 시트형 페이지는 같은 형식으로 바꿉니다).
   - 방식 A (쪽 여백 사용) : @page 하단 박스(@bottom-center)에 counter(page)/counter(pages)를 넣어 실제 인쇄 쪽수로 표시.
       · 페이지가 이미 @bottom-* 박스로 바닥글을 인쇄하는 경우, 또는 쪽 하단 여백이 있고 본문 안 바닥글이 1개 이하인 흐름형 문서
   - 방식 B (시트형) : 쪽마다 본문 안에 바닥글(copyright)이 있는 시트형 페이지는 바닥글 순서대로 -n/N- 을 바닥글 중앙에 넣습니다.
   - 사용법 : 페이지 끝에 <script src="pagenum.js"></script> (하위 폴더는 ../pagenum.js) 한 줄을 넣습니다.
   - 끄기 : 쪽번호를 넣지 않을 요소(또는 페이지)에는 data-pn-skip 속성을 둡니다(html 요소에 두면 페이지 전체 제외). */
(function () {
  var CP = /^\s*(?:ⓒ|©|\(C\))\s*(?:\d{4}|\{YEAR\})\s*\.\s*YOON HYUNCHUL,\s*ALL RIGHTS?\s+RESERVED\.?\s*$/i;
  var PN = /^\s*-?\s*\d+\s*\/\s*\d+\s*-?\s*$/;
  var STY = 'pagenum-style';
  var MM = 3.7795;

  function fmt(n, t) { return '-' + n + '/' + t + '-'; }
  function skipped() { return document.documentElement.getAttribute('data-pn-skip') !== null; }

  /* ---- 하단 copyright 요소(본문 안) 찾기 ---- */
  function cpEls() {
    var all = document.body ? document.body.getElementsByTagName('*') : [], hit = [];
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|NOSCRIPT)$/.test(e.tagName)) continue;
      if (e.closest && e.closest('[data-pn-skip],[data-cp-skip],[hidden]')) continue;
      if (e.classList && e.classList.contains('pgn')) continue;
      var t = e.textContent;
      if (!t || t.length > 120 || !CP.test(t)) continue;
      var inner = false;
      for (var c = 0; c < e.children.length; c++) { if (CP.test(e.children[c].textContent)) { inner = true; break; } }
      if (!inner) hit.push(e);
    }
    return hit;
  }

  /* ---- @page 규칙 읽기 ---- */
  function px(v) {
    var m = /^(-?[\d.]+)(mm|cm|px|pt|in)?$/.exec(String(v || '').trim());
    if (!m) return null;
    var n = parseFloat(m[1]), u = m[2] || 'px';
    return u === 'mm' ? n * MM : u === 'cm' ? n * MM * 10 : u === 'pt' ? n * 96 / 72 : u === 'in' ? n * 96 : n;
  }
  function pageInfo() {
    var info = { boxes: false, bottom: null, rules: [], own: false, leftText: false };
    function walk(rules) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        try {
          if (r.type === 6) { /* CSSPageRule */
            var cssText = r.cssText || '';
            var cb = box(cssText, 'center'), lb = box(cssText, 'left');
            if (cb !== null && /counter\(\s*pages\s*\)/.test(cb)) info.own = true;
            if (lb !== null && hasText(lb)) info.leftText = true;
            ['left', 'right', 'center'].forEach(function (p) { var bx = box(cssText, p); if (bx !== null && hasText(bx)) info.boxes = true; }); /* 내용이 비어 있는 박스(머리글 끄기용)는 제외 */
            var mb = px(r.style && r.style.marginBottom);
            if (mb !== null && (info.bottom === null || mb > info.bottom)) info.bottom = mb;
            info.rules.push({ sel: (r.selectorText || '').trim(), text: cssText });
          } else if (r.cssRules && (r.type === 4 || r.type === 12)) { /* @media / @supports */
            if (r.type === 4 && r.media && r.media.mediaText && !/print|all/.test(r.media.mediaText)) continue;
            walk(r.cssRules);
          }
        } catch (x) {}
      }
    }
    for (var s = 0; s < document.styleSheets.length; s++) {
      var sh = document.styleSheets[s];
      if (sh.ownerNode && sh.ownerNode.id === STY) continue;
      try { walk(sh.cssRules); } catch (x) {}
    }
    return info;
  }

  /* ---- 방식 A : @page 하단 박스 ---- */
  function box(text, pos) { var m = new RegExp('@bottom-' + pos + '\\s*\\{([^}]*)\\}', 'i').exec(text); return m ? m[1] : null; }
  function prop(ref, name) { var m = new RegExp('(?:^|[;\\s])' + name + '\\s*:\\s*([^;]+)', 'i').exec(ref || ''); return m ? m[1].trim() : ''; }
  function contentOf(ref) { var m = /(?:^|[;\s])content\s*:\s*((?:"[^"]*"|'[^']*'|[^;}])+)/i.exec(ref || ''); return m ? m[1].trim() : ''; }
  function hasText(ref) { /* 박스 content 가 실제 글자를 내는지(var() 는 현재 값으로 풀어 본다) */
    var c = contentOf(ref); if (!c) return false;
    c = c.replace(/var\(\s*(--[\w-]+)\s*\)/g, function (m, v) { return getComputedStyle(document.documentElement).getPropertyValue(v) || ''; });
    c = c.replace(/"[^"]*"|'[^']*'/g, function (q) { return q.slice(1, -1).trim() ? 'X' : ''; });
    return /X|counter|attr|url/.test(c);
  }
  function styleFrom(ref) {
    var fs = (/font-size\s*:\s*([\d.]+(?:px|pt|mm))/i.exec(ref || '') || [])[1] || (/font\s*:[^;]*?([\d.]+(?:px|pt))/i.exec(ref || '') || [])[1] || '8pt';
    var bt = prop(ref, 'border-top'), pt = prop(ref, 'padding-top'), bg = prop(ref, 'background');
    return 'font-family:system-ui,\'Malgun Gothic\',sans-serif;font-size:' + fs + ';font-weight:' + (prop(ref, 'font-weight') || '700') + ';color:' + (prop(ref, 'color') || '#111') + ';white-space:nowrap;vertical-align:' + (prop(ref, 'vertical-align') || 'middle') + ';' +
      (bt ? 'border-top:' + bt + ';' : '') + (pt ? 'padding-top:' + pt + ';' : '') + (bg ? 'background:' + bg + ';' : '');
  }
  var PNC = '"-" counter(page) "/" counter(pages) "-"';
  function ruleCss(rule) {
    var t = rule.text, L = box(t, 'left'), R = box(t, 'right'), C = box(t, 'center');
    if (C !== null && /counter\(\s*pages\s*\)/.test(C)) return ''; /* 페이지가 이미 -현재/전체- 를 직접 인쇄하면 건드리지 않는다(중복 방지) */
    var sel = /^[A-Za-z_][\w-]*$/.test(rule.sel) ? ' ' + rule.sel : (rule.sel ? '' : '');
    if (rule.sel && !/^[A-Za-z_][\w-]*$/.test(rule.sel)) return ''; /* :first 등은 건너뜀 */
    /* 담당자 정보를 인쇄하는 경우 : 담당자 정보와 copyright 사이(copyright 바로 앞)에 쪽번호 */
    if (R !== null && L !== null && hasText(L) && !/@bottom-center/.test(t)) {
      var rc = contentOf(R);
      if (rc) return '@page' + sel + '{@bottom-right{content:' + PNC + ' "\\00a0\\00a0\\00a0\\00a0" ' + rc + '}}';
    }
    /* 담당자 정보를 인쇄하지 않거나 바닥글 박스가 없는 경우 : 라인의 중앙 */
    var ref = (R !== null ? R : (L !== null ? L : (C !== null ? C : '')));
    return '@page' + sel + '{@bottom-center{content:' + PNC + ';text-align:center;' + styleFrom(ref) + '}}';
  }
  /* 바닥글이 쪽마다 반복되는 구조(표의 tfoot, position:fixed)이면 쪽번호를 쪽 하단 여백 박스에 넣는다.
     바닥글 아래 여백(margin-bottom)을 그대로 쪽 하단 여백으로 옮겨 본문 높이는 변하지 않게 한다. */
  function repeated(e) {
    var rep = !!e.closest('tfoot'), n = e;
    while (!rep && n && n !== document.body) { if (getComputedStyle(n).position === 'fixed') rep = true; n = n.parentElement; }
    if (!rep) return null;
    var blk = e.closest('footer') || e.parentElement, mb = parseFloat(getComputedStyle(blk).marginBottom) || 0;
    if (mb < 2.5 * MM) return null;
    return { blk: blk, mb: mb / MM };
  }

  function injectMargin(info, rep) {
    var old = document.getElementById(STY); if (old) old.parentNode.removeChild(old);
    if (info.own && !rep) { /* 페이지가 -현재/전체- 를 직접 인쇄 : 담당자 정보가 길어 번호와 겹치지 않도록 칸 폭만 조정 */
      if (!info.leftText) return;
      var sl = ['']; info.rules.forEach(function (r) { if (/^[A-Za-z_][\w-]*$/.test(r.sel)) sl.push(' ' + r.sel); });
      var e2 = document.createElement('style'); e2.id = STY; e2.setAttribute('media', 'print');
      e2.textContent = sl.map(function (x) { return '@page' + x + '{@bottom-left{width:40%;white-space:normal;line-height:1.3}@bottom-center{width:20%}@bottom-right{width:40%}}'; }).join('\n');
      document.head.appendChild(e2); return;
    }
    var rules = info.rules.length ? info.rules : [{ sel: '', text: '' }];
    var css = rules.map(ruleCss).filter(Boolean);
    if (info.rules.length && !info.rules.some(function (r) { return !r.sel; })) css.unshift(ruleCss({ sel: '', text: '' }));
    if (!css.length && !rep) { var o = document.getElementById(STY); if (o) o.parentNode.removeChild(o); return; }
    if (rep) {
      var sels = ['']; info.rules.forEach(function (r) { if (/^[A-Za-z_][\w-]*$/.test(r.sel)) sels.push(' ' + r.sel); });
      rep.blk.setAttribute('data-pn-rep', '');
      css.push(sels.map(function (x) { return '@page' + x + '{margin-bottom:' + rep.mb.toFixed(2) + 'mm}'; }).join('\n'));
      css.push('[data-pn-rep]{margin-bottom:0!important}');
    }
    var el = document.createElement('style'); el.id = STY; el.setAttribute('media', 'print'); el.textContent = css.join('\n');
    document.head.appendChild(el);
  }

  /* ---- 방식 B : 시트형(본문 안 바닥글) ---- */
  function injectCss() {
    if (document.getElementById(STY + '-b')) return;
    var el = document.createElement('style'); el.id = STY + '-b';
    el.textContent = '@media screen{.pgn[data-new]{display:none!important}}' +
      '.pgn{font-weight:700;white-space:nowrap;text-align:center;pointer-events:none}' +
      '.pgn[data-abs]{position:absolute;left:50%;transform:translateX(-50%)}';
    document.head.appendChild(el);
  }
  function sheetMode(els) {
    injectCss();
    var N = els.length;
    els.forEach(function (e, i) {
      var p = e.parentElement; if (!p) return;
      var txt = fmt(i + 1, N), done = false;
      /* 이미 있는 '1 / 2' 식 쪽표시는 새 형식으로 바꾼다 */
      var kids = p.querySelectorAll('.pn,.pgn,[class*="pn"]');
      for (var k = 0; k < kids.length; k++) {
        var q = kids[k];
        if (q === e || q.contains(e) || e.contains(q)) continue;
        if (q.classList.contains('pgn') || PN.test(q.textContent)) {
          if (q.textContent !== txt) q.textContent = txt;
          done = true; break;
        }
      }
      if (done) return;
      var cs = getComputedStyle(p), sp = p.querySelector(':scope > .pgn');
      if (!sp) {
        sp = document.createElement('span'); sp.className = 'pgn'; sp.setAttribute('data-new', '');
        if (/flex/.test(cs.display)) { p.insertBefore(sp, e); }
        else {
          if (cs.position === 'static') p.style.position = 'relative';
          sp.setAttribute('data-abs', '');
          p.insertBefore(sp, e.nextSibling);
        }
      }
      var ecs = getComputedStyle(e);
      sp.style.font = ecs.font; sp.style.color = ecs.color; sp.style.lineHeight = ecs.lineHeight;
      if (sp.hasAttribute('data-abs')) sp.style.top = e.offsetTop + 'px';
      if (sp.textContent !== txt) sp.textContent = txt;
    });
  }

  function refresh() {
    if (skipped() || !document.body) return;
    var info = pageInfo(), els = cpEls();
    var flowBottom = info.bottom === null ? true : info.bottom >= 6 * MM; /* @page 하단 여백 6mm 이상(또는 기본 여백) */
    var rep = els.length === 1 && !info.boxes && !flowBottom ? repeated(els[0]) : null;
    if (rep) {
      injectMargin(info, rep);
      document.querySelectorAll('.pgn').forEach(function (n) { n.parentNode && n.parentNode.removeChild(n); });
    } else if (info.boxes || (els.length <= 1 && flowBottom)) {
      injectMargin(info);
      document.querySelectorAll('.pgn').forEach(function (n) { n.parentNode && n.parentNode.removeChild(n); });
    } else if (els.length) {
      var old = document.getElementById(STY); if (old) old.parentNode.removeChild(old);
      sheetMode(els);
    }
  }

  window.__pagenum = { refresh: refresh, cpEls: cpEls, pageInfo: pageInfo };
  var timer = 0;
  var busy = false;
  function later() { if (busy) return; busy = true; try { refresh(); } catch (x) {} busy = false; }
  function start() {
    refresh();
    window.addEventListener('beforeprint', refresh);
    try {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) {
          var t = ms[i].target; if (t && t.nodeType === 1 && t.classList && t.classList.contains('pgn')) continue;
          later(); return;
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
