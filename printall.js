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

  window.PrintAll = { run: run, prepare: prepare, clear: clear };
})();
