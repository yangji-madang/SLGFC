/* notice.js - 저작권 안내문 공통 표시 : 하단 copyright 바로 위, 가운데 정렬, copyright 글자 크기의 80%, 점선으로 본문과 구분.
   - 문구를 바꾸려면 아래 S1, S2 만 고칩니다. 공간이 모자라면 두 번째 문장 앞에서만 줄을 바꿉니다.
   - 사용법 : 페이지 끝에 <script src="notice.js"></script> (하위 폴더는 ../notice.js). copyright.js 가 있는 페이지는 자동으로 불러옵니다. */
(function () {
  if (window.__slgNotice) return; window.__slgNotice = 1;
  var S1 = '본 자료의 모든 권리는 아래 표시된 저작권자에게 있으며, 사전 동의 없는 무단 복제·배포·변형을 금합니다.';
  var S2 = '위반 시 법적 책임이 따를 수 있으며 무단사용으로 인한 책임은 사용자 본인에게 있습니다.';
  var CP = /^\s*(?:ⓒ|©|\(C\))\s*(?:\d{4}|\{YEAR\})\s*\.\s*YOON HYUNCHUL,\s*ALL RIGHTS?\s+RESERVED\.?\s*$/i;

  function leaves() {
    var all = document.body.getElementsByTagName('*'), hit = [];
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|NOSCRIPT)$/.test(e.tagName)) continue;
      if (e.closest('[data-cp-skip],.slg-nt,#slg-wm')) continue;
      var t = e.textContent;
      if (!t || t.length > 120) continue;
      /* copyright 뒤에 다른 표시가 덧붙은 줄(예: · 문지기)은 첫 글자 덩어리로 판별합니다 */
      var head = e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild.nodeValue : '';
      if (!CP.test(t) && !CP.test(head)) continue;
      var inner = false;
      for (var c = 0; c < e.children.length; c++) if (CP.test(e.children[c].textContent)) { inner = true; break; }
      if (!inner) hit.push(e);
    }
    return hit;
  }
  /* copyright 가 들어 있는 바닥글 줄(담당자 정보와 한 줄인 상자)까지 올라갑니다 */
  function row(e) {
    var n = e;
    while (n.parentElement && n.parentElement !== document.body) {
      var p = n.parentElement;
      if (/^(TD|TH|TABLE|TBODY|TFOOT|TR|MAIN|SECTION|ARTICLE)$/.test(p.tagName)) break;
      var s = getComputedStyle(p);
      var side = (/flex/.test(s.display) && !/column/.test(s.flexDirection)) || /grid/.test(s.display);
      if (side || (p.tagName === 'FOOTER' && p.textContent.length < 200) || (p.textContent.length < 160 && p.children.length === 1)) { n = p; continue; }
      break;
    }
    return n;
  }
  function make(cpEl) {
    var cs = getComputedStyle(cpEl), px = parseFloat(cs.fontSize) || 11;
    var d = document.createElement('div');
    d.className = 'slg-nt'; d.setAttribute('data-pn-skip', '');
    d.style.cssText = 'font-size:' + (px * 0.8).toFixed(2) + 'px;color:' + cs.color + ';font-family:' + cs.fontFamily;
    [S1, S2].forEach(function (t, i) {
      var sp = document.createElement('span'); sp.textContent = t; d.appendChild(sp);
      if (!i) d.appendChild(document.createTextNode(' '));
    });
    return d;
  }
  function apply() {
    if (!document.body) return;
    leaves().forEach(function (e) {
      var r = row(e);
      if (r.__slgNt && r.__slgNt.isConnected) return;
      var d = make(e), pos = getComputedStyle(r).position;
      if (pos === 'fixed' || pos === 'absolute') { d.className += ' slg-nt-up'; r.appendChild(d); }
      else r.parentNode.insertBefore(d, r);
      r.__slgNt = d;
    });
  }
  /* ---- 인쇄 바닥글이 쪽 여백 상자(@page @bottom-*)인 페이지 : 왼쪽 아래 모서리 상자에 안내문 그림을 넣어 매 쪽 copyright 위 가운데에 표시 ---- */
  var PID = 'slg-nt-page', MM = 96 / 25.4;
  function len(v) { var m = /^([\d.]+)(mm|cm|px|pt|in)?$/.exec(String(v || '').trim()); if (!m) return null; var n = +m[1], u = m[2]; return u === 'mm' ? n * MM : u === 'cm' ? n * MM * 10 : u === 'pt' ? n * 4 / 3 : u === 'in' ? n * 96 : n; }
  function pageRules() {
    var out = [];
    function walk(list) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 6) out.push(r);
        else if (r.cssRules && (r.type === 12 || (r.type === 4 && /print|all/.test(r.media.mediaText || 'all')))) walk(r.cssRules);
      }
    }
    for (var i = 0; i < document.styleSheets.length; i++) {
      var sh = document.styleSheets[i];
      if (sh.ownerNode && sh.ownerNode.id === PID) continue;
      try { walk(sh.cssRules); } catch (x) {}
    }
    return out;
  }
  function pageWidth(size) {
    var t = (size || 'A4').toLowerCase(), w = 210 * MM, h = 297 * MM, m;
    if (/a3/.test(t)) { w = 297 * MM; h = 420 * MM; } else if (/a5/.test(t)) { w = 148 * MM; h = 210 * MM; }
    else if ((m = /([\d.]+[a-z]+)\s+([\d.]+[a-z]+)/.exec(t))) { w = len(m[1]) || w; h = len(m[2]) || h; }
    return /landscape/.test(t) ? Math.max(w, h) : Math.min(w, h);
  }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var last = '';
  function printCss() {
    var rules = pageRules(), found = false, fs = 10, pages = {}, left = '', lfs = 0;
    rules.forEach(function (r) {
      var t = r.cssText.replace(/var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)/g, function (m, v) {   /* var() 로 넣은 바닥글 문구는 현재 값으로 풀어 봅니다 */
        return String(getComputedStyle(document.documentElement).getPropertyValue(v) || getComputedStyle(document.body).getPropertyValue(v) || m).trim();
      }), sel = (r.selectorText || '').trim(), p = pages[sel] || (pages[sel] = {});
      var lb = /@bottom-left\s*\{[^}]*?content\s*:\s*"((?:[^"\\]|\\.)*)"/i.exec(t); if (lb && lb[1].length > left.length) {
        left = lb[1];
        var lm = /@bottom-left\s*\{[^}]*?font(?:-size)?\s*:[^;}]*?([\d.]+(?:px|pt|mm))/i.exec(t); if (lm) lfs = len(lm[1]) || 0;
      }
      var box = /@bottom-(?:right|left|center)\s*\{[^}]*HYUNCHUL[^}]*\}/i.exec(t);
      if (box) {
        found = true;
        var m = /font(?:-size)?\s*:[^;}]*?([\d.]+(?:px|pt|mm))/i.exec(box[0]); if (m) fs = len(m[1]) || fs;
      }
      var z = /(?:^|[;{\s])size\s*:\s*([^;}]+)/i.exec(t); if (z) p.size = z[1].trim();
      if (r.style) ['Left', 'Right', 'Bottom', 'Top'].forEach(function (k) { var v = len(r.style['margin' + k]); if (v !== null) p[k] = v; });
    });
    if (!found) return '';
    /* 위 여백 없이 용지를 꽉 채우는 시트형 페이지는 여백을 바꾸면 빈 쪽이 생기므로 기존 여백 안에 배치합니다 */
    var sheet = Object.keys(pages).some(function (k) { return pages[k].Top != null && pages[k].Top < MM && pages[k].Bottom >= 11 * MM; });
    var def = pages[''] || {}, css = [], nf = fs * 0.8;
    if (!pages['']) pages[''] = {};
    Object.keys(pages).forEach(function (sel) {
      if (sel && !/^[A-Za-z_][\w-]*$/.test(sel)) return;
      var p = pages[sel];
      function get(k, d) { return p[k] != null ? p[k] : (def[k] != null ? def[k] : d); }
      var W = Math.floor(pageWidth(p.size || def.size)), ml = get('Left', 10 * MM), mr = get('Right', 10 * MM), mb0 = get('Bottom', 10 * MM), mt = get('Top', 10 * MM);
      var avail = W - ml - mr, mid = ml + avail / 2;
      var cx = document.createElement('canvas').getContext('2d'); cx.font = nf + 'px sans-serif';
      var two = cx.measureText(S1 + ' ' + S2).width > avail - 4;   /* 한 줄에 안 들어가면 두 번째 문장을 다음 줄로 */
      var lines = two ? [S1, S2] : [S1 + ' ' + S2];
      var H = Math.ceil(lines.length * nf * 1.3 + 4);
      var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + W + "' height='" + H + "'>" +
        "<line x1='" + ml + "' y1='0.5' x2='" + (W - mr) + "' y2='0.5' stroke='#9aa3ad' stroke-dasharray='3 2'/>" +
        lines.map(function (l, i) { return "<text x='" + mid + "' y='" + (2 + nf * 1.3 * (i + 1) - nf * 0.2).toFixed(1) + "' font-size='" + nf.toFixed(2) + "' font-family='sans-serif' fill='#44505c' text-anchor='middle'>" + esc(l) + '</text>'; }).join('') + '</svg>';
      /* 본문 높이가 변하지 않도록 아래 여백을 늘린 만큼 위 여백을 줄입니다(위 여백 최소 4mm) */
      cx.font = fs + 'px sans-serif';
      var parts = left.split(/\\a ?/i), ln = 0;   /* 담당자 칸의 줄 수 */
      parts.forEach(function (t) { ln += Math.max(1, Math.ceil(cx.measureText(t).width / Math.max(avail * 0.4, 1))); });
      /* 필요한 아래 여백 = 담당자 정보 높이 + 안내문 높이 + 위·아래 간격 */
      var mb = Math.max(mb0, 3.2 * MM + Math.max(Math.max(ln, 1) * (lfs || fs) * 1.5, fs * 1.5) + H);
      if (mt < 1 * MM && mb0 >= 11 * MM) mb = mb0;   /* 위 여백이 없어 보정할 수 없으면 기존 아래 여백 안에 배치 */
      var top = Math.max(Math.min(mt, 4 * MM), mt - (mb - mb0));
      var common = '{vertical-align:bottom !important;padding-bottom:1.5mm !important}';
      css.push('@page' + (sel ? ' ' + sel : '') + '{' + (!sheet && mb - mb0 > 0.5 ? 'margin-top:' + (top / MM).toFixed(2) + 'mm;margin-bottom:' + (mb / MM).toFixed(2) + 'mm;' : '') +
        '@bottom-left' + common + '@bottom-center' + common + '@bottom-right' + common +
        '@bottom-left-corner{content:url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27') + '");vertical-align:top;text-align:left;padding:0.6mm 0 0 0;overflow:visible}}');
    });
    return css.join('\n') + '\n.slg-nt{display:none!important}';
  }
  function syncPrint() {
    var css = printCss(), el = document.getElementById(PID);
    if (!css) { if (el) el.remove(); last = ''; return; }
    var isLast = el && !(function () { for (var n = el.nextElementSibling; n; n = n.nextElementSibling) if (n.tagName === 'STYLE') return true; return false; })();
    if (el && isLast && css === last) return;
    if (el) el.remove();
    el = document.createElement('style'); el.id = PID; el.setAttribute('media', 'print'); el.textContent = css;
    document.head.appendChild(el); last = css;
  }
  function css() {
    var s = document.createElement('style'); s.id = 'slg-nt-css';
    s.textContent = '.slg-nt{display:block;box-sizing:border-box;width:100%;flex:none;height:auto;min-height:0;align-self:stretch;grid-column:1/-1;clear:both;break-after:avoid;break-inside:avoid;margin:4px 0 2px;padding:3px 0 0;border:0;border-top:1px dashed #9aa3ad;' +
      'text-align:center;line-height:1.35;font-weight:400;letter-spacing:0;word-break:keep-all;white-space:normal;opacity:.9}' +
      '.slg-nt span{display:inline-block;max-width:100%}' +
      '.slg-nt-up{position:absolute;left:0;bottom:100%;margin:0 0 1px}';
    document.head.appendChild(s);
  }
  function run() {
    /* 저장본(관리 페이지 GitHub 반영)에 남은 이전 안내문은 지우고 새로 넣습니다 */
    Array.prototype.forEach.call(document.querySelectorAll('.slg-nt,#slg-nt-css,#slg-nt-page'), function (n) { n.remove(); });
    css(); apply(); syncPrint();
    setInterval(syncPrint, 1000);
    window.addEventListener('beforeprint', syncPrint);
    var t = 0;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(apply, 80); }).observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('beforeprint', apply);
  }
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
})();
