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
  function vt(e) { var t = e.innerText; return typeof t === 'string' && t ? t : e.textContent; }   /* 숨은 요소(display:none)는 제외한 보이는 글 */
  function cpEls() {
    var all = document.body ? document.body.getElementsByTagName('*') : [], hit = [];
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|NOSCRIPT)$/.test(e.tagName)) continue;
      if (e.closest && e.closest('[data-pn-skip],[data-cp-skip],[hidden]')) continue;
      if (e.classList && e.classList.contains('pgn')) continue;
      var t = vt(e);
      if (!t || t.length > 120 || !CP.test(t)) continue;
      var inner = false;
      for (var c = 0; c < e.children.length; c++) { if (CP.test(vt(e.children[c]))) { inner = true; break; } }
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
            info.rules.push({ sel: (r.selectorText || '').trim(), text: cssText, size: szm ? szm[1].trim() : '', mb: px(r.style && r.style.marginBottom), ml: px(r.style && r.style.marginLeft), mr: px(r.style && r.style.marginRight) });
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
  /* 박스 글꼴(굵기·크기·글꼴모음)을 읽는다. 글꼴모음이 없으면 문서 기본 글꼴(쪽 여백 박스는 이를 상속) */
  function fontOf(ref) {
    ref = ref || '';
    var f = { w: '400', px: 8 * 96 / 72, fam: '' };
    var m = /(?:^|[;\s{])font\s*:\s*([^;}]+)/i.exec(ref);
    if (m) {
      var v = m[1], wm = /(?:^|\s)(bold|bolder|[1-9]00)(?=\s)/i.exec(v), sm = /([\d.]+)(pt|px|mm)(?:\s*\/\s*[^\s]+)?(?:\s+(.*))?$/i.exec(v);
      if (wm) f.w = /bold/i.test(wm[1]) ? '700' : wm[1];
      if (sm) { f.px = u2px(parseFloat(sm[1]), sm[2]); if (sm[3]) f.fam = sm[3].trim(); }
    }
    var fs = /(?:^|[;\s{])font-size\s*:\s*([\d.]+)(pt|px|mm)/i.exec(ref); if (fs) f.px = u2px(parseFloat(fs[1]), fs[2]);
    var fw = /(?:^|[;\s{])font-weight\s*:\s*(bold|bolder|[1-9]00)/i.exec(ref); if (fw) f.w = /bold/i.test(fw[1]) ? '700' : fw[1];
    var ff = /(?:^|[;\s{])font-family\s*:\s*([^;}]+)/i.exec(ref); if (ff) f.fam = ff[1].trim();
    if (!f.fam) f.fam = getComputedStyle(document.documentElement).fontFamily || 'sans-serif';
    return f;
  }
  function u2px(n, u) { return u === 'pt' ? n * 96 / 72 : u === 'mm' ? n * MM : n; }
  var mspan = null;
  function mw(text, f) { /* 실제 인쇄 글꼴과 같은 결과를 내도록 화면 밖 요소로 잰다(canvas 는 언어별 글꼴 대체가 달라 오차가 남) */
    if (!mspan || !mspan.parentNode) { mspan = document.createElement('span'); mspan.setAttribute('data-pn-skip', ''); mspan.setAttribute('aria-hidden', 'true'); mspan.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;letter-spacing:normal;word-spacing:normal;text-transform:none;padding:0;margin:0;border:0'; document.documentElement.appendChild(mspan); }
    mspan.style.fontFamily = f.fam; mspan.style.fontSize = f.px + 'px'; mspan.style.fontWeight = f.w; mspan.textContent = text;
    return mspan.getBoundingClientRect().width;
  }
  function styleFrom(ref) {
    var f = fontOf(ref), fs = (/font-size\s*:\s*([\d.]+(?:px|pt|mm))/i.exec(ref || '') || [])[1] || (/font\s*:[^;]*?([\d.]+(?:px|pt))/i.exec(ref || '') || [])[1] || '8pt';
    var bt = prop(ref, 'border-top'), pt = prop(ref, 'padding-top'), bg = prop(ref, 'background');
    return 'font-family:' + f.fam + ';font-size:' + fs + ';font-weight:' + (prop(ref, 'font-weight') || '700') + ';color:' + (prop(ref, 'color') || '#111') + ';white-space:nowrap;vertical-align:' + (prop(ref, 'vertical-align') || 'middle') + ';' +
      (bt ? 'border-top:' + bt + ';' : '') + (pt ? 'padding-top:' + pt + ';' : '') + (bg ? 'background:' + bg + ';' : '');
  }
  function resolve(ref) { /* 박스 content 의 글자(문자열 + var()) 를 풀어 실제 글자로 */
    var c = contentOf(ref).replace(/var\(\s*(--[\w-]+)\s*\)/g, function (m, v) { return getComputedStyle(document.documentElement).getPropertyValue(v) || '""'; }), out = '';
    c.replace(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g, function (m, a, b) { out += (a !== undefined ? a : b); return m; });
    return out.replace(/\\([0-9a-f]{1,6})\s?/gi, '\u00a0').replace(/\\(.)/g, '$1');
  }
  var cv = document.createElement('canvas').getContext('2d');
  /* 쪽 크기(px) : @page size 해석 (기본 A4 세로) */
  function pageW(size) {
    var t = (size || 'A4').toLowerCase(), land = /landscape/.test(t), w = 794, h = 1123, m;
    if (/a3/.test(t)) { w = 1123; h = 1587; } else if (/a5/.test(t)) { w = 559; h = 794; } else if (/b5/.test(t)) { w = 665; h = 945; }
    else if (/letter/.test(t)) { w = 816; h = 1056; } else if (/legal/.test(t)) { w = 816; h = 1344; }
    else if ((m = /([\d.]+(?:mm|cm|px|pt|in))\s+([\d.]+(?:mm|cm|px|pt|in))/.exec(t))) { w = px(m[1]); h = px(m[2]); }
    else if ((m = /^([\d.]+(?:mm|cm|px|pt|in))$/.exec(t.trim()))) { w = h = px(m[1]); }
    return land ? Math.max(w, h) : Math.min(w, h);
  }
  var GAP = 8;   /* 번호 양옆 최소 간격(px) : 글꼴 폭 차이를 흡수 */
  /* 글자를 k 줄로 나눈다(띄어쓰기에서만 끊음, 가장 긴 줄이 최소가 되도록) */
  function balance(words, k, f) {
    var n = words.length; if (k >= n) k = n;
    var W = [], i, j;
    for (i = 0; i <= n; i++) { W[i] = []; for (j = i + 1; j <= n; j++) W[i][j] = mw(words.slice(i, j).join(' '), f); }
    var D = [], C = [];
    for (j = 0; j <= k; j++) { D[j] = []; C[j] = []; }
    for (i = 0; i <= n; i++) { D[0][i] = i === 0 ? 0 : Infinity; }
    for (j = 1; j <= k; j++) for (i = 1; i <= n; i++) {
      D[j][i] = Infinity;
      for (var t = j - 1; t < i; t++) { var v = Math.max(D[j - 1][t], W[t][i]); if (v < D[j][i]) { D[j][i] = v; C[j][i] = t; } }
    }
    var lines = [], e = n;
    for (j = k; j >= 1; j--) { var st = C[j][e]; lines.unshift(words.slice(st, e).join(' ')); e = st; }
    return lines;
  }
  /* 담당자 정보(왼쪽)와 copyright(오른쪽) 사이 빈 곳의 정확한 가운데에 번호를 놓는다.
     - 담당자 글자는 한 줄이면 한 줄, 번호가 들어갈 자리가 모자라면 2~3 줄로 나눠 글자와 겹치지 않게 한다.
     - Chrome 은 가운데 칸을 쪽 중앙에 고정하므로, 가운데 칸 폭과 왼쪽 안쪽 여백으로 번호 자리를 맞춘다. */
  function solve(W, text, rm, nw, fL, inL, inR) {
    inL = inL || 0; inR = inR || 0;
    var words = text.split(/\s+/).filter(Boolean), k, ls, r1, best = null;
    for (k = 1; k <= 3 && k <= words.length; k++) {
      ls = k === 1 ? [text] : balance(words, k, fL);
      r1 = 0; ls.forEach(function (l) { r1 = Math.max(r1, mw(l, fL)); }); r1 += inL;
      best = { k: ls.length, ls: ls, r1: r1 };
      if (W - inR - rm - r1 >= nw + 2 * GAP) break;
    }
    var xs = (best.r1 + W - inR - rm) / 2;
    var Wc = Math.round(Math.abs(2 * xs - W) + nw + 12);
    var cap = Math.floor(W - 2 * (rm + inR) - 4);              /* 오른쪽 칸이 copyright 폭보다 좁아지면 안 됨 */
    var rtl = false; if (Wc > cap) { rtl = true; Wc = Math.min(Wc, Math.floor(W - 4)); }   /* 오른쪽 칸이 copyright보다 좁아지면 direction:rtl 로 왼쪽으로 넘치게 한다 */
    var P = Math.round(xs - nw / 2 - (W - Wc) / 2); P = Math.max(0, Math.min(P, Wc - Math.ceil(nw)));
    best.Wc = Wc; best.rtl = rtl; best.P = P; best.PR = Math.max(0, Wc - P - Math.ceil(nw)); return best;
  }
  function rtlStr(t) { return '"\\202A ' + t.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '\\202C"'; }
  function cssStr(ls) { return '"' + ls.map(function (t) { return t.replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }).join('\\A ') + '"'; }
  function gapCss(info) {
    if (!info.L || !info.R || !info.L.text.trim() || !info.R.text.trim()) return '';
    var fL = fontOf(info.L.ref), fR = fontOf(info.R.ref), fN = fontOf((info.C && info.C.ref) || info.R.ref); fN.w = '700';
    var ltxt = info.L.text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    var rtxt = info.R.text.replace(/\u00a0/g, ' '); if (!/white-space\s*:\s*pre/i.test(info.R.ref)) rtxt = rtxt.replace(/\s+/g, ' '); var rm = mw(rtxt.trim(), fR), nw = mw('-00/00-', fN);
    var def = null; info.rules.forEach(function (r) { if (!r.sel) def = r; });
    var seen = {}, out = [];
    var list = info.rules.slice(); if (!def) list.unshift({ sel: '', text: '' });
    list.forEach(function (r) {
      if (r.sel && !/^[A-Za-z_][\w-]*$/.test(r.sel)) return;
      if (seen[r.sel]) return; seen[r.sel] = 1;
      var size = r.size || (def && def.size) || 'A4', ml = r.ml !== null && r.ml !== undefined ? r.ml : (def && def.ml != null ? def.ml : 10 * MM), mr = r.mr !== null && r.mr !== undefined ? r.mr : (def && def.mr != null ? def.mr : 10 * MM);
      if (!ml && ml !== 0) ml = 10 * MM; if (!mr && mr !== 0) mr = 10 * MM;
      var W = pageW(size) - ml - mr, sv = solve(W, ltxt, rm, nw, fL);
      var left = '@bottom-left{width:auto;white-space:' + (sv.k > 1 ? 'pre;content:' + cssStr(sv.ls) : 'nowrap') + '}';
      out.push('@page' + (r.sel ? ' ' + r.sel : '') + '{' + left + '@bottom-right{width:auto;' + (sv.rtl ? 'content:' + rtlStr(rtxt) + ';direction:rtl;white-space:pre;' : 'white-space:nowrap;') + 'text-align:right}@bottom-center{box-sizing:border-box;width:' + sv.Wc + 'px;text-align:center;white-space:nowrap;padding-left:' + sv.P + 'px;padding-right:' + sv.PR + 'px;background:none}}');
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
    if (!ref && document.body) { var bs = getComputedStyle(document.body); ref = 'font-family:' + bs.fontFamily + ';color:' + bs.color + ';'; }   /* 바닥글 칸이 없으면 본문 글꼴을 따른다(기본 Times 방지) */
    return '@page' + sel + '{@bottom-center{content:' + PNC + ';text-align:center;' + styleFrom(ref) + '}}';
  }
  /* ---- 방식 C : 본문 안 바닥글 한 곳(흐름형) 을 쪽 하단 바닥글(쪽 여백 박스)로 옮김 ----
     본문 안 바닥글은 쪽 번호(counter(page))를 같은 줄에 낼 수 없으므로, 인쇄할 때만 바닥글 줄을 숨기고
     [담당자 | -쪽/전체- | copyright] 를 매 쪽 하단 같은 위치(바닥글)에 같은 글꼴로 인쇄한다. */
  /* 요소의 '인쇄 때' 글꼴·색 : 화면 계산값에 @media print 규칙(나중에 나온 것이 우선)을 덧씌워 읽는다 */
  function pstyle(el) {
    var cs = getComputedStyle(el), o = { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, color: cs.color, letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight,
      btw: cs.borderTopWidth, bts: cs.borderTopStyle, btc: cs.borderTopColor, bg: cs.backgroundColor };
    var root = getComputedStyle(document.documentElement);
    function val(v) { return String(v || '').replace(/var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)/g, function (m, n) { return (cs.getPropertyValue(n) || root.getPropertyValue(n) || '').trim(); }).replace(/\s*!important\s*$/i, '').trim(); }
    function len(v) { var m = /^(-?[\d.]+)(pt|px|mm)$/.exec(v); return m ? u2px(parseFloat(m[1]), m[2]) + 'px' : null; }
    function apply(st) {
      var v;
      if ((v = st.getPropertyValue('font')) && (v = val(v))) {
        var wm = /(?:^|\s)(bold|bolder|[1-9]00)(?=\s)/i.exec(v), sm = /([\d.]+)(pt|px|mm)(?:\s*\/\s*([^\s]+))?(?:\s+(.*))?$/i.exec(v);
        if (wm) o.fontWeight = /bold/i.test(wm[1]) ? '700' : wm[1];
        if (sm) { o.fontSize = u2px(parseFloat(sm[1]), sm[2]) + 'px'; if (sm[3]) o.lineHeight = /^[\d.]+$/.test(sm[3]) ? (parseFloat(sm[3]) * u2px(parseFloat(sm[1]), sm[2])) + 'px' : (len(sm[3]) || o.lineHeight); if (sm[4]) o.fontFamily = sm[4]; }
      }
      if ((v = val(st.getPropertyValue('font-size'))) && len(v)) o.fontSize = len(v);
      if ((v = val(st.getPropertyValue('font-weight')))) o.fontWeight = /bold/i.test(v) ? '700' : v;
      if ((v = val(st.getPropertyValue('font-family')))) o.fontFamily = v;
      if ((v = val(st.getPropertyValue('font-style')))) o.fontStyle = v;
      if ((v = val(st.getPropertyValue('color'))) && !/^(inherit|initial|currentcolor)$/i.test(v)) o.color = v;
      if ((v = val(st.getPropertyValue('line-height')))) o.lineHeight = /^[\d.]+$/.test(v) ? (parseFloat(v) * parseFloat(o.fontSize)) + 'px' : (len(v) || o.lineHeight);
      if ((v = val(st.getPropertyValue('letter-spacing'))) && (len(v) || v === 'normal')) o.letterSpacing = len(v) || 'normal';
    }
    function walk(rules, inPrint) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        try {
          if (r.type === 1) { if (inPrint && el.matches(r.selectorText)) apply(r.style); }
          else if (r.type === 4 && r.cssRules) { var mt = (r.media && r.media.mediaText) || ''; if (/(^|[\s,(])print\b/.test(mt) && !/not\s+print/.test(mt)) walk(r.cssRules, true); }
          else if (r.type === 12 && r.cssRules) walk(r.cssRules, inPrint);
        } catch (x) {}
      }
    }
    for (var si = 0; si < document.styleSheets.length; si++) { var sh = document.styleSheets[si]; if (sh.ownerNode && /^pagenum-style/.test(sh.ownerNode.id || '')) continue; try { walk(sh.cssRules, false); } catch (x) {} }
    return o;
  }
  function csBox(cs, bold) {
    return 'font-family:' + cs.fontFamily + ';font-size:' + cs.fontSize + ';font-weight:' + (bold ? '700' : cs.fontWeight) + ';font-style:' + cs.fontStyle + ';color:' + cs.color + ';letter-spacing:' + (cs.letterSpacing === 'normal' ? 'normal' : cs.letterSpacing) + ';line-height:' + (cs.lineHeight === 'normal' ? 'normal' : cs.lineHeight) + ';white-space:nowrap;vertical-align:middle;';
  }
  function relocate(e, info) {
    var p = e.parentElement; if (!p) return null;
    var ct = p.querySelector('[data-ct]');
    if (!ct && p !== document.body && p !== document.documentElement && p.textContent.length < 300) { for (var i = 0; i < p.children.length; i++) { var k = p.children[i]; if (k === e || k.contains(e) || e.contains(k) || k.classList.contains('pgn') || PN.test(k.textContent) || !k.textContent.trim()) continue; ct = k; break; } }
    if (ct && (ct.contains(e) || e.contains(ct))) ct = null;
    var kids = [], lw = null, rw = null;
    for (var j = 0; j < p.children.length; j++) { var c = p.children[j]; if (c.classList.contains('pgn') || PN.test(c.textContent.trim())) continue; kids.push(c); if (ct && (c === ct || c.contains(ct))) lw = c; if (c === e || c.contains(e)) rw = c; }
    var hideEls, rowEl = null;
    if (rw && p.textContent.length < 220 && kids.length === (lw ? 2 : 1) && lw !== rw) { hideEls = [p]; rowEl = p; }
    else { hideEls = [e]; if (ct) hideEls.push(ct); }
    var pcs = pstyle(p), ecs = pstyle(e), ccs = ct ? pstyle(ct) : ecs;
    var hide = document.documentElement.classList.contains('slgct-nop') || !ct || !ct.textContent.trim();
    var lh = function (cs) { var l = parseFloat(cs.lineHeight); return isNaN(l) ? (parseFloat(cs.fontSize) || 12) * 1.3 : l; };
    var bt = rowEl && parseFloat(pcs.btw) > 0 && pcs.bts !== 'none' ? pcs.btw + ' ' + pcs.bts + ' ' + pcs.btc : '';
    var bg = rowEl && !/rgba\(0, 0, 0, 0\)|transparent/.test(pcs.bg) ? pcs.bg : '';
    var inL = 0, inR = 0, insOk = true;
    if (rowEl && info.repMode) {
      var W0 = info.repW, rr = p.getBoundingClientRect(), R = p.parentElement; insOk = false;
      while (R && R !== document.documentElement) { var rc = R.getBoundingClientRect(); if (Math.abs(rc.width - W0) <= 3) { insOk = true; inL = Math.max(0, Math.round(rr.left - rc.left)); inR = Math.max(0, Math.round(rc.right - rr.right)); break; } R = R.parentElement; }
    }
    return { insOk: insOk, inL: inL, inR: inR, hideEls: hideEls, ct: hide ? '' : ct.textContent.replace(/\s+/g, ' ').trim(), cp: vt(e).replace(/\s+/g, ' ').trim(),
      sL: csBox(ccs), sR: csBox(ecs), sN: csBox(ecs, true), fL: { w: ccs.fontWeight, px: parseFloat(ccs.fontSize), fam: ccs.fontFamily }, fR: { w: ecs.fontWeight, px: parseFloat(ecs.fontSize), fam: ecs.fontFamily },
      bt: bt, bg: bg, lh: lh(ccs), h: rowEl ? p.getBoundingClientRect().height : Math.max(lh(ccs), lh(ecs)) };
  }
  function synthCss(info, sy) {
    var def = null; info.rules.forEach(function (r) { if (!r.sel) def = r; });
    var seen = {}, out = [], list = info.rules.slice(); if (!def) list.unshift({ sel: '', text: '' });
    var nw = mw('-00/00-', { w: '700', px: sy.fR.px, fam: sy.fR.fam }), rm = mw(sy.cp, sy.fR);
    list.forEach(function (r) {
      if (r.sel && !/^[A-Za-z_][\w-]*$/.test(r.sel)) return;
      if (seen[r.sel]) return; seen[r.sel] = 1;
      var size = r.size || (def && def.size) || 'A4';
      var ml = r.ml != null ? r.ml : (def && def.ml != null ? def.ml : null), mr = r.mr != null ? r.mr : (def && def.mr != null ? def.mr : null);
      var forceM = ml === null || mr === null; if (ml === null) ml = 10 * MM; if (mr === null) mr = 10 * MM;
      var W = pageW(size) - ml - mr, sv, lcss;
      var base = 'border-top:' + (sy.bt || 'none') + ';' + (sy.bg ? 'background:' + sy.bg + ';' : '') + 'padding-top:0;';
      var mb = r.mb != null ? r.mb : (def && def.mb != null ? def.mb : 10 * MM);
      var k = 1;
      if (sy.ct) {
        sv = solve(W, sy.ct, rm, nw, sy.fL, sy.inL, sy.inR); k = sv.k;
        lcss = '@bottom-left{content:' + cssStr(sv.ls) + ';' + sy.sL + base + 'width:auto;text-align:left;padding-left:' + (sy.inL || 0) + 'px;white-space:' + (sv.k > 1 ? 'pre' : 'nowrap') + '}' +
          '@bottom-center{content:' + PNC + ';' + sy.sN + base + 'box-sizing:border-box;width:' + sv.Wc + 'px;text-align:center;padding-left:' + sv.P + 'px;padding-right:' + sv.PR + 'px;background:none' + (sy.bg ? ';background:' + sy.bg : '') + '}';
      } else {
        lcss = '@bottom-left{content:"";' + sy.sL + base + 'width:auto;padding-left:' + (sy.inL || 0) + 'px}' + '@bottom-center{content:' + PNC + ';' + sy.sN + base + 'width:auto;text-align:center}';
      }
      var need = Math.ceil(k * sy.lh + 14), M = Math.max(mb, Math.min(need * 1.0, 40 * MM));
      if (sy.rowH) M = Math.max(M, sy.rowH);
      out.push('@page' + (r.sel ? ' ' + r.sel : '') + '{' + (forceM ? 'margin-left:10mm;margin-right:10mm;' : '') + 'margin-bottom:' + (M / MM).toFixed(2) + 'mm;' + lcss +
        '@bottom-right{content:' + (sy.ct && sv && sv.rtl ? rtlStr(sy.cp) + ';direction:rtl' : cssStr([sy.cp])) + ';' + sy.sR + base + 'width:auto;text-align:right;padding-right:' + (sy.inR || 0) + 'px}}');
    });
    return out.join('\n') + '\n[data-pn-hide]{display:none!important}';
  }
  function injectSynth(info, sy) {
    var old = document.getElementById(STY); if (old) old.parentNode.removeChild(old);
    var el = document.createElement('style'); el.id = STY; el.setAttribute('media', 'print'); el.textContent = synthCss(info, sy);
    document.head.appendChild(el);
    sy.hideEls.forEach(function (n) { n.setAttribute('data-pn-hide', ''); });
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
      '.pgn{position:absolute}' +
      /* 담당자 정보가 번호 자리까지 침범할 때 : 인쇄에서만 담당자 정보를 2~3 줄로 접는다 */
      '@media print{[data-pn-w]{white-space:normal!important;word-break:keep-all!important;max-width:var(--pn-w)!important;display:inline-block!important}' +
      /* 바닥글 한 줄을 [담당자 | 번호 | copyright] 3칸으로 : 가운데 칸이 담당자 글자 끝과 copyright 시작 사이를 정확히 채우고 번호는 그 칸의 가운데,
         담당자 글자가 길면 그 칸만 줄어 글자가 2~3 줄로 접힌다(번호와 겹치지 않음). 담당자 정보를 인쇄하지 않으면 번호는 줄의 가운데. */
      '[data-pn-row]{display:grid!important;align-items:center!important;column-gap:0!important;row-gap:0!important;justify-content:normal!important;flex-wrap:nowrap!important}' +
      '[data-pn-row=gap]{grid-template-columns:minmax(0,var(--pn-cw,max-content)) minmax(var(--pn-nw,60px),1fr) max-content!important}' +
      '[data-pn-row=center]{grid-template-columns:minmax(0,1fr) max-content minmax(0,1fr)!important}' +
      '[data-pn-row]>[data-pn-l]{grid-column:1!important;grid-row:1!important;white-space:normal!important;word-break:keep-all!important;min-width:0!important;max-width:none!important;margin:0!important;justify-self:start!important;text-align:left!important;width:auto!important;float:none!important}' +
      '[data-pn-row]>[data-pn-n]{grid-column:2!important;grid-row:1!important;position:static!important;left:auto!important;top:auto!important;transform:none!important;margin:0!important;justify-self:center!important;text-align:center!important;display:block!important;float:none!important}' +
      '[data-pn-row]>[data-pn-r]{grid-column:3!important;grid-row:1!important;margin:0!important;justify-self:end!important;white-space:nowrap!important;text-align:right!important;float:none!important}}';
    document.head.appendChild(el);
  }
  function textBox(el) { var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }
  function fontOfEl(el) { var c = getComputedStyle(el); return { w: c.fontWeight, px: parseFloat(c.fontSize) || 12, fam: c.fontFamily }; }
  function lineH(el) { var c = getComputedStyle(el), l = parseFloat(c.lineHeight); return isNaN(l) ? (parseFloat(c.fontSize) || 12) * 1.25 : l; }
  /* 시트형 : 번호를 담당자 정보 글자 끝과 copyright 글자 시작의 정확한 가운데에 놓는다(담당자 정보가 없으면 줄의 가운데).
     담당자 정보가 번호 자리까지 닿으면 인쇄할 때 2~3 줄로 접어 글자와 겹치지 않게 한다. */
  /* 바닥글 줄이 [담당자][번호][copyright] 로만 이루어졌으면 CSS 격자로 배치(인쇄 레이아웃 그대로 정확히 가운데) */
  function gridRow(p, ct, e, sp) {
    ['data-pn-row', 'data-pn-l', 'data-pn-n', 'data-pn-r'].forEach(function (a) { p.removeAttribute(a); for (var c = 0; c < p.children.length; c++) p.children[c].removeAttribute(a); });
    if (sp.parentElement !== p) return false;
    var kids = [], lw = null, rw = null;
    for (var i = 0; i < p.children.length; i++) { var c = p.children[i]; if (c === sp || c.classList.contains('pgn')) continue; kids.push(c); if (ct && (c === ct || c.contains(ct))) lw = c; if (c === e || c.contains(e)) rw = c; }
    if (!rw || rw === lw || kids.length !== (lw ? 2 : 1)) return false;
    var cs = getComputedStyle(p); if (cs.display === 'inline' || cs.position === 'absolute' && cs.width === 'auto' && false) return false;
    var hide = document.documentElement.classList.contains('slgct-nop') || !ct || !ct.textContent.trim() || getComputedStyle(ct).display === 'none';
    var nw = mw('-00/00-', { w: '700', px: fontOfEl(e).px, fam: fontOfEl(e).fam });
    sp.style.position = ''; sp.style.left = ''; sp.style.top = ''; sp.style.transform = ''; sp.style.margin = ''; sp.style.flex = '';
    sp.style.removeProperty('position'); sp.style.removeProperty('left'); sp.style.removeProperty('top'); sp.style.removeProperty('transform');
    if (ct) { ct.removeAttribute('data-pn-w'); ct.style.removeProperty('--pn-w'); }
    p.style.removeProperty('--pn-cw');
    if (!hide) {   /* 담당자 글이 한 줄에 안 들어가면 줄 수(2~3)를 정하고, 가장 긴 줄 폭에 딱 맞는 칸 폭을 준다 → 글자 끝이 칸 끝과 같아 가운데가 정확하다 */
      var fc = fontOfEl(ct), words = ct.textContent.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean), rcs = getComputedStyle(p);
      var rowW = p.clientWidth - (parseFloat(rcs.paddingLeft) || 0) - (parseFloat(rcs.paddingRight) || 0), cpw = mw(e.textContent.replace(/\s+/g, ' ').trim(), fontOfEl(e));
      var full = mw(words.join(' '), fc);
      if (rowW > 0 && rowW - cpw - full < nw + 2 * GAP) {
        var kk, ls2, r1 = 0;
        for (kk = 2; kk <= 3 && kk <= words.length; kk++) {
          ls2 = balance(words, kk, fc); r1 = 0; ls2.forEach(function (l) { r1 = Math.max(r1, mw(l, fc)); });
          if (rowW - cpw - r1 >= nw + 2 * GAP) break;
        }
        p.style.setProperty('--pn-cw', (Math.ceil(r1) + 1) + 'px');
      }
    }
    p.setAttribute('data-pn-row', hide ? 'center' : 'gap'); p.style.setProperty('--pn-nw', Math.ceil(nw + 2 * GAP) + 'px');
    if (lw) lw.setAttribute('data-pn-l', ''); sp.setAttribute('data-pn-n', ''); rw.setAttribute('data-pn-r', '');
    return true;
  }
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
    if (gridRow(p, ct, e, sp)) return;
    sp.style.position = 'absolute'; sp.style.margin = '0'; sp.style.flex = 'none';
    if (getComputedStyle(p).display === 'grid') { /* 번호를 흐름에서 빼도 담당자·copyright 가 제자리에 있도록 칸을 고정 */
      for (var g = 0; g < p.children.length; g++) { var ch = p.children[g]; if (ch === sp || ch.classList.contains('pgn')) continue; if (ch === ct || ch.contains(ct)) ch.style.gridColumn = '1'; else if (ch === e || ch.contains(e)) ch.style.gridColumn = '-2'; }
    }
    if (ct) { ct.removeAttribute('data-pn-w'); ct.style.removeProperty('--pn-w'); }
    var cr = textBox(e), left = pr.left, right = pr.right, wrapN = 1;
    var nw = mw('-00/00-', { w: '700', px: fontOfEl(e).px, fam: fontOfEl(e).fam });
    if (ct && ct.textContent.trim() && getComputedStyle(ct).display !== 'none') {
      var tb = textBox(ct);
      if (tb.width) {
        var f = fontOfEl(ct), txt = ct.textContent.replace(/\s+/g, ' ').trim();
        var full = tb.height < lineH(ct) * 1.6 ? tb.width : mw(txt, f), avail = cr.left - tb.left - nw - 2 * GAP, r1 = tb.left + full;
        if (full > avail && avail > 40) {           /* 한 줄로는 번호 자리가 모자람 : 접어서 줄인다 */
          var words = txt.split(' '), ls = [], cur = '';
          words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && mw(t, f) > avail) { ls.push(cur); cur = w; } else cur = t; });
          if (cur) ls.push(cur);
          var mx = 0; ls.forEach(function (l) { mx = Math.max(mx, mw(l, f)); });
          r1 = tb.left + mx; wrapN = ls.length;
          ct.setAttribute('data-pn-w', ''); ct.style.setProperty('--pn-w', Math.ceil(avail) + 'px');
        }
        left = r1; right = cr.left;
      }
    }
    var mid = (left + right) / 2;
    if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
    var cp = getComputedStyle(p), shift = 0;
    if (wrapN > 1 && cp.alignItems === 'center') shift = (wrapN - 1) * lineH(ct) / 2; /* 줄이 늘면 가운데 정렬된 copyright 도 따라 내려간다 */
    sp.style.position = 'absolute'; sp.style.margin = '0'; sp.style.flex = 'none';
    sp.style.left = ((mid - pr.left) / pr.width * 100).toFixed(2) + '%';
    sp.style.transform = 'translateX(-50%)';
    sp.style.top = (e.getBoundingClientRect().top - pr.top - (parseFloat(cp.borderTopWidth) || 0) + shift) + 'px';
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
    try { refresh0(); } finally { if (mspan && mspan.parentNode) mspan.parentNode.removeChild(mspan); }
  }
  function refresh0() {
    if (skipped() || !document.body) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-pn-hide]'), function (n) { n.removeAttribute('data-pn-hide'); });
    var info = pageInfo(), els = cpEls();
    var flowBottom = info.bottom === null ? true : info.bottom >= 6 * MM; /* @page 하단 여백 6mm 이상(또는 기본 여백) */
    var rep = els.length === 1 && !info.boxes && !flowBottom ? repeated(els[0]) : null;
    var rsy = null;
    if (rep) { info.repMode = true; var rr0 = info.rules.length ? info.rules[0] : null; var rdef = null; info.rules.forEach(function (r) { if (!r.sel) rdef = r; }); var rml = rdef && rdef.ml != null ? rdef.ml : 10 * MM, rmr = rdef && rdef.mr != null ? rdef.mr : 10 * MM; info.repW = pageW((rdef && rdef.size) || 'A4') - rml - rmr; rsy = relocate(els[0], info); if (rsy && (!rsy.insOk || rsy.hideEls.length !== 1 || rsy.hideEls[0] === els[0])) rsy = null; }
    if (rsy) {
      rep.blk.setAttribute('data-pn-rep', '');
      injectSynth(info, rsy);
      var st0 = document.getElementById(STY); if (st0) st0.textContent += '\n[data-pn-rep]{margin-bottom:0!important}';
      document.querySelectorAll('.pgn').forEach(function (n) { n.parentNode && n.parentNode.removeChild(n); });
    } else if (rep) {
      injectMargin(info, rep);
      document.querySelectorAll('.pgn').forEach(function (n) { n.parentNode && n.parentNode.removeChild(n); });
    } else if (info.boxes || (els.length <= 1 && flowBottom)) {
      var sy = (!info.boxes || (info.own && !info.L && !info.R)) && els.length === 1 ? relocate(els[0], info) : null;
      if (sy) injectSynth(info, sy); else injectMargin(info);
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
