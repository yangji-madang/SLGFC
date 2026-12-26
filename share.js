/* SLGFC 공유용(share) 공통 스크립트 (share.js)
   ① 공유용 페이지(○○_share.html) : 같은 폴더의 조회 페이지(○○.html)를 그대로 불러와 보여 주고,
      그 위에 copyright 워터마크(대각선 3줄·투명 그라데이션)를 덧씌웁니다. 조회 페이지가 GitHub 반영으로 바뀌면 공유용도 자동으로 같은 내용이 됩니다.
      · 화면 하단의 담당자정보·copyright 줄은 공유용에서는 숨깁니다(워터마크로 대체).
      · 주소 끝에 ?print=1 을 붙여 열면 열리자마자 인쇄 화면이 나옵니다.
   ② 관리 페이지(○○_admin.html) 및 관리 페이지에서 이어 연 조회 페이지 : 상단 막대에 「공유용」 버튼을 달아, 누르면 ○○_share.html 을 새 창으로 열어 바로 인쇄 화면을 띄웁니다.
   - 사용법(공유용 페이지) : <script src="../share.js" data-view="○○.html"></script>  (data-view 를 생략하면 파일명에서 _share 를 뺀 이름)
   - 사용법(관리 페이지)   : 페이지 끝에 <script src="../share.js"></script> 한 줄 (루트 폴더는 share.js)
   - 조회 페이지·그 밖의 페이지에서는 아무 일도 하지 않습니다.
   - 워터마크 연도는 제작일 기준으로 고정합니다(아래 YEAR). 재발행 때 해당 연도로 고쳐서 GitHub 에 반영합니다. */
