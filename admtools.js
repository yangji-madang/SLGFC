/* 관리 페이지 공통 편집 도구 : 글자 색(견본) · 글틀 넓히기/좁히기 · 삭제 · 추가 · 되돌리기
   편집 모드(body.editing)에서만 보이며, 조회 페이지·인쇄에는 나타나지 않습니다.
   글자 칸을 클릭하면 그 칸이 속한 글틀(표 칸 · 행 · 카드 · 목록 항목 등)이 자동 선택됩니다. */
(function () {
  if (window.__admtools) return; window.__admtools = 1;
  var D = document, B = D.body;
  var COLORS = ['var(--navy,#162724)', '#a5372f', '#c2570c', '#b08435', '#2f7d4f', '#1b675a', '#6b4d9a', '#6a8a85'];
  var sel = null, last = null, undo = [], tip = null;

  function ed() { return B.classList.contains('editing'); }
  function famA() { return !!(window.__emkAdm && window.__emkAdm.cfgChanged); }
  function toast(m) {
    if (!tip) { tip = D.createElement('div'); tip.setAttribute('data-adm', ''); tip.id = 'abxTip'; D.body.appendChild(tip); }
    tip.textContent = m; tip.style.display = 'block'; clearTimeout(tip._t); tip._t = setTimeout(function () { tip.style.display = 'none'; }, 2200);
  }
  function persist() { try { if (famA()) window.__emkAdm.cfgChanged(); } catch (e) { } }
  function refit() { try { var f = (window.__emk && window.__emk.boot) || window.boot; if (typeof f === 'function') f(); } catch (e) { } }

  /* ---------- 스타일 ---------- */
  var st = D.createElement('style'); st.setAttribute('data-adm', '');
  st.textContent =
    '#abx,#abxF{position:fixed;left:50%;transform:translateX(-50%);z-index:99990;display:none;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center;max-width:96vw;background:linear-gradient(135deg,var(--navy,#103a39),var(--navy-b,#144c30));color:#fff;border-radius:8px;padding:6px 10px;font:12px/1.3 system-ui,"Malgun Gothic",sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.3)}' +
    '#abx{bottom:12px}#abxF{bottom:58px;background:#fff;color:var(--navy,#114038);border:1px solid #7ebab0}' +
    'body.editing #abx,body.editing #abxF{display:flex}' +
    '#abx b.t,#abxF b.t{color:#f1bd4f;margin-right:2px}#abxF b.t{color:#8a6a1d}' +
    '#abx .nm{background:linear-gradient(135deg,var(--navy,#184745),var(--navy-b,#1f5b3d));border-radius:4px;padding:2px 7px;min-width:92px;text-align:center}' +
    '#abx button,#abxF button,#abxF select{font:inherit;border:1px solid #5cad9f;border-radius:4px;background:#fff;color:var(--navy,#114038);padding:3px 8px;cursor:pointer}' +
    '#abx button:hover,#abxF button:hover{background:#ffeec2}#abx button[disabled]{opacity:.4;cursor:default}' +
    '#abx button.dg{background:#ffe1de;border-color:#d98a83;color:#8a1f16}' +
    '#abxF .sw{width:18px;height:18px;padding:0;border-radius:50%;border:1px solid #5c7c77}' +
    '#abxF input[type=color]{width:30px;height:24px;padding:0;border:1px solid #a1ccc4;background:#fff;cursor:pointer}' +
    '#abxSel{position:fixed;z-index:99980;pointer-events:none;border:2px dashed #e0a43a;border-radius:3px;background:rgba(240,190,80,.08);display:none}' +
    '#abxSel i{position:absolute;left:-2px;top:-19px;background:#e0a43a;color:var(--navy,#114038);font:700 11px/1 system-ui,sans-serif;padding:3px 6px;border-radius:3px 3px 0 0;font-style:normal;white-space:nowrap}' +
    '#abxTip{position:fixed;left:50%;bottom:108px;transform:translateX(-50%);z-index:99995;background:linear-gradient(135deg,var(--navy,#103a39),var(--navy-b,#144c30));color:#fff;padding:6px 12px;border-radius:6px;font:12px system-ui,sans-serif;display:none}' +
    '@media print{#abx,#abxF,#abxSel,#abxTip{display:none!important}}';
  D.head.appendChild(st);

  /* ---------- 글틀 도구 모음 ---------- */
  var bar = D.createElement('div'); bar.id = 'abx'; bar.setAttribute('data-adm', '');
  bar.innerHTML = '<b class="t">글틀</b><span class="nm" id="abxNm">글자 칸을 클릭하세요</span>' +
    '<button type="button" data-o="up" title="한 단계 바깥 글틀 선택">⤒ 상위</button>' +
    '<button type="button" data-o="n" title="좁게">◀ 좁게</button>' +
    '<button type="button" data-o="w" title="넓게">넓게 ▶</button>' +
    '<button type="button" data-o="add" title="아래(뒤)에 같은 글틀 추가">＋ 추가</button>' +
    '<button type="button" class="dg" data-o="del" title="선택한 글틀 삭제">삭제</button>' +
    '<button type="button" data-o="undo" title="직전 동작 되돌리기">↶ 되돌리기</button>';
  D.body.appendChild(bar);
  var ov = D.createElement('div'); ov.id = 'abxSel'; ov.setAttribute('data-adm', ''); ov.innerHTML = '<i></i>'; D.body.appendChild(ov);
  bar.addEventListener('mousedown', function (e) { e.preventDefault(); });

  /* ---------- 글틀 선택 ---------- */
  function isRoot(e) { return !e || !e.parentElement || e === D.body || e.matches('.main,.sheet,[data-sheet],#sheet,#main,#ft,.ft,.doc,#doc,table.pt,html'); }
  function blockish(e) { var d = getComputedStyle(e).display; return d !== 'inline' && d !== 'contents'; }
  function layoutParent(e) { var p = e.parentElement; while (p && getComputedStyle(p).display === 'contents') p = p.parentElement; return p; }
  function autoBlock(host) {
    var cell = host.closest('td,th'); if (cell && cell.closest('table').classList.contains('pt')) cell = null; if (cell) return cell;
    var e = host;
    while (e && !isRoot(e) && !blockish(e)) e = e.parentElement;
    while (e && !isRoot(e)) {
      var p = e.parentElement, k = 0;
      for (var i = 0; i < p.children.length; i++) { var c = p.children[i]; if (c.tagName === e.tagName && c.className === e.className) k++; }
      if (k >= 2) return e;
      e = p;
    }
    return host.closest('section') || host;
  }
  function typeName(e) {
    if (!e) return '';
    if (e.matches('td,th')) return '표 칸';
    if (e.matches('tr')) return '표 행';
    if (e.matches('table')) return '표';
    if (e.matches('li')) return '목록 항목';
    if (e.matches('section')) return '구역';
    if (e.matches('.c2,.card,.cd')) return '카드';
    if (e.matches('article')) return '상세 글틀';
    return '글틀';
  }
  function setSel(e) {
    sel = e; var nm = D.getElementById('abxNm'); if (nm) nm.textContent = e ? '선택 : ' + typeName(e) : '글자 칸을 클릭하세요';
    var tr = sel && sel.matches('tr'), cell = sel && sel.matches('td,th');
    bar.querySelector('[data-o=n]').disabled = !e || tr; bar.querySelector('[data-o=w]').disabled = !e || tr;
    bar.querySelector('[data-o=add]').disabled = !e; bar.querySelector('[data-o=del]').disabled = !e;
    bar.querySelector('[data-o=add]').textContent = cell || tr ? '＋ 행 추가' : '＋ 추가';
    bar.querySelector('[data-o=del]').textContent = cell || tr ? '행 삭제' : '삭제';
    bar.querySelector('[data-o=n]').textContent = cell ? '◀ 열 좁게' : '◀ 좁게';
    bar.querySelector('[data-o=w]').textContent = cell ? '열 넓게 ▶' : '넓게 ▶';
    bar.querySelector('[data-o=up]').disabled = !e;
    place();
  }
  function place() {
    if (!sel || !sel.isConnected || !ed()) { ov.style.display = 'none'; return; }
    var r = sel.getBoundingClientRect();
    ov.style.display = 'block'; ov.style.left = r.left + 'px'; ov.style.top = r.top + 'px'; ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
    ov.firstChild.textContent = typeName(sel);
  }
  (function loop() { place(); requestAnimationFrame(loop); })();

  function onPick(e) {
    if (!ed()) return; var t = e.target; if (!(t && t.closest)) return;
    if (t.closest('#abx,#abxF,.fmt,.bar')) return;
    var h = t.closest('[contenteditable],[data-ed]'); if (!h) { if (!t.closest('.pop')) setSel(null); return; }
    if (h.closest('.pop')) return;
    setSel(autoBlock(h));
  }
  D.addEventListener('click', onPick, true);
  D.addEventListener('keyup', function (e) { if (/Arrow|Tab/.test(e.key)) onPick(e); }, true);
  new MutationObserver(function () { if (!ed()) { setSel(null); } }).observe(B, { attributes: true, attributeFilter: ['class'] });

  /* ---------- 동작 ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function widen(d) {
    if (!sel) return;
    if (sel.matches('td,th')) {
      var tb = sel.closest('table'), idx = sel.cellIndex, tw = tb.offsetWidth, cur = sel.offsetWidth;
      var np = clamp(Math.round(cur / tw * 100 + d), 4, 90), cg = tb.querySelector('colgroup'), old = [];
      if (cg && cg.children[idx]) { old.push([cg.children[idx], cg.children[idx].style.width]); cg.children[idx].style.width = np + '%'; }
      else { for (var i = 0; i < tb.rows.length; i++) { var c = tb.rows[i].cells[idx]; if (c) { old.push([c, c.style.width]); c.style.width = np + '%'; } } }
      undo.push(function () { old.forEach(function (o) { o[0].style.width = o[1]; }); });
    } else {
      var p = layoutParent(sel), pw = p.clientWidth || 1, cur2 = sel.offsetWidth, n = clamp(Math.round(cur2 / pw * 100 + d), 10, 100);
      var was = [sel.style.width, sel.style.flex, sel.style.boxSizing, sel.style.maxWidth], o = sel;
      if (getComputedStyle(sel).display === 'inline') sel.style.display = 'inline-block';
      sel.style.width = n + '%'; sel.style.boxSizing = 'border-box'; sel.style.maxWidth = 'none';
      if (/flex/.test(getComputedStyle(p).display)) sel.style.flex = '0 0 ' + n + '%';
      undo.push(function () { o.style.width = was[0]; o.style.flex = was[1]; o.style.boxSizing = was[2]; o.style.maxWidth = was[3]; });
    }
    afterOp();
  }
  function target() { return sel && sel.matches('td,th') ? sel.closest('tr') : sel; }
  function del() {
    var t = target(); if (!t) return;
    var p = t.parentElement, nx = t.nextSibling;
    if (t.matches('tr') && p.children.length <= 1) { toast('마지막 행은 삭제할 수 없습니다.'); return; }
    t.remove(); undo.push(function () { p.insertBefore(t, nx); }); setSel(null); afterOp();
  }
  function add() {
    var t = target(); if (!t) return;
    var c = t.cloneNode(true);
    [c].concat([].slice.call(c.querySelectorAll('*'))).forEach(function (x) { x.removeAttribute('data-p'); x.removeAttribute('tabindex'); x.removeAttribute('id'); });
    t.parentNode.insertBefore(c, t.nextSibling); undo.push(function () { c.remove(); });
    var ns = sel && sel.matches('td,th') ? c.cells[sel.cellIndex] : c; setSel(ns || c); afterOp();
    toast('같은 모양으로 추가했습니다. 글자를 고쳐 쓰세요.');
  }
  function up() {
    if (!sel) return; var e = sel.parentElement;
    if (e && e.matches('tbody,thead,tfoot')) e = e.parentElement;
    if (!e || isRoot(e)) { toast('더 바깥 글틀이 없습니다.'); return; }
    setSel(e);
  }
  function undoLast() { var f = undo.pop(); if (!f) { toast('되돌릴 동작이 없습니다.'); return; } f(); setSel(null); afterOp(); }
  function afterOp() { refit(); persist(); setTimeout(place, 60); }
  function noChange(before) { setTimeout(function () { if (sel && sel.isConnected && sel.offsetWidth === before) toast('이 글틀은 바깥 글틀 너비까지만 넓힐 수 있습니다. ⤒ 상위로 바깥 글틀을 고르세요.'); }, 150); }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-o]'); if (!b || b.disabled) return;
    var o = b.getAttribute('data-o');
    if (o === 'n' || o === 'w') { var w0 = sel ? sel.offsetWidth : 0; widen(o === 'n' ? -5 : 5); noChange(w0); } else if (o === 'del') del(); else if (o === 'add') add(); else if (o === 'up') up(); else if (o === 'undo') undoLast();
  });

  /* ---------- 글자 서식 (글자색 견본 포함) ---------- */
  D.addEventListener('selectionchange', function () {
    var s = getSelection(); if (!s.rangeCount) return; var r = s.getRangeAt(0); if (r.collapsed) return;
    var a = r.commonAncestorContainer; a = a.nodeType === 1 ? a : a.parentNode;
    if (a && a.closest && a.closest('[contenteditable]') && !a.closest('#abx,#abxF')) last = r.cloneRange();
  });
  function getRange() {
    var s = getSelection();
    if (s.rangeCount && !s.getRangeAt(0).collapsed) { var r = s.getRangeAt(0), a = r.commonAncestorContainer; a = a.nodeType === 1 ? a : a.parentNode; if (a && a.closest && a.closest('[contenteditable]')) return r; }
    if (last && last.commonAncestorContainer.isConnected) return last;
    return null;
  }
  function wrap(css) {
    var r = getRange(); if (!r) { toast('먼저 바꿀 글자를 드래그해 선택하세요.'); return; }
    var sp = D.createElement('span'); for (var k in css) sp.style[k] = css[k];
    sp.appendChild(r.extractContents()); r.insertNode(sp);
    sp.querySelectorAll('span').forEach(function (c) { for (var k in css) c.style[k] = ''; });
    var s = getSelection(), n = D.createRange(); n.selectNodeContents(sp); s.removeAllRanges(); s.addRange(n); last = n.cloneRange();
    refit(); persist(); toast('적용했습니다.');
  }
  function clearFmt() {
    var r = getRange(); if (!r) { toast('먼저 글자를 선택하세요.'); return; }
    var a = r.commonAncestorContainer; a = a.nodeType === 1 ? a : a.parentNode;
    a.querySelectorAll('span[style]').forEach(function (s) { if (r.intersectsNode(s)) { while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s); s.remove(); } });
    refit(); persist(); toast('서식을 지웠습니다.');
  }
  function swatches() {
    return COLORS.map(function (c) { return '<button type="button" class="sw" data-c="' + c + '" style="background:' + c + '" title="글자색 ' + c + '"></button>'; }).join('');
  }
  var fm = D.getElementById('fmt');
  if (fm) {
    /* 기존 서식줄이 있는 페이지 : 색 견본을 더하고, 색 선택기는 선택 영역을 잃지 않도록 다시 연결 */
    var fc = D.getElementById('fColor');
    if (fc) {
      var nfc = fc.cloneNode(true); fc.parentNode.replaceChild(nfc, fc);
      var sw = D.createElement('span'); sw.setAttribute('data-adm', ''); sw.id = 'abxSw'; sw.style.cssText = 'display:inline-flex;gap:4px;align-items:center'; sw.innerHTML = swatches();
      nfc.parentNode.insertBefore(sw, nfc.nextSibling);
      nfc.addEventListener('change', function () { wrap({ color: this.value }); });
      sw.addEventListener('mousedown', function (e) { e.preventDefault(); });
      sw.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) wrap({ color: b.getAttribute('data-c') }); });
      var sty = D.createElement('style'); sty.setAttribute('data-adm', ''); sty.textContent = '#abxSw .sw{width:18px;height:18px;padding:0!important;border-radius:50%;border:1px solid #5c7c77}'; D.head.appendChild(sty);
    }
  } else {
    /* 서식줄이 없는 페이지 : 같은 서식줄을 만들어 줍니다 */
    var f = D.createElement('div'); f.id = 'abxF'; f.setAttribute('data-adm', '');
    f.innerHTML = '<b class="t">서식</b>' +
      '<select id="aFont" title="글꼴"><option value="">글꼴</option><option>system-ui</option><option>Malgun Gothic</option><option>Gulim</option><option>Dotum</option><option>Batang</option><option>NanumGothic</option><option>Georgia</option></select>' +
      '<select id="aSize" title="글자 크기(pt)"><option value="">크기</option><option>7</option><option>8</option><option>9</option><option>10</option><option>11</option><option>12</option><option>14</option><option>16</option><option>18</option><option>22</option></select>' +
      '<span style="color:#4b6560">글자색</span>' + swatches() + '<input type="color" id="aColor" value="var(--navy,#162724)" title="그 밖의 색">' +
      '<button type="button" id="aB"><b>B</b></button><button type="button" id="aU"><u>U</u></button><button type="button" id="aClr">서식 지우기</button>';
    D.body.appendChild(f);
    f.addEventListener('mousedown', function (e) { if (!e.target.closest('select,input')) e.preventDefault(); });
    f.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) wrap({ color: b.getAttribute('data-c') }); });
    D.getElementById('aFont').addEventListener('change', function () { if (this.value) wrap({ fontFamily: this.value + ',sans-serif' }); this.value = ''; });
    D.getElementById('aSize').addEventListener('change', function () { if (this.value) wrap({ fontSize: this.value + 'pt' }); this.value = ''; });
    D.getElementById('aColor').addEventListener('change', function () { wrap({ color: this.value }); });
    D.getElementById('aB').addEventListener('click', function () { wrap({ fontWeight: '700' }); });
    D.getElementById('aU').addEventListener('click', function () { wrap({ textDecoration: 'underline' }); });
    D.getElementById('aClr').addEventListener('click', clearFmt);
  }
})();
