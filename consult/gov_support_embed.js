/* 정부지원 탭 틀(gov_support.html)에 삽입될 때(?embed=1)만 동작 : 상단 바·내부 탭을 숨기고, 틀과 지역 선택·인쇄·탭 이동 메시지를 주고받는다. */
(function () {
  if (!/[?&]embed=1/.test(location.search) || window.top === window) return;
  var st = document.createElement('style');
  st.textContent = '#top,.vtabs{display:none!important}main{padding-top:6px!important}';
  document.head.appendChild(st);
  var last = '';
  function c0() { try { return window.GSE.getRegion(); } catch (e) { return null; } }
  function cur() { try { return JSON.stringify(window.GSE.getRegion()); } catch (e) { return ''; } }
  function notify() {
    setTimeout(function () {
      var c = cur(); if (!c || c === last) return; last = c;
      parent.postMessage({ gs: 'region', r: JSON.parse(c) }, location.origin);
    }, 30);
  }
  document.addEventListener('change', function (e) {
    var id = e.target && e.target.id;
    if (id === 'rgsido' || id === 'rgsigun' || id === 'rgcen' || id === 'p_sido' || id === 'p_sigun' || id === 'q_sido' || id === 'q_sigun' || id === 'm_sido' || id === 'm_sigun') notify();
  });
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.gs || !window.GSE) return;
    var m = e.data;
    if (m.gs === 'region') { last = JSON.stringify(m.r); window.GSE.setRegion(m.r); last = cur() || last; }
    else if (m.gs === 'vt' && window.GSE.vt) window.GSE.vt(m.t);
    else if (m.gs === 'print' && window.GSE.print) window.GSE.print();
    else if (m.gs === 'item' && window.GSE.item) window.GSE.item(m.id);
  });
  window.addEventListener('load', function () { setTimeout(function () { last = cur(); parent.postMessage({ gs: 'ready', r: c0() }, location.origin); }, 50); });
})();