(function () {
  if (window.__slgShare) return; window.__slgShare = 1;
  var YEAR = '2026';
  var WM_TEXT = 'ⓒ' + YEAR + '. YOON HYUNCHUL, ALL RIGHTS RESERVED.';
  var cs = document.currentScript;
  var file = ''; try { file = decodeURIComponent(location.pathname).split('/').pop() || ''; } catch (e) { file = location.pathname.split('/').pop() || ''; }
  var isShare = /_share\.html$/i.test(file), isAdmin = /_admin\.html$/i.test(file);
  var FLAG = 'slg_adm';
  if (isShare) loader();
  else if (isAdmin) { try { sessionStorage.setItem(FLAG, '1'); } catch (e) { }
    /* 세금 개요 4종(조회 페이지가 [인포그래픽][상세] 탭 한 파일) : 관리 화면에 맞는 탭으로 공유용을 엽니다 */
    var tx = /^((?:corp|inh|gift|inc)tax_info)(_graph)?_admin\.html$/i.exec(file);
    adminBtn(tx ? tx[1] + '_share.html?print=1#' + (tx[2] ? 'graph' : 'detail') : file.replace(/_admin\.html$/i, '_share.html') + '?print=1'); }
  else if (window.top === window && /\.html$/i.test(file) && flagOn()) { /* 관리 페이지에서 이어 연 조회 페이지(탭 이동 등)에도 같은 버튼 */
    var sh = file.replace(/\.html$/i, '_share.html');
    fetch(sh, { method: 'HEAD', cache: 'no-cache' }).then(function (r) { if (r.ok) adminBtn(sh + '?print=1'); }).catch(function () { });
  }
  function flagOn() { try { return sessionStorage.getItem(FLAG) === '1'; } catch (e) { return false; } }

  /* ============ ② 관리 페이지 : 공유용 버튼 ============ */
  function adminBtn(target) {
    if (window.top !== window) { try { var o = document.getElementById('bShare'); if (o) o.remove(); } catch (e) { } return; } /* 탭 안에 끼워진 관리 화면은 바깥 화면의 버튼을 씁니다 */
    function mount() {
      if (!document.getElementById('slgShareCss')) {
        var st = document.createElement('style'); st.id = 'slgShareCss'; st.setAttribute('data-adm', '');
        st.textContent = '#bShare{font:inherit;font-size:13px;line-height:1.2;padding:5px 12px;margin:2px;border:1px solid #1f6b43;border-radius:4px;background:#1f6b43;color:#fff;font-weight:700;cursor:pointer;white-space:nowrap}' +
          '#bShare:hover{background:#17542f}#bShare.slg-float{position:fixed;left:8px;bottom:48px;z-index:2147483000;box-shadow:0 1px 4px rgba(0,0,0,.35)}' +
          '@media print{#bShare{display:none!important}}';
        document.head.appendChild(st);
      }
      var b = document.getElementById('bShare');
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.id = 'bShare'; b.setAttribute('data-adm', '');
        b.textContent = '공유용'; b.title = '공유용 인쇄 화면(워터마크 포함)을 엽니다. GitHub 에 반영된 조회 화면 기준입니다.';
        document.body.appendChild(b);
      }
      /* 탭으로 나뉜 관리 페이지: 지금 보이는 상단 막대로 버튼을 옮겨, 어느 탭에서나 보이게 합니다 */
      function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; }
      var busy = false;
      function place() {
        if (busy) return; busy = true;
        try {
          var p = b.parentNode;
          if (p && p !== document.body && vis(p) && vis(b)) { busy = false; return; }
          var bar = null, cand = document.querySelectorAll('.bar,.tb,.tbw,.top,.admin-top,.hd,.savebar,#bar');
          for (var i = 0; i < cand.length; i++) { if (vis(cand[i])) { bar = cand[i]; break; } }
          if (bar) { if (b.className) b.className = ''; if (b.parentNode !== bar || bar.firstChild !== b) bar.insertBefore(b, bar.firstChild); }
          else { if (b.className !== 'slg-float') b.className = 'slg-float'; if (b.parentNode !== document.body) document.body.appendChild(b); }
        } catch (e) { }
        busy = false;
      }
      place();
      try { new MutationObserver(place).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); } catch (e) { }
      document.addEventListener('click', function () { setTimeout(place, 60); }, true);
      setInterval(place, 800);
      /* 저장된 관리 페이지에는 버튼이 글자로만 남으므로, 열 때마다 클릭 동작을 다시 연결합니다 */
      b.onclick = function () { var t = target.indexOf('#') < 0 ? target + location.hash : target; var w = window.open(t, '_blank'); if (!w) location.href = t; };
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  }

  /* ============ ① 공유용 페이지 ============ */
  function loader() {
    var viewName = (cs && cs.getAttribute('data-view')) || file.replace(/_share\.html$/i, '.html');
    var autoPrint = /[?&]print=1(&|$)/.test(location.search);
    var D0 = 'hypot(100cqw,100cqh)';
    var CSS =
      '<style id="slg-wm-css">' +
      '#slg-wm{position:fixed;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:2147483000;container-type:size;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '#slg-wm .l{position:absolute;display:block;white-space:nowrap;line-height:1;font-weight:400;letter-spacing:0;' +
      'font-family:Arial,"Malgun Gothic","Apple SD Gothic Neo",sans-serif;' +
      'font-size:calc(' + D0 + '*.78/var(--slg-emw,27));transform-origin:0 0;' +
      'color:rgba(23,41,74,.3);' +
      'background:linear-gradient(90deg,rgba(23,41,74,.38),rgba(176,132,53,.3) 55%,rgba(23,41,74,.18));' +
      '-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;user-select:none}' +
      /* 가장 긴 대각선 1줄(왼쪽 아래 → 오른쪽 위, 글자 전체가 보이도록 양끝 여유) + 그 위·아래 중간 위치 각 1줄(첫 글자 ⓒ2026. 부터 시작) */
      '#slg-wm .l0{left:0;top:100cqh;transform:rotate(calc(atan2(100cqh,100cqw)*-1)) translate(calc(' + D0 + '*.11),-50%)}' +
      '#slg-wm .l1{left:0;top:50cqh;transform:rotate(calc(atan2(100cqh,100cqw)*-1)) translate(calc(' + D0 + '*.03),-50%)}' +
      '#slg-wm .l2{left:50cqw;top:100cqh;transform:rotate(calc(atan2(100cqh,100cqw)*-1)) translate(calc(' + D0 + '*.03),-50%)}' +
      '[data-ct],#ctc,#ctct,[data-slg-hide]{visibility:hidden!important}.slgct-pr,#ctPr{display:none!important}' +
      '</style>';
    var DIV = '<div id="slg-wm" aria-hidden="true"><span class="l l0">' + WM_TEXT + '</span><span class="l l1">' + WM_TEXT + '</span><span class="l l2">' + WM_TEXT + '</span></div>';
    var CPRE = /^\s*(?:ⓒ|©|\(C\))\s*(?:\d{4}|\{YEAR\})\s*\.\s*YOON HYUNCHUL,\s*ALL RIGHTS?\s+RESERVED\.?\s*$/i;

    function fail(msg) {
      document.body.innerHTML = '<p style="font:15px/1.6 system-ui,\'Malgun Gothic\',sans-serif;padding:24px;color:#a5372f">' + msg +
        ' <a href="' + viewName + '">조회 페이지로 이동</a></p>';
    }
    function fit(doc) { /* 문구 글자 너비를 재어 대각선 길이에 맞는 글자 크기 비율(--slg-emw)을 정합니다 */
      try {
        var l = doc.querySelector('#slg-wm .l0'); if (!l) return;
        var pr = doc.getElementById('slg-wm'), keep = l.style.fontSize;
        l.style.fontSize = '100px'; l.style.transform = 'none';
        var w = l.getBoundingClientRect().width; l.style.fontSize = keep; l.style.transform = '';
        if (w > 0) pr.style.setProperty('--slg-emw', (w / 100).toFixed(3));
      } catch (e) { }
    }
    function hideFooter(doc) { /* 담당자정보·copyright 줄은 공유용에서 숨김(워터마크로 대체) */
      try {
        var all = doc.body.getElementsByTagName('*');
        for (var i = 0; i < all.length; i++) {
          var e = all[i];
          if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT)$/.test(e.tagName) || e.id === 'slg-wm' || (e.closest && e.closest('#slg-wm'))) continue;
          var t = e.textContent; if (!t || t.length > 120 || !CPRE.test(t)) continue;
          var inner = false; for (var c = 0; c < e.children.length; c++) { if (CPRE.test(e.children[c].textContent)) { inner = true; break; } }
          if (!inner) e.setAttribute('data-slg-hide', '');
        }
      } catch (x) { }
    }
    function visFrames(doc) {
      var a = [];
      try {
        Array.prototype.forEach.call(doc.querySelectorAll('iframe'), function (f) {
          if (f.id === 'prfr') return;
          var r = f.getBoundingClientRect(), s = doc.defaultView.getComputedStyle(f);
          if (r.width > 200 && r.height > 100 && s.display !== 'none' && s.visibility !== 'hidden') a.push(f);
        });
      } catch (e) { }
      return a;
    }
    function prune(doc) { /* 탭(iframe)이 화면을 채우는 페이지는 그 안쪽 화면의 워터마크만 쓰고 바깥 것은 끕니다(이중 방지) */
      try { var w = doc.getElementById('slg-wm'); if (w) w.style.display = visFrames(doc).length ? 'none' : ''; } catch (e) { }
    }
    function prep(doc) {
      try {
        if (!doc || !doc.body || !doc.head) return;
        if (!doc.getElementById('slg-wm')) {
          if (!doc.getElementById('slg-wm-css')) doc.head.insertAdjacentHTML('beforeend', CSS);
          doc.body.insertAdjacentHTML('beforeend', DIV);
        }
        fit(doc); hideFooter(doc); prune(doc);
        var win = doc.defaultView;
        if (win && !win.__slgPrep) {
          win.__slgPrep = 1;
          win.addEventListener('beforeprint', function () { fit(doc); hideFooter(doc); prune(doc); });
          win.addEventListener('resize', function () { fit(doc); prune(doc); });
          doc.addEventListener('click', function () { setTimeout(function () { prune(doc); }, 80); }, true);
        }
        watch(doc, 0);
      } catch (e) { }
    }
    /* 탭·인쇄용으로 나중에 열리는 iframe(중첩 포함)에도 같은 워터마크를 넣습니다 */
    function watch(doc, depth) {
      if (depth > 3 || doc.__slgWatch) return; doc.__slgWatch = 1;
      function hook(f) {
        if (f.__slgHook) return; f.__slgHook = 1;
        var go = function () {
          try {
            var d = f.contentDocument;
            if (!d || !d.body || d.URL === 'about:blank') return;
            prep(d); prune(doc);
          } catch (e) { }
        };
        f.addEventListener('load', go); go();
      }
      Array.prototype.forEach.call(doc.querySelectorAll('iframe'), hook);
      try {
        new MutationObserver(function () { Array.prototype.forEach.call(doc.querySelectorAll('iframe'), hook); prune(doc); })
          .observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      } catch (e) { }
    }
    function after() {
      prep(document);
      setTimeout(function () { prep(document); prune(document); }, 1200);
      if (autoPrint) {
        var go = function () {
          var t0 = Date.now();
          (function wait() {
            var fr = visFrames(document), ok = true;
            fr.forEach(function (f) { try { if (f.contentDocument.readyState !== 'complete' || f.contentDocument.URL === 'about:blank') ok = false; } catch (e) { } });
            if (!ok && Date.now() - t0 < 8000) return setTimeout(wait, 300);
            setTimeout(function () {
              prep(document);
              var b = document.getElementById('prt');
              if (fr.length && b) b.click(); else window.print(); /* 탭 페이지는 화면의 [인쇄] 버튼 경로(안쪽 화면 인쇄)를 그대로 씁니다 */
            }, 1500);
          })();
        };
        try { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go, go); } catch (e) { go(); }
      }
    }

    fetch(viewName, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
      var h = html.indexOf('</head>');
      if (h >= 0) html = html.slice(0, h) + CSS + html.slice(h); else html = CSS + html;
      var b = html.lastIndexOf('</body>');
      if (b >= 0) html = html.slice(0, b) + DIV + html.slice(b); else html += DIV;
      document.open(); document.write(html); document.close();
      if (document.readyState === 'complete') after(); else window.addEventListener('load', after);
    }).catch(function () { fail('조회 페이지를 불러오지 못했습니다.'); });
  }
})();
