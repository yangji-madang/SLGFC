/* 인쇄 하단(담당자 · 쪽번호 · 카피라이트) 공통 : @page 여백상자에 값을 넣음 */
(function(){
 var de=document.documentElement,y=new Date().getFullYear();
 de.style.setProperty('--cr','"ⓒ'+y+'. YOON HYUNCHUL, ALL RIGHTS RESERVED."');
 function setCt(){var t='',h=false;
  try{t=(window.SLGCT&&SLGCT.text())||''}catch(e){}
  try{h=localStorage.getItem('slgfc_ct_print')==='hide'}catch(e){}
  var on=!!t&&!h;
  de.style.setProperty('--ct',on?'"'+t.replace(/["\\\n]/g,' ')+'"':'""');
  de.style.setProperty('--lw',on?'53%':'33.34%');de.style.setProperty('--cw',on?'12%':'33.33%');de.style.setProperty('--rw',on?'35%':'33.33%');
 }
 window.aolPfSet=setCt;setCt();
 document.addEventListener('slgct',setCt);window.addEventListener('beforeprint',setCt);
})();
