/* 인쇄 하단(담당자 · 쪽번호 · 카피라이트) 공통 : @page 여백상자에 값을 넣음 */
(function(){
 var de=document.documentElement,y=new Date().getFullYear();
 de.style.setProperty('--cr','"ⓒ'+y+'. YOON HYUNCHUL, ALL RIGHTS RESERVED."');
 function setCt(){var t='',h=false;
  try{t=(window.SLGCT&&SLGCT.text())||''}catch(e){}
  try{h=localStorage.getItem('slgfc_ct_print')==='hide'}catch(e){}
  var on=!!t&&!h;
  de.style.setProperty('--ct',on?'"'+t.replace(/["\\\n]/g,' ')+'"':'""');
  de.style.setProperty('--lw',on?'53%':'33.34%');de.style.setProperty('--cw',on?'34%':'33.33%');de.style.setProperty('--rw',on?'35%':'33.33%');
  /* 담당자 인쇄 시 쪽번호는 담당자 글 끝과 copyright 글 시작의 한가운데, 미인쇄 시는 줄 중앙 */
  var pl=0;
  if(on){try{var g=document.createElement('canvas').getContext('2d'),f="9.6px system-ui,'Malgun Gothic','Apple SD Gothic Neo',sans-serif";
   g.font='700 '+f;var a=g.measureText(t).width;g.font='400 '+f;var b=g.measureText('ⓒ'+y+'. YOON HYUNCHUL, ALL RIGHTS RESERVED.').width;
   pl=Math.max(0,Math.round(a-b));}catch(e){}}
  de.style.setProperty('--pl',pl+'px');
 }
 window.aolPfSet=setCt;setCt();
 document.addEventListener('slgct',setCt);window.addEventListener('beforeprint',setCt);
})();
