/* SLGFC 공통 : 휴대폰 화면 폭 맞춤 (2026-12-26)
   - A4 폭으로 고정된 조회 화면(.sheet, table.pt, main.pg)을 좁은 화면에서만 화면 폭에 맞춰 줄입니다. 두 손가락으로 확대해 볼 수 있습니다.
   - 인쇄(@media print)와 PC 화면, 관리 화면에는 적용하지 않습니다.
   - contacts.js, copyright.js, share.js 가 자동으로 불러옵니다. */
(function () {
  if (window.__slgFit) return; window.__slgFit = 1;
  var file = location.pathname.split('/').pop() || '';
  if (/_admin(\.html)?$/i.test(file)) return;
  var MAX = 820, GAP = 8, st, last = '';
  function fit() {
    if (!document.body) return;
    var vw = document.documentElement.clientWidth;
    if (window.parent === window && window.screen && screen.width && screen.width < vw) vw = screen.width;
    if (!st) { st = document.createElement('style'); st.id = 'slgFitCss'; document.head.appendChild(st); }
    var els = document.querySelectorAll('.sheet, table.pt, main.pg');
    var base = /^aol_graph/.test(file) ? '@media screen and (max-width:600px){.g8{grid-template-columns:repeat(2,minmax(0,1fr))!important}}' : '';
    st.textContent = base;                       /* 줄이기 전 원래 폭을 다시 잼 */
    if (!vw || vw > MAX) { last = ''; return; }
    var css = base;
    Array.prototype.forEach.call(els, function (e, i) {
      var w = Math.max(e.offsetWidth, e.scrollWidth), avail = vw - GAP;
      if (!w || w <= vw) return;
      e.setAttribute('data-slgfit', i);
      css += '@media screen{[data-slgfit="' + i + '"]{zoom:' + (avail / w).toFixed(4) + '!important;width:' + w + 'px!important;max-width:none!important}}';
    });
    st.textContent = css; last = css;
  }
  var t; function later(ms) { clearTimeout(t); t = setTimeout(fit, ms); }
  var lastW = 0;
  window.addEventListener('resize', function () { var w = document.documentElement.clientWidth; if (w !== lastW) { lastW = w; later(150); } });
  function start() { lastW = document.documentElement.clientWidth; [100, 700, 2000].forEach(function (ms) { setTimeout(fit, ms); }); document.addEventListener('click', function () { setTimeout(fit, 500); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
