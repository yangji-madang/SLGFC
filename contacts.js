/* SLGFC 공통 담당자 표시 : contacts.json 의 담당자 목록과 '적용 담당자(active)'를 읽어 모든 페이지 하단에 표시
   - 어떤 담당자를 쓸지는 contacts_admin.html(담당자 공통 관리)에서 한 번만 고르며, 그 선택이 SLGFC 폴더 이하 모든 페이지의
     보기·인쇄 화면에 똑같이 적용됩니다(고르지 않으면 어느 페이지에도 표시하지 않음).
   - 각 페이지에는 인쇄할 때만 「담당자정보 표시하기 / 담당자정보 표시하지 않기」를 고르는 선택 칸이 나타납니다.
     (적용 담당자가 없으면 이 선택 칸도 나타나지 않습니다.)
   - 사용법 : 푸터의 담당자 자리에 data-ct 속성을 넣고, 페이지 끝에 이 스크립트를 한 줄 넣습니다.
       <span class="l" data-ct></span> ... <script src="../contacts.js"></script>
   - 다른 스크립트는 SLGCT.text() / SLGCT.sel() / SLGCT.ready(fn) 으로 값을 가져갑니다. */
(function () {
  if (window.SLGCT) return;
  var cs = document.currentScript, src = cs ? cs.src : '';
  var base = src ? src.replace(/[^\/]*(\?.*)?$/, '') : '';
  var PKEY = 'slgfc_ct_print';          /* 인쇄 시 표시 여부(이 브라우저, 모든 페이지 공통) : 'show' | 'hide' */
  var data = { contacts: [], active: '' }, loaded = false, cbs = [];

  function list() { return (data.contacts || []).filter(function (x) { return x && String(x.t || '').trim(); }); }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function sel() {
    var a = data.active, ok = false;
    list().forEach(function (x) { if (x.id === a) ok = true; });
    return ok ? a : '';
  }
  function text() {
    var s = sel(), r = '';
    list().forEach(function (x) { if (x.id === s) r = String(x.t); });
    return r;
  }
  function printMode() { return lsGet(PKEY) === 'hide' ? 'hide' : 'show'; }

  function apply() {
    var t = text();
    Array.prototype.forEach.call(document.querySelectorAll('[data-ct]'), function (e) { e.textContent = t; });
    document.documentElement.classList.toggle('slgct-nop', printMode() === 'hide');
    try { document.dispatchEvent(new CustomEvent('slgct', { detail: { text: t } })); } catch (e) {}
  }

  var css = '.slgct-pr{display:inline-block;font:inherit;font-size:12px;vertical-align:middle;white-space:nowrap}' +
    '.slgct-pr select{font:inherit;font-size:12px;padding:4px 6px;border:1px solid var(--navy,#114038);border-radius:4px;background:#fff;color:var(--navy,#114038);cursor:pointer;max-width:100%}' +
    '.slgct-fl{position:fixed;top:8px;right:10px;z-index:90}' +
    '@media print{.slgct-pr,.slgct-fl{display:none!important}' +
    'html.slgct-nop [data-ct],html.slgct-nop #ctc,html.slgct-nop #ctct{visibility:hidden!important}}';
  function addCss() {
    if (document.getElementById('slgctCss')) return;
    var s = document.createElement('style'); s.id = 'slgctCss'; s.textContent = css; document.head.appendChild(s);
  }
  function mount(d) {
    var tgt = document.getElementById('ctMount');
    if (tgt) { tgt.appendChild(d); return; }
    var p = document.getElementById('prt') || document.querySelector('button[onclick*="window.print"]');
    if (p && p.parentNode) { p.parentNode.insertBefore(d, p); return; }
    var b = document.querySelector('.bar,.toolbar,#top');
    if (b) { b.appendChild(d); return; }
    d.classList.add('slgct-fl'); document.body.appendChild(d);
  }
  /* 인쇄할 때만 고르는 선택 칸 : 담당자정보 표시하기 / 표시하지 않기 */
  function build() {
    var d = document.getElementById('ctPr'), has = !!text();
    if (!has) { if (d) d.remove(); return; }
    addCss();
    if (!d) {
      d = document.createElement('label'); d.id = 'ctPr'; d.className = 'slgct-pr'; d.title = '인쇄할 때 하단 담당자 정보를 넣을지 고릅니다';
      d.innerHTML = '인쇄 <select><option value="show">담당자정보 표시하기</option><option value="hide">담당자정보 표시하지 않기</option></select>';
      mount(d);
      d.querySelector('select').addEventListener('change', function () {
        try { localStorage.setItem(PKEY, this.value); } catch (e) {}
        apply();
      });
    }
    d.querySelector('select').value = printMode();
  }

  function done() {
    loaded = true; apply(); build();
    var q = cbs; cbs = []; q.forEach(function (f) { try { f(); } catch (e) {} });
  }
  function load() {
    var u = (base || '') + 'contacts.json';
    try {
      fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (j && Array.isArray(j.contacts)) data = j; done(); })
        .catch(function () { done(); });
    } catch (e) { done(); }
  }
  /* 다른 창에서 인쇄 선택을 바꾸면 이 페이지도 따라감 */
  window.addEventListener('storage', function (e) { if (e.key === PKEY) { apply(); build(); } });

  window.SLGCT = {
    list: list, sel: sel, text: text, admin: false,
    setSel: function () {},   /* 예전 페이지별 선택은 없어짐 : 담당자 공통 관리 페이지에서만 지정 */
    printMode: printMode,
    ready: function (f) { if (loaded) { try { f(); } catch (e) {} } else { cbs.push(f); } }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
