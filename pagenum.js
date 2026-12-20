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
            var rb = box(cssText, 'right');
            if (lb !== null && hasText(lb) && !info.L) info.L = { text: resolve(lb), ref: lb };
            if (rb !== null && hasText(rb) && !info.R) info.R = { text: resolve(rb), ref: rb };
            ['left', 'right', 'center'].forEach(function (p) { var bx = box(cssText, p); if (bx !== null && hasText(bx)) info.boxes = true; }); /* 내용이 비어 있는 박스(머리글 끄기용)는 제외 */
            var mb = px(r.style && r.style.marginBottom);
            if (mb !== null && (info.bottom === null || mb > info.bottom)) info.bottom = mb;
            var szm = /(?:^|[;{\s])size\s*:\s*([^;}]+)/i.exec(cssText);
            if (cb !== null && /counter\(\s*pages\s*\)/.test(cb) && !info.C) info.C = { ref: cb };
            info.rules.push({ sel: (r.selectorText || '').trim(), text: cssText, size: szm ? szm[1].trim() : '', ml: px(r.style && r.style.marginLeft), mr: px(r.style && r.style.marginRight) });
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
  function resolve(ref) { /* 박스 content 의 글자(문자열 + var()) 를 풀어 실제 글자로 */
    var c = contentOf(ref).replace(/var\(\s*(--[\w-]+)\s*\)/g, function (m, v) { return getComputedStyle(document.documentElement).getPropertyValue(v) || '""'; }), out = '';
    c.replace(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g, function (m, a, b) { out += (a !== undefined ? a : b); return m; });
    return out.replace(/\\([0-9a-f]{1,6})\s?/gi, '\u00a0').replace(/\\(.)/g, '$1');
  }
  var cv = document.createElement('canvas').getContext('2d');
  function measure(o) { /* 박스 글꼴로 글자 폭(px) 측정 */
    var ref = o.ref, m = /(?:^|[;\s])font(?:-size)?\s*:[^;]*?([\d.]+)(pt|px|mm)/i.exec(ref) || [], n = parseFloat(m[1]) || 8, u = m[2] || 'pt';
    var sz = u === 'pt' ? n * 96 / 72 : u === 'mm' ? n * MM : n;
    var w = /(?:^|[;\s:])(bold|[1-9]00)(?=[\s;]|$)/i.exec(ref); w = w ? w[1] : '400';
    cv.font = w + ' ' + sz + 'px system-ui, "Malgun Gothic", sans-serif';
    return cv.measureText(o.text.trim()).width;
  }
  /* 쪽 크기(px) : @page size 해석 (기본 A4 세로) */
  function pageW(size) {
    var t = (size || 'A4').toLowerCase(), land = /landscape/.test(t), w = 794, h = 1123, m;
    if (/a3/.test(t)) { w = 1123; h = 1587; } else if (/a5/.test(t)) { w = 559; h = 794; } else if (/b5/.test(t)) { w = 665; h = 945; }
    else if (/letter/.test(t)) { w = 816; h = 1056; } else if (/legal/.test(t)) { w = 816; h = 1344; }
    else if ((m = /([\d.]+(?:mm|cm|px|pt|in))\s+([\d.]+(?:mm|cm|px|pt|in))/.exec(t))) { w = px(m[1]); h = px(m[2]); }
    else if ((m = /^([\d.]+(?:mm|cm|px|pt|in))$/.exec(t.trim()))) { w = h = px(m[1]); }
    return land ? Math.max(w, h) : Math.min(w, h);
  }
  /* 담당자 정보(왼쪽)와 copyright(오른쪽) 사이 빈 곳의 정확한 가운데에 번호를 놓는다.
     (Chrome 은 가운데 칸을 쪽 중앙에 고정하므로, 가운데 칸을 줄 전체 폭으로 펴고 번호가 올 자리만큼 왼쪽 안쪽 여백을 준다) */
  function gapCss(info) {
    if (!info.L || !info.R || !info.L.text.trim() || !info.R.text.trim()) return '';
    var lm = measure(info.L), rm = measure(info.R);
    var nw = measure({ text: '-00/00-', ref: ((info.C && info.C.ref) || info.R.ref).replace(/font-weight\s*:[^;]*;?/i, '') + ';font-weight:700' });
    var def = null; info.rules.forEach(function (r) { if (!r.sel) def = r; });
    var seen = {}, out = [];
    var list = info.rules.slice(); if (!def) list.unshift({ sel: '', text: '' });
    list.forEach(function (r) {
      if (r.sel && !/^[A-Za-z_][\w-]*$/.test(r.sel)) return;
      if (seen[r.sel]) return; seen[r.sel] = 1;
      var size = r.size || (def && def.size) || 'A4', ml = r.ml !== null && r.ml !== undefined ? r.ml : (def && def.ml != null ? def.ml : 10 * MM), mr = r.mr !== null && r.mr !== undefined ? r.mr : (def && def.mr != null ? def.mr : 10 * MM);
      if (!ml && ml !== 0) ml = 10 * MM; if (!mr && mr !== 0) mr = 10 * MM;
      var W = pageW(size) - ml - mr, mid = (lm + (W - rm)) / 2;
      var Wc = Math.round(Math.abs(lm - rm) + nw + 24); /* 가운데 칸은 쪽 중앙에 놓이므로, 번호 자리까지 닿을 만큼만 넓힌다 */
      var P = Math.max(0, Math.round(mid - nw / 2 - (W - Wc) / 2));
      out.push('@page' + (r.sel ? ' ' + r.sel : '') + '{@bottom-left{width:auto}@bottom-right{width:auto}@bottom-center{box-sizing:border-box;width:' + Wc + 'px;text-align:left;padding-left:' + P + 'px;background:none}}');
    });
    return out.join('\n');
  }
  var PNC = '"-" counter(page) "/" counter(pages) "-"';
  function ruleCss(rule) {
    var t = rule.text, L = box(t, 'left'), R = box(t, 'right'), C = box(t, 'center');
    if (C !== null && /counter\(\s*pages\s*\)/.test(C)) return ''; /* 페이지가 이미 -현재/전체- 를 직접 인쇄하면 건드리지 않는다(중복 방지) */
    var sel = /^[A-Za-z_][\w-]*$/.test(rule.sel) ? ' ' + rule.sel : (rule.sel ? '' : '');
    if (rule.sel && !/^[A-Za-z_][\w-]*$/.test(rule.sel)) return ''; /* :first 등은 건너뜀 */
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
    if (info.own && !rep) { /* 페이지가 -현재/전체- 를 직접 인쇄 : 칸 폭만 조정해 담당자 정보와 copyright 의 정확한 중간에 오게 한다 */
      var g = gapCss(info); if (!g) return;
      var e2 = document.createElement('style'); e2.id = STY; e2.setAttribute('media', 'print'); e2.textContent = g;
      document.head.appendChild(e2); return;
    }
    var rules = info.rules.length ? info.rules : [{ sel: '', text: '' }];
    var css = rules.map(ruleCss).filter(Boolean);
    if (info.rules.length && !info.rules.some(function (r) { return !r.sel; })) css.unshift(ruleCss({ sel: '', text: '' }));
    if (!rep) { var gc = gapCss(info); if (gc) css.push(gc); }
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
      '.pgn{position:absolute}';
    document.head.appendChild(el);
  }
  /* 시트형 : 번호를 담당자 정보 글자 끝과 copyright 글자 시작의 정확한 가운데에 놓는다(담당자 정보가 없으면 줄의 가운데) */
  function textBox(el) { var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }
  function place(p, e, sp) {
    var pr = p.getBoundingClientRect(); if (!pr.width) return;
    var ct = p.querySelector('[data-ct]');
    if (!ct) {
      for (var i = 0; i < p.children.length; i++) {
        var k = p.children[i];
        if (k === sp || k === e || k.contains(e) || e.contains(k) || k.classList.contains('pgn') || PN.test(k.textContent) || !k.textContent.trim()) continue;
        ct = k; break;
      }
    }
    var cr = textBox(e), left = pr.left, right = pr.right, hasCt = false;
    if (ct && ct.textContent.trim() && getComputedStyle(ct).display !== 'none') { var tb = textBox(ct); if (tb.width) { left = tb.right; right = cr.left; hasCt = true; } }
    var mid = (left + right) / 2;
    if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
    sp.style.position = 'absolute'; sp.style.margin = '0'; sp.style.flex = 'none';
    sp.style.left = ((mid - pr.left) / pr.width * 100).toFixed(2) + '%';
    sp.style.transform = 'translateX(-50%)';
    sp.style.top = (e.getBoundingClientRect().top - pr.top - (parseFloat(getComputedStyle(p).borderTopWidth) || 0)) + 'px';
  }
  function sheetMode(els) {
    injectCss();
    var N = els.length;
    els.forEach(function (e, i) {
      var p = e.parentElement; if (!p) return;
      var txt = fmt(i + 1, N), sp = null;
      var kids = p.querySelectorAll('.pn,.pgn,[class*="pn"]');
      for (var k = 0; k < kids.length; k++) {
        var q = kids[k];
        if (q === e || q.contains(e) || e.contains(q)) continue;
        if (q.classList.contains('pgn') || PN.test(q.textContent)) { sp = q; break; }
      }
      if (!sp) {
        sp = document.createElement('span'); sp.className = 'pgn'; sp.setAttribute('data-new', '');
        p.insertBefore(sp, e.nextSibling);
      }
      var ecs = getComputedStyle(e);
      sp.style.font = ecs.font; sp.style.color = ecs.color; sp.style.lineHeight = ecs.lineHeight; sp.style.whiteSpace = 'nowrap';
      if (sp.textContent !== txt) sp.textContent = txt;
      place(p, e, sp);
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
