/* 2026·2027 비교요약 문서 공통 : 용어 풀이·법령 링크 팝업(끌어서 이동), 기준일, 인쇄 버튼 */
(function(){
 var GL={
  "첫만남이용권":"출생 후 1회, 국민행복카드 바우처(포인트)로 첫째 200만원·둘째 이상 300만원을 충전하는 제도(소득 무관). 2027년 「아이맞이지원금」으로 통합 예정(법사위·본회의 전, 미확정).",
  "부모급여":"만 0세(0~11개월) 월 100만원, 만 1세(12~23개월) 월 50만원(소득 무관). 어린이집 이용 시 보육료 바우처를 적용한 뒤 부모급여와의 차액을 현금으로 지급. 2027년 「아이맞이지원금」·「가정보육 가산금」 등으로 개편 예정.",
  "아동수당":"만 9세 미만 아동에게 매월 25일 지급. 수도권 10만원, 비수도권 10.5만원, 인구감소 우대지역 11만원, 인구감소 특별지역 12만원(지역 추가지급은 2026년 한시). 2027년 「아동기본수당」으로 개편 예정.",
  "아동기본수당":"개편안상 13세 미만 아동에게 기본지역 월 20만원(현금 10만 + 지역사랑상품권 등 10만), 우대지역 월 30만원(현금 15만 + 상품권 등 15만). 2027년 7월 시행 목표, 2027.1.1 이후 출생아 적용(법사위·본회의 전, 미확정).",
  "아이맞이지원금":"개편안상 출생 시 첫째 1,000만원·둘째 1,200만원·셋째 이상 1,500만원(우대지역 각 +500만원)을 출생 후 1년간 분기별 4회 현금 지급. 첫만남이용권·부모급여를 통합(법사위·본회의 전, 미확정).",
  "가정보육 가산금":"개편안상 0~1세 아동이 어린이집 등을 이용하지 않고 가정에서 보육할 때 아동기본수당에 월 30만원 추가 현금 지급. 정부 자료는 0~1세, 일부 안내는 24개월까지로 표현해 경계는 확정 안내 확인 필요.",
  "국민행복카드":"임신·출산 진료비 지원, 첫만남이용권 등 바우처를 충전·사용하는 카드.",
  "지역사랑상품권":"지방자치단체가 발행하는 지역 한정 상품권(지역화폐). 개편안은 아동기본수당의 절반을 상품권 등으로 지급하는 것으로 보도됨.",
  "우대지역":"인구감소지역 등을 중심으로 지정할 계획이나 구체적 범위는 미정(보도). 우대지역은 아이맞이지원금 +500만원, 아동기본수당 월 30만원 적용 대상.",
  "6+6 부모육아휴직제":"자녀 생후 18개월 이내 부모가 모두 육아휴직을 쓸 때 첫 6개월 급여 상한을 높이는 특례(고용보험법 시행령 제95조의3).",
  "고용24":"고용보험 급여(육아휴직급여·출산전후휴가급여 등)를 온라인으로 신청하는 고용노동부 창구.",
  "체계·자구심사":"법제사법위원회가 상임위원회를 통과한 법률안이 다른 법률과 충돌하지 않는지, 조문 표현이 정확한지 점검하는 절차. 이후 본회의 의결을 거쳐야 확정됨.",
  "소급 적용":"2027.1.1 이후 출생아부터 개편 체계를 적용하되, 2027.1~6월 출생아는 종전 급여를 먼저 지급하고 시행(7월) 이후 개편 급여와의 차액을 정산하는 방식(복지위 의결안·보도)."
 };
 function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function lawUrl(l,a){return 'https://www.law.go.kr/법령/'+encodeURIComponent(l.replace(/\s+/g,''))+(a&&a!=='부칙'?'/'+encodeURIComponent(a):'')}
 /* 법령 링크 : <a class="lw" data-l="법령명" data-a="제N조"> */
 function mkLaw(){Array.prototype.forEach.call(document.querySelectorAll('a.lw'),function(a){a.href=lawUrl(a.dataset.l,a.dataset.a);a.target='_blank';a.rel='noopener'})}
 var dp=null;
 function pop(title,html,e){
  if(dp)dp.remove();
  dp=document.createElement('div');dp.className='dpop';
  dp.innerHTML='<div class="ph"><span>'+esc(title)+'</span><button type="button" aria-label="닫기">×</button></div><div class="pb">'+html+'</div>';
  document.body.appendChild(dp);
  var x=Math.min(Math.max(8,(e&&e.clientX||200)-20),innerWidth-dp.offsetWidth-8),y=Math.min(Math.max(8,(e&&e.clientY||200)+14),Math.max(8,innerHeight-dp.offsetHeight-8));
  dp.style.left=x+'px';dp.style.top=y+'px';
  dp.querySelector('button').onclick=function(){dp.remove();dp=null};
  var ph=dp.querySelector('.ph'),sx,sy,ox,oy,mv=false;
  ph.addEventListener('pointerdown',function(ev){if(ev.target.tagName==='BUTTON')return;mv=true;sx=ev.clientX;sy=ev.clientY;ox=dp.offsetLeft;oy=dp.offsetTop;ph.setPointerCapture(ev.pointerId)});
  ph.addEventListener('pointermove',function(ev){if(!mv)return;dp.style.left=Math.min(Math.max(0,ox+ev.clientX-sx),innerWidth-60)+'px';dp.style.top=Math.min(Math.max(0,oy+ev.clientY-sy),innerHeight-30)+'px'});
  ph.addEventListener('pointerup',function(){mv=false});
 }
 document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a.lw');
  if(a){e.preventDefault();var l=a.dataset.l,ar=a.dataset.a;pop('법규 : '+l+(ar?' '+ar:''),'<p><b>'+esc(l)+'</b>'+(ar?' '+esc(ar):'')+'</p><p style="margin-top:4px"><a href="'+lawUrl(l,ar)+'" target="_blank" rel="noopener">국가법령정보센터에서 원문 열기</a></p>',e);return}
  var g=e.target.closest&&e.target.closest('.gl');
  if(g){var t=g.dataset.gl||g.textContent;pop('용어 : '+t,'<p>'+esc(GL[t]||'설명 준비중')+'</p>',e)}
 });
 document.addEventListener('DOMContentLoaded',function(){
  mkLaw();
  var u=window.BABY_CHILD_UPDATES,ao=u&&u.asOf?String(u.asOf).replace(/-/g,'.'):'';
  if(ao)Array.prototype.forEach.call(document.querySelectorAll('.qdv'),function(e){e.textContent=ao});
  var p=document.getElementById('pr');if(p)p.onclick=function(){window.print()};
 });
})();
