export const scoreStyle = `
body.bdPlay #hud,body.bdPlay #touch,body.bdPlay #madHud,body.bdPlay #splats,body.bdPlay #cap{display:none!important}
body:not([data-screen=play]) #bdGame,#bdGame [hidden]{display:none!important}
body.bdPlay #pause .panel{padding:24px;border-radius:16px;background:#221630;max-width:min(640px,95vw)!important;border:2px solid #ffda56;color:#fff5dd}
body.bdPlay #pause h2{font-size:clamp(23px,4.4vw,40px);line-height:1.12;text-wrap:balance}
body.bdPlay #pause p{font:650 clamp(16px,2.1vw,19px)/1.45 system-ui;color:#fff5dd}
body.bdPlay #pause #bdHuddle{font-size:15px;color:#6df6ce}
body.bdPlay #pause button{font:800 16px/1.12 system-ui;letter-spacing:0;text-transform:none;min-height:44px}
#bdGame{position:fixed;inset:0;z-index:7;pointer-events:none;user-select:none;font:740 15px/1.17 system-ui,sans-serif;text-align:center;--dbInk:#21162ff5;--dbGold:#ffda5b;--dbRed:#ff8069;--dbGreen:#75f3cf;color:#fff5de;--padX:max(14px,env(safe-area-inset-left));--padY:max(14px,env(safe-area-inset-top));--base:max(12px,env(safe-area-inset-bottom));--stick:126px;--button:62px}
#bdGame *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#bdGame button{box-shadow:none;touch-action:none;margin:0;border-radius:11px;background:#231937f7;pointer-events:auto;font:750 15px/1.06 system-ui;letter-spacing:-.02em;color:#fff9df;text-transform:none;min-height:44px;padding:8px 12px;border:2px solid #fff0c260}
#bdGame button:focus-visible{outline:3px solid white;outline-offset:3px}
#bdGame button:active,#bdGame button.pressed{background:#843998;color:white;translate:0 2px}
#bdGame canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#bdGame #bdPeek{position:absolute;right:var(--padX);bottom:var(--base);display:flex;flex-direction:column-reverse;align-items:flex-end;gap:4px}
#bdGame #bdMap{position:static;width:138px;height:auto;border:3px solid var(--dbInk);border-radius:8px}
#bdGame #bdPeek button{font-size:14px;min-height:44px;min-width:44px;padding:6px 9px}
#bdGame #bdPeek button[aria-expanded=true]{color:var(--dbGreen);border-color:#54969a}
body.touch #bdGame #bdPeek{bottom:calc(var(--base) + 156px)}
@media(max-width:940px),(max-height:520px){
 #bdGame #bdPeek,body.touch #bdGame #bdPeek{bottom:auto;right:auto;top:calc(var(--padY) + 50px);left:var(--padX);align-items:flex-start;flex-direction:column}
 #bdGame #bdMap{width:clamp(68px,25vw,115px)}
 #bdGame #bdPeek button{padding:4px 5px;font-size:13px}
}
@media(max-height:520px){
 #bdGame #bdMap{width:clamp(62px,28dvh,105px)}
 #bdGame #bdPeek button{max-width:105px}
}
@media(max-width:580px) and (min-height:521px){
 #bdGame:has(#bdOffer:not([hidden])) #bdMap,#bdGame:has(#bdNews:not([hidden])) #bdMap{margin-top:65px}
}
#bdGame .bdBrand{position:absolute;top:var(--padY);left:var(--padX);text-align:left;max-width:28vw;background:var(--dbInk);border-left:6px solid var(--dbGold);border-radius:2px 10px 10px 2px;padding:10px 15px;font-size:16px;letter-spacing:-.03em;text-wrap:balance}
#bdGame .bdBrand small{display:block;font-weight:900;font-size:11px;color:var(--dbGold);letter-spacing:.1em;text-transform:uppercase;margin-bottom:4px}
#bdGame .bdTopCenter,#bdGame .bdBottom{position:absolute;left:50%;translate:-50% 0;display:flex;align-items:center;flex-direction:column;gap:6px;width:max-content;max-width:94%}
#bdGame .bdTopCenter{top:var(--padY)}
#bdGame .bdBoard{border:3px solid #281936;border-radius:12px;background:#281936;box-shadow:0 4px 0 #10082199;display:flex;align-items:stretch;gap:2px;overflow:hidden;min-height:54px}
#bdGame .bdBoard b{min-width:88px;display:flex;align-items:center;justify-content:center;padding:6px 10px;color:#221635;background:var(--dbGreen);font:400 29px/1 var(--disp);letter-spacing:-.02em}
#bdGame .bdBoard b:last-child{background:var(--dbRed)}
#bdGame .bdBoard time{padding:7px 12px;color:var(--dbGold);font:950 31px/1.13 system-ui;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
#bdGame .bdSub{background:var(--dbInk);padding:5px 12px 7px;border-radius:9px;font-size:14px;max-width:min(390px,100vw - 20px);color:#fff4cb;text-wrap:balance}
#bdGame .bdDispatch{position:absolute;top:var(--padY);right:max(var(--padX),env(safe-area-inset-right));display:flex;gap:5px;align-items:center}
#bdGame .bdDispatch button{min-width:45px;min-height:46px;padding:5px}
#bdGame .bdDispatch svg{display:block;width:24px;height:24px;margin:auto}
#bdGame .bdDispatch button[aria-pressed=true]{color:var(--dbGold);border-color:var(--dbGold)}
#bdGame #bdRoll{display:flex;gap:7px}
#bdGame #bdOffer{display:flex;gap:7px;text-align:left;background:#ffdfa2;color:#311635;border:2px solid #26102b;border-radius:9px;align-items:center;
 width:max-content;max-width:min(290px,92vw);padding:4px 8px 4px 4px;font:780 14px/1.16 system-ui}
#bdGame #bdOffer svg{width:53px;border-radius:5px;flex:none}
#bdGame #bdOffer time{min-width:3ch;font-variant-numeric:tabular-nums;text-align:right}
#bdGame #bdRoll span{display:flex;align-items:center;gap:5px;font-weight:840;font-size:13px;background:var(--dbInk);border-radius:16px;color:#e3dbea;padding:2px 9px 2px 3px;letter-spacing:-.02em}
#bdGame #bdRoll svg{width:26px;height:28px;border-radius:100%;background:#9f93ae;opacity:.77;filter:grayscale(.86)}
#bdGame #bdRoll .in{background:#201a32;color:var(--dbGreen)}
#bdGame #bdRoll .in svg{background:#6befc1;opacity:1;filter:none}
#bdGame #bdNews{max-width:min(400px,94vw);padding:7px 13px;color:#2b1630;background:var(--dbGold);border-radius:6px;font:880 15px/1.19 system-ui;box-shadow:0 3px 0 #3b1f31b3;text-wrap:balance}
#bdGame .bdBottom{bottom:var(--base);gap:9px}
#bdGame .bdLine{display:flex;align-items:center;gap:8px;padding:8px 14px 10px;background:var(--dbInk);border-radius:10px;max-width:640px;box-shadow:0 3px 0 #140e25a8}
#bdGame .bdLine #bdCue{color:white;font-size:17px;letter-spacing:-.018em;line-height:1.23;text-wrap:balance}
#bdGame .bdLine strong{white-space:nowrap;color:var(--dbGreen);font-weight:940;font-size:14px;letter-spacing:.01em}
#bdGame .bdKeys{display:flex;gap:5px;align-items:center;justify-content:center}
#bdGame .bdKeys button{display:flex;align-items:center;gap:7px;min-width:80px;justify-content:center}
#bdGame .bdKeys button:first-child{border-color:var(--dbGold)}
#bdGame .bdKeys kbd{font:870 13px/1.08 system-ui;min-width:21px;text-align:center;padding:4px;border-radius:4px;color:#20162e;background:#fff1d3}
#bdGame .bdKeys .pressed kbd{background:var(--dbGold)}
#bdGame .bdKeys button.cool{border-color:#685373;color:#d7bdd8}
#bdGame #bdWalk{display:none;align-items:center;justify-content:center;flex-direction:column;position:absolute;bottom:var(--base);left:var(--padX);width:var(--stick);height:var(--stick);touch-action:none;pointer-events:auto;background:#1f112a88;border:2px solid #fff1cb8a;border-radius:50%;box-shadow:inset 0 0 0 6px #180d2636}
#bdGame #bdWalk i{background:#fff1c5df;box-shadow:0 3px 5px #180929b8;width:43%;height:43%;border:2px solid #2a1839;border-radius:50%}
#bdGame #bdCall{position:absolute;top:46%;left:50%;translate:-50% -50%;width:min(94%,492px);border:3px solid #150d22;border-radius:14px;box-shadow:0 6px 0 #18092dd4;background:#fff0d0;color:#27172f;padding:15px;font-size:16px;text-wrap:balance}
#bdGame #bdCall h3{line-height:1.15;font-size:23px;font-weight:950;margin:0 0 5px}
#bdGame #bdCall p{margin:0;font:640 15px/1.35 system-ui;color:#492b42}
#bdGame #bdCall button{margin:8px 4px 0;border:none;min-width:108px;background:#ffb92e;color:#25142b}
#bdGame #bdCall button:last-child{background:#55e7be}
#bdGame #bdCall button:disabled{opacity:.72}
#bdGame #bdCall svg{width:25%;float:left;border-radius:9px;margin-right:9px}
#bdGame #bdCall .request{font-size:14px;margin-top:6px}
#bdGame #bdCall.busy{width:max-content;max-width:94%;background:var(--dbInk);color:var(--dbGold)}
#bdGame #bdCall button:focus-visible{outline-color:#442155}
@media (min-width:941px) and (min-height:521px){
 #bdGame .bdTopCenter{left:var(--padX);translate:0;align-items:flex-start}
 #bdGame .bdBrand{top:auto;bottom:var(--base);max-width:min(22vw,276px)}
 #bdGame .bdSub,#bdGame #bdNews{max-width:min(29vw,340px);text-align:left}
}
@media (max-width:940px){#bdGame .bdBrand{max-width:24vw;font-size:14px}#bdGame .bdBrand small{font-size:10px}}
@media (max-width:790px){#bdGame .bdBrand{display:none}#bdGame .bdLine{max-width:min(96vw,540px)}#bdGame .bdLine #bdCue{font-size:15px}#bdGame .bdKeys button{gap:3px;min-width:54px;flex-direction:column;padding:4px 9px;font-size:14px}}
@media (max-width:570px),(max-height:520px){
 #bdGame{--padX:max(env(safe-area-inset-left),8px);--padY:max(env(safe-area-inset-top),8px);--base:max(env(safe-area-inset-bottom),10px);--stick:clamp(94px,29vw,120px);--button:clamp(50px,15vw,64px)}
 #bdGame .bdBoard{min-height:41px}
 #bdGame .bdBoard b{min-width:51px;padding:4px 5px;font-size:22px}
 #bdGame .bdBoard time{padding:6px 7px;font-size:21px}
 #bdGame .bdSub,#bdGame #bdNews{font-size:13px;padding:5px 9px}
 #bdGame .bdDispatch{left:var(--padX);justify-content:space-between}
 #bdGame .bdDispatch button{min-height:44px;min-width:44px}
 #bdGame .bdTopCenter{gap:4px;max-width:96%}
 #bdGame .bdLine{padding:7px 9px;gap:6px}
 #bdGame .bdLine strong{font-size:12px}
 #bdGame .bdLine #bdCue{font-size:14px}
 #bdGame .bdBottom{gap:5px}
 #bdGame .bdKeys{gap:3px;max-width:97vw}
 #bdGame .bdKeys button{padding:3px 5px;font-size:12px;min-width:46px}
 #bdGame #bdCall h3{font-size:20px}
 #bdGame #bdCall{padding:10px;font-size:15px}
 #bdGame #bdCall p{font-size:13px}
 #bdGame #bdCall button{min-width:82px;margin:7px 2px 0;padding:7px;font-size:14px}
}
body.touch #bdGame #bdWalk{display:flex}
body.touch #bdGame .bdKeys{display:grid;position:fixed;right:max(env(safe-area-inset-right),var(--padX));bottom:var(--base);grid-template-columns:repeat(3,var(--button));grid-template-rows:repeat(2,var(--button));gap:5px}
body.touch #bdGame .bdKeys kbd{display:none}
body.touch #bdGame .bdKeys button{font-size:clamp(12px,3.5vw,14px);padding:3px;overflow-wrap:anywhere;letter-spacing:-.045em;border-radius:50%;line-height:1.08;min-width:0}
body.touch #bdGame .bdKeys button:first-child{grid-row:1;grid-column:3;background:#ffcf4b;color:#251730}
body.touch #bdGame .bdKeys button:nth-child(2){grid-row:1;grid-column:2}
body.touch #bdGame .bdKeys button:nth-child(3){grid-row:2;grid-column:2}
body.touch #bdGame .bdKeys button:nth-child(4){grid-row:2;grid-column:3}
body.touch #bdGame .bdKeys button:nth-child(5){grid-row:2;grid-column:1}
body.touch #bdGame .bdBottom{display:contents}
body.touch #bdGame .bdLine{position:absolute;left:50%;translate:-50% 0;width:max-content;bottom:calc(var(--base) + 2 * var(--button) + 16px);max-width:min(96vw,630px)}
@media (max-height:520px){
 #bdGame{--stick:96px;--button:54px}
 body.touch #bdGame .bdKeys button{font-size:12px;border-radius:42%;padding:1px}
 #bdGame .bdBrand{display:none}
 #bdGame .bdLine #bdCue{font-size:13px}
 #bdGame .bdKeys button{flex-direction:row;font-size:12px;min-height:38px}
 #bdGame #bdRoll{position:fixed;top:0;right:calc(50% + 110px);gap:3px;display:flex}
 #bdGame #bdRoll span{font-size:0;gap:0;padding:2px}
 #bdGame #bdCall{top:45%;width:min(420px,84%);padding:8px}
 #bdGame .bdTopCenter{gap:2px}
 #bdGame #bdOffer{position:fixed;top:0;left:calc(50% + 104px);max-width:calc(50vw - 175px);font-size:11px;gap:4px;padding:3px}
 #bdGame #bdOffer svg{width:34px}
 #bdGame #bdNews{position:fixed;top:0;left:calc(50% + 112px);max-width:calc(50vw - 188px);width:max-content;font-size:12px}
 body.touch #bdGame .bdLine{bottom:var(--base);width:calc(100vw - 310px);left:45%}
}
@media(max-width:570px){body.touch #bdGame .bdKeys button{font-size:clamp(11px,3.1vw,13px);padding:1px}}
@media(min-width:791px){body.touch #bdGame .bdBrand{top:calc(var(--padY) + 54px);right:var(--padX);left:auto;bottom:auto;max-width:24vw}}
@media (max-height:520px) and (max-width:610px){#bdGame #bdNews{display:none} body.touch #bdGame .bdLine strong{display:none}}
@media(max-height:520px) and (max-width:705px){#bdGame #bdOffer{left:auto;right:calc(50% + 90px);top:36px;max-width:calc(50vw - 103px);font-size:11px}}
#bdGame.bdQuota #bdAway{background:var(--dbGreen);color:#221635;border-radius:0 9px 9px 0;padding-left:0;min-width:1.3em}
#bdGame.bdQuota #bdHome{border-radius:9px 0 0 9px;padding-right:3px;min-width:1em}
#bdGame.bdQuota .bdBoard{gap:0}
#bdGame.bdQuota #bdTime{order:1}
#bdGame.bdQuota #bdAway:before{content:'/';font-size:.65em;padding-right:3px}
#bdGame.bdEnd .bdLine,#bdGame.bdEnd .bdKeys,#bdGame.bdEnd #bdWalk,#bdGame.bdEnd .bdDispatch,#bdGame.bdPicture>:not(#bdCall){display:none!important}
#bdGame.bdEnd #bdCall{top:auto;bottom:max(4%,var(--base));translate:-50% 0;max-width:min(96%,580px);width:max-content;padding:10px 16px}
#bdGame.bdEnd #bdCall h3{font-size:clamp(18px,3.6vw,29px);margin:0}
@media(max-height:490px){#bdGame.bdEnd #bdCall{bottom:4px;padding:6px 12px}#bdGame.bdEnd #bdCall .request{display:none}}
`;
