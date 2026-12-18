/* printall.js - [전체인쇄] 공통 기능
 * 탭으로 구성된 페이지에서 모든 탭의 문서를 한 번에 인쇄합니다.
 * 사용: PrintAll.run([html1, html2, ...])   // 각 탭의 전체 HTML 문서 문자열(탭 순서대로)
 *       PrintAll.prepare([...]) -> Promise  // 인쇄 직전 상태까지만 만듭니다(점검용)
 * 방식: 각 탭 문서를 보이지 않는 iframe 에 펼쳐(인쇄 규칙을 화면 규칙으로 바꿔 실제 인쇄 높이 그대로 측정)
 *       A4 용지에 이어 붙여 한 번의 인쇄창으로 보냅니다. 탭 문서마다 새 쪽에서 시작합니다. */
(function () {
  var HOST = 'pa-host', STY = 'pa-style';

  function css() {
    if (document.getElementById(STY)) return;
    var s = document.createElement('style');
    s.id = STY;
    s.textContent =
      '#' + HOST + '{position:fixed;left:-20000px;top:0;width:210mm;pointer-events:none}' +
      '#' + HOST + ' iframe{display:block;border:0;width:210mm;background:#fff}' +
      '@media print{' +
      '@page{size:A4 portrait;margin:0}' +
      'html,body{height:auto!important;display:block!important;background:#fff!important;overflow:visible!important}' +
      'body>*:not(#' + HOST + '){display:none!important}' +
      '#' + HOST + '{position:static;left:auto}' +
      '#' + HOST + ' iframe{break-after:page;page-break-after:always}' +
      '#' + HOST + ' iframe:last-child{break-after:auto;page-break-after:auto}' +
      '}';
    document.head.appendChild(s);
  }

  function clear() {
    var o = document.getElementById(HOST);
    if (o && o.parentNode) o.parentNode.removeChild(o);
  }

  /* 안쪽 문서의 @media print 를 @media all 로 바꿔, 화면에서도 인쇄 모양 그대로 측정되게 합니다 */
  function asPrint(h) {
    return String(h).replace(/@media\s+print/g, '@media all');
  }

  function prepare(docs) {
    css(); clear();
    var host = document.createElement('div');
    host.id = HOST;
    document.body.appendChild(host);
    var jobs = docs.map(function (h) {
      return new Promise(function (ok) {
        var f = document.createElement('iframe');
        f.setAttribute('scrolling', 'no');
        f.onload = function () {
          var d = f.contentDocument;
          var fin = function () {
            /* 쪽 수 = 실제 높이를 A4(297mm) 단위로 올림, 높이는 쪽 수 x 297mm 로 맞춥니다 */
            var px = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0);
            var A4 = 297 * 96 / 25.4;
            var n = Math.max(1, Math.ceil((px - 2) / A4));
            f.style.height = (n * 297) + 'mm';
            ok();
          };
          (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(function () { setTimeout(fin, 60); });
        };
        f.srcdoc = asPrint(h);
        host.appendChild(f);
      });
    });
    return Promise.all(jobs);
  }

  function run(docs) {
    prepare(docs).then(function () {
      var done = function () { window.removeEventListener('afterprint', done); setTimeout(clear, 300); };
      window.addEventListener('afterprint', done);
      window.print();
    });
  }


  /* 같은 문서 안에 탭 화면(.pane)이 모두 들어 있는 페이지용 : 모든 탭 화면을 탭 순서대로 이어서 한 번에 인쇄합니다.
   * opt.sel  : 탭 화면 선택자(기본 .pane)
   * opt.skip : function(el) -> true 이면 그 탭은 인쇄에서 뺍니다(검색·입력 도구 화면 등)
   * opt.display : 탭 화면을 펼칠 때의 display 값(기본 block, 원래 flex 인 화면은 flex)
   * opt.head / opt.foot : 탭 화면 바깥에 한 번만 있는 제목·바닥글(카피라이트 등)의 선택자 — 각 탭 화면(쪽)마다 복사해 넣어 쪽마다 같은 위치에 나오게 합니다
   * opt.minh : 각 탭 화면의 최소 높이(예 279mm) — 바닥글을 쪽 아래에 붙일 때 사용
   * opt.land : 가로 용지로 인쇄할 탭 화면의 선택자 (없으면 세로)
   * opt.before : 인쇄 직전에 실행할 함수, opt.after : 인쇄 뒤 원래대로 되돌리는 함수 */
  function panes(opt) {
    opt = opt || {};
    var sel = opt.sel || '.pane';
    if (!document.getElementById(STY + '2')) {
      var s = document.createElement('style');
      s.id = STY + '2';
      s.textContent =
        '@media print{' +
        'html.pall ' + sel + '{display:' + (opt.display || 'block') + '!important;break-before:page;page-break-before:always}' +
        'html.pall ' + sel + '.pa-first{break-before:auto;page-break-before:auto}' +
        'html.pall ' + sel + '.pa-skip{display:none!important}' +
        (opt.head ? 'html.pall ' + opt.head + ':not(.pa-clone){display:none!important}' : '') +
        (opt.foot ? 'html.pall ' + opt.foot + ':not(.pa-clone){display:none!important}html.pall ' + sel + ' > ' + opt.foot + '.pa-clone{margin-top:auto}' : '') +
        (opt.minh ? 'html.pall ' + sel + '{min-height:' + opt.minh + ';flex-direction:column}' : '') +
        (opt.land ? 'html.pall ' + opt.land + '{page:pa-land}@page pa-land{size:A4 landscape}' : '') +
        '}';
      document.head.appendChild(s);
    }
    var list = Array.prototype.slice.call(document.querySelectorAll(sel)), first = true;
    list.forEach(function (p) {
      var sk = opt.skip && opt.skip(p);
      p.classList.toggle('pa-skip', !!sk);
      p.classList.remove('pa-first');
      if (!sk && first) { p.classList.add('pa-first'); first = false; }
    });
    var clones = [];
    var hd = opt.head && document.querySelector(opt.head), ft = opt.foot && document.querySelector(opt.foot);
    list.forEach(function (p) {
      if (p.classList.contains('pa-skip')) return;
      if (hd) { var a = hd.cloneNode(true); a.classList.add('pa-clone'); p.insertBefore(a, p.firstChild); clones.push(a); }
      if (ft) { var b = ft.cloneNode(true); b.classList.add('pa-clone'); p.appendChild(b); clones.push(b); }
    });
    document.documentElement.classList.add('pall');
    if (opt.before) { try { opt.before(); } catch (e) {} }
    var done = function () {
      window.removeEventListener('afterprint', done);
      document.documentElement.classList.remove('pall');
      list.forEach(function (p) { p.classList.remove('pa-skip', 'pa-first'); });
      clones.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); });
      if (opt.after) { try { opt.after(); } catch (e) {} }
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 120);
  }

  /* ===== 탭마다 별도 문서(파일)를 쓰는 페이지용 : 문서들을 하나로 합쳐 한 번에 인쇄 =====
   * PrintAll.merge([url1, url2, ...], opt)
   *  각 문서를 보이지 않는 틀에 불러 실제로 그려진 화면을 가져온 뒤, 문서마다 CSS 를 .pa-sN 안으로 한정해
   *  한 문서에 이어 붙입니다. 문서마다 자기 용지 설정(@page : 크기·여백·바닥글 상자)을 이름 붙은 쪽(page:pa-sN)으로
   *  옮겨 그대로 지키므로 문서별 여백·가로/세로·바닥글이 인쇄에서도 같습니다.
   *  항목은 주소 문자열 또는 {url, query, prep, width} — query: 주소 뒤에 붙일 값(기본 embed=1), width: 문서를 불러올 때의 화면 폭 px(기본 794, 가로 문서는 1280 권장), prep(win, doc): 문서가 다 그려진 뒤 인쇄용 상태로 바꾸는 함수
   *  opt.wait : 문서당 최대 대기 ms(기본 7000) */
  function splitSel(t) {
    var out = [], d = 0, q = '', cur = '';
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { cur += c; if (c === q && t[i - 1] !== '\\') q = ''; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--;
      if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur); return out;
  }
  function scopeSel(sel, cls) {
    return splitSel(sel).map(function (x) {
      x = x.trim();
      if (/^(html|:root)(?![\w-])/.test(x)) {
        x = x.replace(/^(html|:root)(?![\w-])/, '.' + cls).replace(/^(\.[\w-]+(?:\.[\w-]+|\[[^\]]*\]|:[\w-]+)*)\s+body(?![\w-])/, '$1');
        return x;
      }
      if (/^body(?![\w-])/.test(x)) return x.replace(/^body(?![\w-])/, '.' + cls);
      return '.' + cls + ' ' + x;
    }).join(',');
  }
  function scopeRules(rules, cls, ctx) {
    var o = '';
    Array.prototype.forEach.call(rules, function (r) {
      var t = r.type;
      if (t === 1) {
        var css = r.style.cssText.replace(/(^|;)\s*page:\s*([\w-]+)/, function (m0, p, v) { return v === 'auto' ? m0 : p + ' page: ' + ctx.pg + '-' + v; });
        o += scopeSel(r.selectorText, cls) + '{' + css + '}';
      } else if (t === 4) {
        o += '@media ' + r.conditionText + '{' + scopeRules(r.cssRules, cls, ctx) + '}';
      } else if (t === 12) {
        o += '@supports ' + r.conditionText + '{' + scopeRules(r.cssRules, cls, ctx) + '}';
      } else if (t === 6) {
        var m = /^@page\s*([\w-]*)\s*(:[\w-]+)?\s*\{([\s\S]*)\}\s*$/.exec(r.cssText);
        if (!m) return;
        if (m[1]) ctx.named.push({ name: m[1], pseudo: m[2] || '', inner: m[3] });
        else if (m[2]) ctx.pseudo.push('@page ' + ctx.pg + m[2] + '{' + m[3] + '}');
        else ctx.base.push(m[3]);
      } else if (t === 5 || t === 7) {
        o += r.cssText;
      }
    });
    return o;
  }
  /* 문서가 정한 쪽 설정을 이름 붙은 쪽으로 옮깁니다. 이름이 따로 있던 쪽(예 pmx)은 기본 쪽 설정을 먼저 깔고 그 위에 덧씁니다 */
  function pageCss(ctx) {
    var base = ctx.base.join(''), o = '@page ' + ctx.pg + '{' + base + '}' + ctx.pseudo.join('');
    ctx.named.forEach(function (n) { o += '@page ' + ctx.pg + '-' + n.name + n.pseudo + '{' + base + '}@page ' + ctx.pg + '-' + n.name + n.pseudo + '{' + n.inner + '}'; });
    return o;
  }

  function loadDoc(item, opt) {
    var url = typeof item === 'string' ? item : item.url, prep = typeof item === 'string' ? null : item.prep;
    var query = (typeof item === 'object' && item.query != null) ? item.query : (opt.query || 'embed=1');
    return new Promise(function (ok) {
      var f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + ((typeof item === 'object' && item.width) || 794) + 'px;height:1123px;border:0';
      f.setAttribute('aria-hidden', 'true');
      var u = url + (query ? (url.indexOf('?') < 0 ? '?' : '&') + query : '');
      var t0 = Date.now(), last = -1, same = 0;
      f.onload = function () {
        var tick = function () {
          var d = f.contentDocument, h = d && d.body ? d.body.scrollHeight : 0;
          same = (h === last && h > 0) ? same + 1 : 0; last = h;
          if (same >= 3 || Date.now() - t0 > (opt.wait || 7000)) {
            if (prep) { try { f.contentWindow.print = function () {}; prep(f.contentWindow, d); } catch (e) {} }
            /* 문서가 인쇄 직전에 하는 조정(표 폭 맞춤 등)을 인쇄할 때와 똑같이 먼저 실행해 둡니다 */
            var go = function () { try { f.contentWindow.dispatchEvent(new f.contentWindow.Event('beforeprint')); } catch (e) {} };
            if (prep) setTimeout(go, 900); else go();
            (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { ok(f); }, prep ? 1400 : 300); });
          } else setTimeout(tick, 250);
        };
        setTimeout(tick, 400);
      };
      f.src = u;
      document.body.appendChild(f);
    });
  }

  function cssOf(d) {
    /* 문서에 적힌 순서(링크·스타일 섞임)를 그대로 지켜 이어 붙입니다 */
    var jobs = Array.prototype.map.call(d.querySelectorAll('style,link[rel~="stylesheet"]'), function (n) {
      if (n.tagName === 'STYLE') return Promise.resolve(n.textContent);
      return fetch(n.href).then(function (r) { return r.text(); }).catch(function () { return ''; });
    });
    return Promise.all(jobs).then(function (a) { return a.join('\n'); });
  }

  function merge(urls, opt) {
    opt = opt || {};
    clearMerge();
    var host = document.createElement('div');
    host.id = 'pa-merged';
    var styleAll = document.createElement('style');
    styleAll.id = 'pa-merged-style';
    var pagesCss = [], bodyCss = '', frames = [];
    var chain = Promise.resolve();
    urls.forEach(function (url, i) {
      chain = chain.then(function () { return loadDoc(url, opt); }).then(function (f) {
        frames.push(f);
        var d = f.contentDocument, cls = 'pa-s' + i, pg = 'pa-p' + i;
        return cssOf(d).then(function (raw) {
          var sh = new CSSStyleSheet();
          raw = raw.replace(/@import[^;]*;/g, '');
          try { sh.replaceSync(raw); } catch (e) { return; }
          var ctx = { pg: pg, base: [], pseudo: [], named: [] };
          bodyCss += scopeRules(sh.cssRules, cls, ctx);
          pagesCss.push(pageCss(ctx));
          /* item.fix : 합쳐 인쇄할 때만 쓰는 보정. css 안의 & 는 이 문서의 바깥 상자, page 는 이 문서의 쪽 규칙에 덧붙입니다 */
          var fx = (typeof urls[i] === 'object' && urls[i].fix) || null;
          if (fx) { if (fx.css) bodyCss += '@media print{' + fx.css.replace(/&/g, '.' + cls) + '}'; if (fx.page) pagesCss.push('@page ' + pg + '{' + fx.page + '}'); }
          /* 안쪽 문서가 정한 변수(--ct, --cr 등)를 이 문서로 옮깁니다 */
          for (var k = 0; k < d.documentElement.style.length; k++) {
            var p = d.documentElement.style[k];
            if (p.indexOf('--') === 0) document.documentElement.style.setProperty(p, d.documentElement.style.getPropertyValue(p));
          }
          var w = document.createElement('div');
          w.className = cls + ' pa-sec ' + (d.documentElement.className || '') + ' ' + (d.body.className || '');
          w.style.page = pg;
          w.innerHTML = d.body.innerHTML.replace(/<script[\s\S]*?<\/script>/gi, '');
          host.appendChild(w);
        });
      });
    });
    return chain.then(function () {
      styleAll.textContent =
        bodyCss + pagesCss.join('\n') +
        '#pa-merged{display:none}' +
        '@media print{' +
        'html,body{height:auto!important;display:block!important;background:#fff!important;overflow:visible!important}' +
        'body>*:not(#pa-merged){display:none!important}' +
        '#pa-merged{display:block!important}' +
        '#pa-merged .pa-sec{break-before:page;page-break-before:always}' +
        '#pa-merged .pa-sec:first-child{break-before:auto;page-break-before:auto}' +
        '}';
      document.head.appendChild(styleAll);
      document.body.appendChild(host);
      frames.forEach(function (f) { if (f.parentNode) f.parentNode.removeChild(f); });
    });
  }
  function clearMerge() {
    ['pa-merged', 'pa-merged-style'].forEach(function (id) { var o = document.getElementById(id); if (o && o.parentNode) o.parentNode.removeChild(o); });
  }
  function mergeRun(urls, opt) {
    merge(urls, opt).then(function () {
      var done = function () { window.removeEventListener('afterprint', done); setTimeout(clearMerge, 300); };
      window.addEventListener('afterprint', done);
      setTimeout(function () { window.print(); }, 150);
    });
  }

  window.PrintAll = { merge: merge, mergeRun: mergeRun, clearMerge: clearMerge, run: run, prepare: prepare, clear: clear, panes: panes };
})();
