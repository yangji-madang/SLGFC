/* ===== kms_portal.js : Portal1(kms_gate.html) · Portal2(yo_portal.html) 공통 엔진 =====
   데이터는 kms_data.json 에 있습니다. 직접 고치지 말고 관리화면(kms_admin.html)에서 수정·저장하세요.
   표시 규칙: 링크는 고정(즐겨찾기) 항목이 맨 앞(고정끼리는 지정한 순서) → 나머지는 영문→한글 가나다순. 대분류·중분류는 지정한 순서 */
/* 이름 정렬: 영문(숫자 포함)이 한글보다 먼저, 같은 종류끼리는 가나다·ABC순(대소문자 무시) */
const isEn = function(t){ return /^[A-Za-z0-9]/.test(String(t).trim()); };
const ko = function(a, b){
  const ea = isEn(a), eb = isEn(b);
  if (ea !== eb) return ea ? -1 : 1;
  return String(a).trim().localeCompare(String(b).trim(), "ko", { sensitivity: "base", numeric: true });
};
const norm = function(t){ return String(t).toLowerCase().replace(/\s+/g, ""); };
const normQ = function(t){ return norm(t).replace(/^#+/, ""); };   /* '#세금' 처럼 # 를 붙여도 검색됨 */

/* 고정 항목을 앞에 두고, auto 이면 나머지를 가나다순으로 */
function ordered(list, auto, key){
  const pins = list.filter(function(x){ return x.pin; });
  const rest = list.filter(function(x){ return !x.pin; });
  if (auto) rest.sort(function(x, y){ return ko(key(x), key(y)); });
  return pins.concat(rest);
}

const root = document.getElementById("gate");

/* 이 페이지가 어느 포털인지: kms_gate.html = p1(Portal1), yo_portal.html = p2(Portal2). 각 파일 맨 아래 window.KMS_PORTAL 로 정함 */
const PORTAL = (window.KMS_PORTAL === "p2") ? "p2" : "p1";
/* 항목의 노출 대상: scope 가 없으면 전체(두 포털 모두), "p1"/"p2" 이면 그 포털만 */
function inScope(x){ return !x.scope || x.scope === PORTAL; }
/* 포털별 화면 설정: p1 은 데이터 맨 위 항목, p2 는 data.p2 */
function portalSettings(data){
  if (PORTAL === "p2") {
    const q = data.p2 || {};
    return { title: q.title || "YO's Portal", footer: q.footer || data.footer, bg: q.bg || data.bg,
             bgY: (typeof q.bgY === "number") ? q.bgY : data.bgY, theme: q.theme || "wine" };
  }
  return { title: data.title, footer: data.footer, bg: data.bg, bgY: data.bgY, theme: data.theme || "wine" };
}

function upA(t){ return String(t).replace(/[a-z]+/g, function(m){ return m.toUpperCase(); }); }

function start(data){
  const S = portalSettings(data);   /* 이 포털의 제목·하단 문구·배경·테마 (관리화면에서 수정) */
  if (typeof S.title === "string" && S.title.trim()) document.title = S.title.trim();
  if (S.theme && S.theme !== "wine") document.documentElement.setAttribute("data-theme", S.theme);
  if (S.footer) {
    if (S.footer.notice) document.getElementById("fNotice").textContent = S.footer.notice;
    if (S.footer.copyright) document.getElementById("fCopy").textContent = upA(S.footer.copyright);
  }
  if (S.bg) document.documentElement.style.setProperty("--bg-img", 'url("' + S.bg + '")');
  if (typeof S.bgY === "number") document.documentElement.style.setProperty("--bg-y", S.bgY + "%");
  const model = [];   /* 검색에 쓰는 구조: 대분류 > 중분류 > 링크 */

  ordered(data.sections.filter(inScope), false, function(s){ return s.title; }).forEach(function(sec){
    const box = document.createElement("section");
    box.className = "panel section";
    const h = document.createElement("h2");
    h.textContent = sec.title;
    box.appendChild(h);
    const secModel = { title: sec.title, box: box, subs: [] };

    ordered(sec.groups.filter(inScope), sec.sort, function(g){ return g.title; }).forEach(function(g){
      const sub = document.createElement("div");
      sub.className = "sub";
      const h3 = document.createElement("h3");
      h3.textContent = g.title;
      sub.appendChild(h3);
      const rows = document.createElement("div");
      rows.className = "lrows";
      const rowList = [];   /* 줄바꿈으로 나뉜 줄: { el, links } */
      const store = [];
      let cur = null;
      /* 관리화면에서 정한 순서 그대로(고정 항목만 앞으로). br 항목은 줄바꿈 표시 */
      ordered(g.links.filter(inScope), false, function(l){ return l.label; }).forEach(function(item){
        if (item.br) { if (cur && cur.links.length) cur = null; return; }   /* 맨 앞·연속 줄바꿈은 무시 */
        if (!cur) {
          const row = document.createElement("div");
          row.className = "links";
          rows.appendChild(row);
          cur = { el: row, links: [] };
          rowList.push(cur);
        }
        const a = document.createElement("a");
        a.className = "link" + (item.pin ? " pinned" : "");
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = item.label;
        if (item.tags && item.tags.length) a.title = item.tags.map(function(t){ return "#" + t; }).join(" ");
        cur.el.appendChild(a);
        const rec = { el: a, label: item.label, tags: (item.tags || []).map(normQ) };
        cur.links.push(rec);
        store.push(rec);
      });
      if (!store.length) return;   /* 이 포털에 보일 링크가 없는 중분류는 만들지 않음 */
      sub.appendChild(rows);
      box.appendChild(sub);
      secModel.subs.push({ title: g.title, el: sub, links: store, rows: rowList });
    });
    if (secModel.subs.length) model.push(secModel);   /* 보일 중분류가 없는 대분류도 만들지 않음 */
  });

  /* ----- 검색 영역 (맨 위) ----- */
  const sp = document.createElement("section");
  sp.className = "panel search";
  sp.innerHTML =
    '<input id="kw" class="kw" type="search" placeholder="키워드·#해시태그 검색 (예: 국세, 안전, #공시)" autocomplete="off" aria-label="키워드 검색">' +
    '<div class="pick">' +
      '<label>대분류 <select id="s1" aria-label="대분류"></select></label>' +
      '<label>중분류 <select id="s2" aria-label="중분류"></select></label>' +
      '<button id="rs" class="reset" type="button">초기화</button>' +
      '<span id="cnt" class="count"></span>' +
    '</div>';
  root.innerHTML = "";
  root.appendChild(sp);
  model.forEach(function(m){ root.appendChild(m.box); });

  const empty = document.createElement("p");
  empty.className = "panel empty hide";
  empty.textContent = "검색 결과가 없습니다.";
  root.appendChild(empty);

  const kw = document.getElementById("kw");
  const s1 = document.getElementById("s1");
  const s2 = document.getElementById("s2");
  const cnt = document.getElementById("cnt");

  function opt(v, t){ const o = document.createElement("option"); o.value = v; o.textContent = t; return o; }

  s1.appendChild(opt("", "전체"));
  model.forEach(function(m, i){ s1.appendChild(opt(String(i), m.title)); });

  /* 중분류: 대분류를 고르면 그 하위항목만, 고르지 않으면 모든 중분류를 보여줌. 값은 "대분류번호|중분류번호" */
  function fillS2(){
    const prev = s2.value;
    s2.innerHTML = "";
    s2.appendChild(opt("", "전체"));
    model.forEach(function(m, mi){
      if (s1.value !== "" && Number(s1.value) !== mi) return;
      m.subs.forEach(function(sub, si){ s2.appendChild(opt(mi + "|" + si, sub.title)); });
    });
    const ok = Array.prototype.some.call(s2.options, function(o){ return o.value === prev; });
    s2.value = ok ? prev : "";
  }

  /* ----- 필터 적용 ----- */
  function apply(){
    const q = normQ(kw.value);
    const a = s1.value;
    const bp = s2.value === "" ? null : s2.value.split("|").map(Number);
    let shown = 0;

    model.forEach(function(m, mi){
      let secVisible = 0;
      const secOk = (a === "" || Number(a) === mi) && (bp === null || bp[0] === mi);
      m.subs.forEach(function(sub, si){
        const subOk = secOk && (bp === null || bp[1] === si);
        let subVisible = 0;
        sub.links.forEach(function(l){
          let ok = subOk;
          /* 키워드는 링크 이름과 해시태그만 검색 (대분류·중분류 이름은 제외) */
          if (ok && q !== "") ok = norm(l.label).indexOf(q) >= 0 || l.tags.some(function(t){ return t.indexOf(q) >= 0; });
          l.el.classList.toggle("hide", !ok);
          if (ok) subVisible++;
        });
        sub.rows.forEach(function(r){   /* 보이는 링크가 없는 줄은 숨김(빈 줄 방지) */
          r.el.classList.toggle("hide", !r.links.some(function(l){ return !l.el.classList.contains("hide"); }));
        });
        sub.el.classList.toggle("hide", subVisible === 0);
        secVisible += subVisible;
      });
      m.box.classList.toggle("hide", secVisible === 0);
      shown += secVisible;
    });

    empty.classList.toggle("hide", shown !== 0);
    cnt.textContent = shown + "개";
  }

  kw.addEventListener("input", apply);
  s1.addEventListener("change", function(){ fillS2(); apply(); });
  s2.addEventListener("change", apply);
  document.getElementById("rs").addEventListener("click", function(){
    kw.value = ""; s1.value = ""; fillS2(); s2.value = ""; apply();
  });

  /* 검색해도 화면 폭이 출렁이지 않도록, 처음 모든 항목이 보일 때의 폭을 고정 */
  function lockWidth(){
    root.style.width = "";
    root.style.width = root.offsetWidth + "px";
  }
  fillS2();
  apply();
  lockWidth();
  window.addEventListener("resize", lockWidth);
}

var pv = null;
if (/[?&]preview=1/.test(location.search)) {
  try { pv = JSON.parse(sessionStorage.getItem("kms_preview") || "null"); } catch(e){ pv = null; }
}
if (pv) {
  start(pv);
  const tag = document.createElement("p");
  tag.className = "preview-tag";
  tag.textContent = "미리보기(" + (PORTAL === "p2" ? "Portal2" : "Portal1") + ") — 아직 저장되지 않은 관리화면의 편집 내용입니다";
  document.body.appendChild(tag);
} else if (window.KMS_DATA) {
  start(window.KMS_DATA);
} else {
  fetch("kms_data.json?t=" + Date.now(), { cache: "no-store" })
    .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function(){ root.innerHTML = '<p class="panel empty">데이터를 불러오지 못했습니다. 잠시 후 새로고침 해주세요.</p>'; });
}
