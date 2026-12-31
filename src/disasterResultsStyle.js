export const resultsStyle = `
#edition20{font:700 14px/1.35 system-ui;color:#1c1c34;background:#ffefd0;border-radius:6px;padding:14px 17px;margin:12px 0 16px;max-width:620px;letter-spacing:0;text-align:left}
#edition20 h3{text-wrap:balance;font:900 22px/1.09 Georgia,serif;color:#1e1a32;text-transform:none;margin:.38em 0}
#edition20 details{margin:9px 0;cursor:pointer;color:#291847}
#edition20 button,#reel20 button,#reel20 select{font:bold 14px system-ui;letter-spacing:0;background:#263267;color:white;padding:10px 14px;margin:3px;border:0;border-radius:6px;min-height:42px;cursor:pointer}
#edition20 button{background:#be2b4f}
#edition20 summary{padding:6px 2px}
#edition20 p{font-size:13px;margin:6px 0;color:#211f44}
#reel20{display:grid;grid-template-columns:minmax(0,1fr);width:min(94vw,1000px);max-height:96dvh;overflow:auto;background:#16172f;color:white;border:2px solid #73fdd7;border-radius:14px;padding:9px;font:700 15px system-ui}
#reel20 #clipEdit{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding-bottom:4px}
#reel20 #clipEdit span{font:600 13px/1.35 system-ui;color:#b5c3e3}
#reel20 #makeClip{border:1px solid #86a1f7}
#reel20 #saveClip{background:#70f0ce;color:#141b2f}
#reel20 :disabled{cursor:default;opacity:.56}
#reel20::backdrop{background:#070822d9}
#reel20 canvas{position:static;width:100%;aspect-ratio:16/9;max-height:65dvh;object-fit:contain;display:block}
#reel20 [hidden]{display:none!important}
  #reel20 div{display:flex;flex-wrap:wrap;align-items:center;gap:3px}
  #reel20 span{padding-left:6px;font-variant-numeric:tabular-nums}
  #reel20 select,#reel20 button{max-width:100%;margin:0}
  #reel20 nav{display:flex;flex-wrap:wrap;gap:5px;padding:6px 0}
  #reel20 nav select{max-width:100%;width:min(425px,100%);flex:auto}
  #reel20 nav button,#reel20 a{background:#70f0ce;color:#141b2f}
  #reel20 figure div{justify-content:center;gap:10px}
#reel20>p{font:650 16px/1.28 system-ui;letter-spacing:0;color:#fff4d0;text-align:left;margin:3px 0 10px}
#reel20 a{padding:11px 14px;font:800 14px system-ui;border-radius:6px;text-decoration:none}
  #reel20 figure{display:grid;gap:9px;margin:0}
  #reel20 figure canvas{width:min(100%,51dvh);margin:0 auto;aspect-ratio:4/5;max-height:64dvh}
  #reel20 input{width:100%;margin:14px 0;accent-color:#57eecb}
#edition20 :focus-visible,#reel20 :focus-visible{outline:3px solid #1775df;outline-offset:2px}
@media(prefers-reduced-motion:no-preference){#edition20 h3{text-wrap:balance;animation:newsPop .4s ease-out}
#edition20 strong{display:inline-block;animation:newsPop .68s ease-out}
}
@keyframes newsPop{0%{transform:scale(.81) rotate(-4deg)}
70%{transform:scale(1.02) rotate(.5deg)}
}

@media(max-width:530px){
  body:has(#edition20) #progToast{visibility:hidden}
  #over:has(#edition20) #ovStats{display:grid;grid-template-columns:1fr 1fr;gap:3px 8px}
  #over:has(#edition20) #ovStats span{font-size:17px}
  #over:has(#edition20) #ovStats b{font-size:25px}
}
`;
