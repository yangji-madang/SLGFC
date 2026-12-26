/* SLGFC 공통 담당자 표시 : contacts.json 의 담당자 목록을 읽어, 각 조회 화면에서 골라 하단에 표시
   - 선택 칸 이름(기본 '인쇄화면 표기')도 공통 관리에서 수정합니다.
   - 담당자 추가·수정·삭제·순서는 contacts_admin.html(담당자 공통 관리)에서 합니다.
   - 각 페이지 상단의 「인쇄화면 표기」 선택 칸에서 담당자 한 명 또는 「담당자 정보 표시하지 않기」를 고릅니다(화면·인쇄 공통).
   - 선택은 페이지마다 따로 이 브라우저에 기억합니다. 고르기 전에는 공통 관리의 '기본 담당자'를 표시합니다. 탭 안의 화면은 바깥 페이지의 선택을 따릅니다.
   - 사용법 : 푸터의 담당자 자리에 data-ct 속성을 넣고, 페이지 끝에 이 스크립트를 한 줄 넣습니다.
       <span class="l" data-ct></span> ... <script src="../contacts.js"></script>
   - 다른 스크립트는 SLGCT.text() / SLGCT.sel() / SLGCT.ready(fn) 으로 값을 가져갑니다. */
(function () {
  if (window.SLGCT) return;
  var cs = document.currentScript, src = cs ? cs.src : '';
  var base = src ? src.replace(/[^\/]*(\?.*)?$/, '') : '';
  /* 본문 검색(보기 페이지 공통) 연동 */
  if (!window.__slgFindReq) { window.__slgFindReq = 1; var fd = document.createElement('script'); fd.src = base + 'pagefind.js'; document.head.appendChild(fd); }
  /* 정부지원제도 핵심 수치 강조 연동 */
  if (!window.__slgHlReq) { window.__slgHlReq = 1; var hl = document.createElement('script'); hl.src = base + 'hlnum.js'; document.head.appendChild(hl); }
  /* '법령 확인 필요' 알림 연동 */
  if (!window.__slgLawReq) { window.__slgLawReq = 1; var lw = document.createElement('script'); lw.src = base + 'lawnote.js'; document.head.appendChild(lw); }
  /* 휴대폰 화면 폭 맞춤 연동 */
  if (!window.__slgFitReq) { window.__slgFitReq = 1; var mf = document.createElement('script'); mf.src = base + 'mobilefit.js'; document.head.appendChild(mf); }
  /* 탭(iframe) 안의 화면은 contacts.js 를 쓰는 가장 바깥 페이지의 선택을 따른다 */
  var HOST = window;
  try {
    for (var w = window; w !== w.parent;) {
      w = w.parent;
      if (w.document.querySelector('script[src*="contacts.js"]')) HOST = w;
    }
  } catch (e) {}
  /* 선택값 저장 이름 : 주소의 '.html' 유무·끝의 '/'·_admin/_print 와 상관없이 같은 페이지는 같은 이름 */
  var PK = HOST.location.pathname.replace(/\/+$/, '').replace(/\.html$/i, '').replace(/_(admin|print)$/i, '');
  var KEY = 'slgfc_ct_pick:' + PK;   /* 값 : 담당자 id, 'none'(표시하지 않기), 없음(기본 담당자) */
  try { localStorage.removeItem('slgfc_ct_print'); } catch (e) {}   /* 예전 '인쇄 시 표시/숨김' 값 정리 */
  var data = { contacts: [] }, loaded = false, cbs = [];
  var LABEL = '인쇄화면 표기';   /* 선택 칸 이름 : 공통 관리의 contacts.json 'label' 이 있으면 그 값 */
  function labelText() { return String(data.label || '').trim() || LABEL; }

  function list() { return (data.contacts || []).filter(function (x) { return x && String(x.t || '').trim(); }); }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  var mem = null;   /* 저장소를 못 쓰는 환경에서도 지금 화면에는 적용 */
  function sel() {
    var v = mem !== null ? mem : lsGet(KEY), ids = list().map(function (x) { return x.id; });
    if (v === 'none') return '';
    if (ids.indexOf(v) >= 0) return v;
    return ids.indexOf(data.active) >= 0 ? data.active : '';   /* 고르기 전 : 기본 담당자 */
  }
  function text() {
    var s = sel(), r = '';
    list().forEach(function (x) { if (x.id === s) r = String(x.t); });
    return r;
  }
  function printMode() { return sel() ? 'show' : 'hide'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function apply() {
    var t = text();
    Array.prototype.forEach.call(document.querySelectorAll('[data-ct]'), function (e) { e.textContent = t; });
    document.documentElement.classList.toggle('slgct-nop', !t);
    try { document.dispatchEvent(new CustomEvent('slgct', { detail: { text: t } })); } catch (e) {}
  }
  function refresh() {
    mem = null; apply(); build();
    for (var i = 0; i < window.frames.length; i++) { try { if (window.frames[i].SLGCT) window.frames[i].SLGCT.refresh(); } catch (e) {} }
  }
  function setSel(id) {
    var v = id || 'none';
    try { localStorage.setItem(KEY, v); } catch (e) { mem = v; apply(); build(); return; }
    refresh();
  }

  var css = '.slgct-pr{display:inline-block;font:inherit;font-size:12px;vertical-align:middle;white-space:nowrap}' +
    '.slgct-pr select{font:inherit;font-size:12px;padding:4px 6px;border:1px solid var(--navy,#114038);border-radius:4px;background:#fff;color:var(--navy,#114038);cursor:pointer;width:auto;max-width:min(460px,78vw)}' +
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
  /* 조회 화면의 담당자 선택 칸 : 담당자(가나다순) 또는 표시하지 않기 */
  function build() {
    var d = document.getElementById('ctPr');
    if (d && !d._slg) { d.remove(); d = null; }   /* 페이지에 남아 있는 예전 선택 칸은 교체 */
    var l = list().slice().sort(function (x, y) { return String(x.t).localeCompare(String(y.t), 'ko'); });
    if (HOST !== window || !l.length) { if (d) d.remove(); return; }
    addCss();
    if (!d) {
      d = document.createElement('label'); d.id = 'ctPr'; d._slg = 1; d.className = 'slgct slgct-pr'; d.title = '화면과 인쇄물 하단에 표시할 담당자를 고릅니다';
      d.innerHTML = '<span></span> <select></select>';
      d.firstChild.textContent = labelText();
      mount(d);
      d.querySelector('select').addEventListener('change', function () { setSel(this.value); });
    }
    var h = '<option value="">담당자 정보 표시하지 않기</option>';
    l.forEach(function (x) { h += '<option value="' + esc(x.id) + '">' + esc(x.t) + '</option>'; });
    var q = d.querySelector('select'); q.innerHTML = h; q.value = sel();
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
  /* 다른 창·바깥 화면에서 선택을 바꾸면 이 화면도 따라감 */
  window.addEventListener('storage', function (e) { if (e.key === KEY) refresh(); });
  window.addEventListener('beforeprint', apply);

  window.SLGCT = {
    list: list, sel: sel, text: text, setSel: setSel, refresh: refresh, admin: false,
    printMode: printMode,
    ready: function (f) { if (loaded) { try { f(); } catch (e) {} } else { cbs.push(f); } }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
