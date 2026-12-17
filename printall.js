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

  window.PrintAll = { run: run, prepare: prepare, clear: clear, panes: panes };
})();
