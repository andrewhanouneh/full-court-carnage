export const style = `
body.edOn #hud,body.edOn #madHud,body.edOn #cap{display:none!important}
#edHud{position:fixed;inset:max(14px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));z-index:7;pointer-events:none;--cream:#fff6e5;--night:#12152a;--lilac:#b9bcdf;--toast:#ffce38;--turf:#6df7cd;--berry:#ff4568;font:700 clamp(12px,1vw,16px)/1.27 system-ui,sans-serif;letter-spacing:0;text-shadow:none;color:var(--cream);display:grid;grid-template-columns:minmax(236px,24vw) 1fr minmax(185px,19vw);grid-template-rows:min-content auto min-content;column-gap:14px;align-items:start}
#edHud[hidden],#edHud [hidden]{display:none!important}
body.edOn:has(#edHud.voting) #progToast,body.edOn:has(#edHud.podium) #progToast{top:max(12px,env(safe-area-inset-top));bottom:auto;left:12px}
@media(max-height:475px){body.edOn:has(#edHud.voting) #progToast{visibility:hidden}}
#edHud.voting>:not(.edPoll),body.edOn:has(#edHud.voting) #touch{display:none!important}
#edHud .edPoll{pointer-events:auto;position:absolute;z-index:11;left:50%;top:50%;transform:translate(-50%,-50%);background:var(--night);padding:clamp(14px,2.2vw,24px);width:min(630px,94vw);box-shadow:0 8px 0 #06072060;border-radius:18px;text-align:center;max-height:94dvh;overflow:auto}
#edHud #edPollTitle{font-size:clamp(22px,3.5vw,36px);letter-spacing:-.025em;margin:12px 0 16px;font-weight:950}
#edHud .edChoices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#edHud .edPoll .edChoices button{-webkit-tap-highlight-color:transparent;display:grid;place-items:center;gap:5px;grid-template-rows:auto 1fr auto auto;background:#292946;border:2px solid #484865;color:var(--cream);padding:14px 4px;font-size:inherit;line-height:1.16;white-space:normal;min-width:0;letter-spacing:normal;border-radius:12px}
#edHud .edChoices strong{font-size:clamp(14px,1.6vw,19px);font-weight:880;overflow-wrap:anywhere;max-width:100%}
#edHud .edChoices b{background:var(--toast);color:var(--night);padding:3px 9px;border-radius:5px}
#edHud .edChoices span{color:var(--lilac);margin:6px 0 3px}
#edHud .edPoll .edChoices button[aria-pressed=true]{border-color:var(--turf);background:#154249}
#edHud .edChoices button[aria-pressed=true] b{background:var(--turf)}
#edHud .edChoices svg{display:block;width:clamp(36px,7vmin,60px)}
@media(max-width:480px) and (min-height:440px){
 #edHud .edChoices{grid-template-columns:none}
 #edHud .edPoll .edChoices button{grid-template-columns:52px 1fr auto;grid-template-rows:auto auto;text-align:left;padding:12px 8px}
 #edHud .edChoices i,#edHud .edChoices b{grid-row:1/3}
 #edHud .edChoices b{grid-column:3}
 #edHud .edChoices strong,#edHud .edChoices span{justify-self:start;margin:0}
 #edHud .edChoices strong{font-size:17px}
}
@media(max-height:400px){#edHud .edPoll{padding:12px}#edHud #edPollTitle{margin:5px 0 12px}#edHud .edPoll .edChoices button{padding:6px 4px}}
#edHud .edRibbon{position:absolute;bottom:5%;left:50%;transform:translateX(-50%);font-size:clamp(14px,2.2vmin,24px);line-height:1.16;text-align:center;color:var(--night);font-weight:950;background:var(--toast);padding:10px 15px;border-radius:8px;box-shadow:0 4px 0 var(--night);width:max-content;max-width:90vw}
#edHud.podium>:not(.edCenter,.edRibbon),body.edOn:has(#edHud.podium) #touch{display:none!important}
 #edHud.podium .edCenter.isFinal{top:max(42px,9%);max-width:94vw;width:max-content}
 #edHud.podium .edCenter.isFinal b{font-size:clamp(18px,3.2vmin,31px)}
 #edHud *{box-sizing:border-box}
#edHud .edPanel{background:#101329ed;box-shadow:0 4px 0 #0e0f263d;border-radius:14px;padding:11px 15px;text-align:left;position:relative}
#edHud .edBook{display:flex;gap:6px;align-items:center;justify-content:space-between;color:var(--turf);font-size:.92em;letter-spacing:.075em;text-transform:uppercase}
#edHud .edBook b{color:#151325;background:var(--toast);border-radius:5px;padding:2px 6px;font-variant-numeric:tabular-nums;letter-spacing:.03em;white-space:nowrap}
#edHud h2,#edHud h3,#edHud p{font:inherit;color:inherit;margin:0;letter-spacing:0;text-transform:none;line-height:1.2}
#edHud .edTitle{font-size:1.39em;font-weight:900;letter-spacing:-.025em;margin:4px 0 7px}
#edHud .edAction{color:var(--toast);font-weight:850;display:block}
#edHud .edReady{color:var(--turf)}
#edHud .edIntro{text-align:center;padding:10px 16px 12px;justify-self:center;max-width:520px;min-width:min(24vw,360px);grid-column:2;grid-row:1}
#edHud .edIntro h2{font-size:1.23em;font-weight:900;color:var(--cream)}
#edHud .edIntro p{color:#e2e6fc;margin-top:5px}
#edHud .edMeter{background:#ffffff1c;position:relative;overflow:hidden;border-radius:15px;height:7px;margin-top:7px}
#edHud .edMeter i{display:block;height:100%;background:var(--turf);transform-origin:left center}
#edHud .edMeter.edBoss i{background:repeating-linear-gradient(90deg,var(--berry) 0,var(--berry) calc(25% - 3px),var(--night) calc(25% - 3px),var(--night) 25%)}
#edHud .edTop{grid-column:3;grid-row:1;justify-self:end}
#edHud .edMap{display:block;float:right;width:clamp(102px,10.1vw,164px);margin:10px 0 0;border:2px solid #fff6e592;border-radius:15px;background:#101329ce}
#edHud .edTopInfo{text-align:right;line-height:1.5;padding:7px 12px}
#edHud .edSmall{font-size:.94em;font-weight:640;color:var(--lilac);line-height:1.36;margin-top:4px}
#edHud #edPost{white-space:pre-line;line-height:1.22;border-top:1px solid #ffffff40;padding-top:4px;margin-top:4px;max-width:185px;text-wrap:balance}
#edHud .edTopInfo div:first-child{color:var(--turf)}
#edHud .edIntro.edDare{background:#261034;box-shadow:inset 0 -3px #fb70c8}
#edHud .edIntro.edDare h2{color:#ffaddf}
#edHud .edSlot{grid-column:1;grid-row:3;align-self:end}
#edHud .edSlot b{color:var(--turf)}
#edHud .edWeapon{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}
#edHud .edTicker{grid-column:2;grid-row:3;align-self:end;justify-self:center;max-width:min(600px,48vw);text-align:center}
#edHud .edTicker div{display:block;background:var(--night);border-radius:10px;margin:4px auto 0;padding:8px 12px;width:fit-content}
#edHud .edTicker .edNews{background:#ffcf3a;color:#101329;font-size:1.06em;font-weight:850}
#edHud .edTicker .edVoice{background:#141432e6;color:var(--cream)}
#edHud .edTicker .edHints{font-size:.94em;color:#edeefc;background:#151831dc}
#edHud .edDeck{grid-column:3;grid-row:3;align-self:end;justify-self:end;pointer-events:auto;text-align:right}
#edHud button{display:inline-flex;justify-content:center;align-items:center;font:800 13px/1.2 system-ui,sans-serif;border:1px solid #ffffff35;outline:none;border-radius:9px;background:#272c4b;color:var(--cream);text-transform:none;letter-spacing:0;padding:9px;cursor:pointer;min-height:39px;pointer-events:auto;box-shadow:none}
.pad #edHud button:focus,#edHud button:hover,#edHud button:focus-visible{background:#433666;outline:3px solid var(--toast);outline-offset:2px}
#edHud button:active{transform:translateY(1px)}
#edHud .edDeck button{margin:2px 0 0 3px;background:var(--night);font-size:.96em}
#edHud .edDeck button:last-child{background:var(--turf);color:var(--night);border-color:transparent}
#edHud .edTray{position:absolute;right:0;bottom:56px;max-height:calc(100dvh - 120px);overflow:auto;pointer-events:auto;max-width:440px;width:90vw;background:var(--night);padding:15px;z-index:8;overscroll-behavior:contain}
#edHud .edGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:11px}
#edHud .edGrid button{display:block;padding:8px;min-height:56px;text-align:left;font-weight:750}
#edHud .edGrid button b{font:900 11px system-ui;color:var(--toast);display:block;margin-bottom:3px}
#edHud .edTray p{color:var(--lilac);font-size:13px;line-height:1.35;margin:10px 0}
#edHud .edTray #edSkill{white-space:pre-line;color:var(--cream)}
#edHud .edTray strong{display:block;color:var(--turf)}
#edHud .edTool{position:absolute;bottom:16%;left:50%;transform:translateX(-50%);text-align:center;max-width:min(91vw,580px);width:max-content}
#edHud .edTool b{color:var(--toast);display:block;font-size:1.15em;margin-bottom:4px}
#edHud .edCenter{position:absolute;top:44%;left:50%;transform:translate(-50%,-50%);width:fit-content;max-width:80vw;text-align:center;border-radius:12px;background:var(--night);padding:16px 24px}
#edHud .edCenter b{display:block;color:var(--toast);font-weight:950;font-size:clamp(21px,3vw,43px);letter-spacing:-.04em}
#edHud .edCenter span{display:block;color:var(--turf);margin:4px 0 0;text-transform:uppercase;font-size:1.08em;letter-spacing:.06em}
#edHud .edCenter.isIntro{top:81%} #edHud .edCenter.isFinal{top:23%}
#edHud .edLabels{position:absolute;inset:0;pointer-events:none}
#edHud .edLabels span{position:absolute;transform:translate(-50%,-100%);font:800 11.5px/1.16 system-ui;color:#101329;text-shadow:none;box-shadow:0 1px 2px #0d122c59,0 0 0 1px #100f3530;border-radius:6px;padding:3px 6px;white-space:nowrap}
#edHud .edMini{display:none}
#edHud .edItem{display:flex;gap:7px;justify-content:space-between;align-items:center}
#edHud .edPower{color:#ffd875;margin-top:4px}
@media(max-width:920px){
 #edHud{inset:9px;gap:6px;grid-template-columns:minmax(179px,28vw) 1fr minmax(132px,22vw);font-size:11px}
 #edHud .edPanel{padding:8px 10px;border-radius:10px}
 #edHud .edTitle{font-size:1.25em;margin:3px 0 4px}
 #edHud .edMap{width:93px}
 #edHud .edBook{font-size:.9em}
 #edHud .edDeck button{min-height:37px;font-size:11px;padding:7px}
}

.touch #edHud .edHints{display:none}
.touch.edOn #touch [data-a]{display:none!important;inset:auto!important;width:51px!important;height:51px!important;background:#151731d5!important;font:850 11px system-ui!important;color:white;border:1.5px solid #eeeaff72}
.touch.edOn #touch [data-a=change],.touch.edOn #touch [data-a=job],.touch.edOn #touch [data-a=act],.touch.edOn #touch [data-a=fire],.touch.edOn #touch [data-a=use],.touch.edOn #touch [data-a=jump],.touch.edOn #touch [data-a=reload],.touch.edOn #touch [data-a=pause]{display:block!important}
.touch.edOn #touch [data-a].on{filter:brightness(1.6)}
.touch.edOn #touch [data-a=fire]{left:auto!important;right:10px!important;bottom:70px!important;width:68px!important;height:68px!important;background:#da1b4fd9!important}
.touch.edOn #touch [data-a=jump]{right:15px!important;bottom:9px!important;background:#087168db!important}
.touch.edOn #touch [data-a=use]{right:86px!important;bottom:83px!important}
.touch.edOn #touch [data-a=reload]{right:81px!important;bottom:18px!important}
.touch.edOn #touch [data-a=pause]{left:12px!important;bottom:9px!important;width:42px!important;height:42px!important}
.touch.edOn #touch #madTouch [data-a=act]{top:auto!important;left:auto!important;right:102px!important;bottom:141px!important;width:57px!important;height:57px!important;background:#ffc625ed!important;color:#1c1935}
.touch.edOn #touch #madTouch [data-a=job]{top:auto!important;left:auto!important;right:148px!important;bottom:77px!important}
.touch.edOn #touch #madTouch [data-a=change]{top:auto!important;left:auto!important;right:39px!important;bottom:146px!important}
.touch.edOn #stick{left:78px;top:calc(100% - 123px)}
.touch #edHud .edDeck{position:absolute;bottom:201px;right:0}
.touch #edHud .edTray{bottom:0;max-height:92dvh;width:min(440px,96vw)}
.touch #edHud .edSlot{position:absolute;bottom:190px;left:0;width:min(32vw,210px)}
 .touch #edHud .edSlot,.touch #edHud .edTicker,.touch #edHud .edDeck{grid-column:1 / -1;grid-row:1 / -1}
.touch #edHud .edTicker{position:absolute;bottom:27%;left:50%;transform:translateX(-50%)}
.touch #edHud .edTool{bottom:37%}
@media(max-width:640px) and (orientation:portrait){
 #edHud{grid-template-columns:minmax(0,1fr) 114px;grid-template-rows:auto auto 1fr auto;inset:max(6px,env(safe-area-inset-top)) 6px max(6px,env(safe-area-inset-bottom));column-gap:5px}
 #edHud .edTop{grid-column:2;grid-row:1 / span 2}
 #edHud .edTopInfo{font-size:10px;padding:6px 7px}
 #edHud .edMap{width:89px;margin-top:6px}
 #edHud .edIntro{grid-row:2;grid-column:1;text-align:left;justify-self:stretch}
 #edHud .edIntro h2{font-size:12px}
 #edHud .edTitle{font-size:15px}
 #edHud .edSlot{grid-row:3;max-width:55vw}
 #edHud .edTicker{grid-column:1 / span 2;grid-row:4;width:100%;max-width:96vw}
 #edHud .edDeck{position:absolute;right:0;bottom:21%}
 #edHud .edDeck button{min-height:42px}
 #edHud .edIntro p{font-size:12px;line-height:1.22}
 #edHud .edDare p{color:#fff4fd;text-wrap:pretty}
 #edHud .edDare h2{font-size:13px}
 .touch #edHud .edDeck{bottom:204px}
 .touch #edHud .edSlot{width:49vw;bottom:198px;font-size:11px;line-height:1.26}
 .touch #edHud .edTicker{bottom:min(38%,315px);max-width:94vw;grid-row:1/-1}
 .touch #edHud .edSlot{grid-row:1/-1;grid-column:1/-1;justify-self:start}
 .touch #edHud .edTicker div{padding:5px 8px;margin:2px auto}
 .touch #edHud .edTool{bottom:calc(38% + 12px)}
 .touch #edHud .edTool:not([hidden])~.edTicker{display:none}
 .touch #edHud .edCenter.isIntro{top:56%}
 .touch #edHud .edDeck button:not(:last-child){display:none}
}
@media(max-height:550px) and (orientation:landscape){
 #edHud{inset:5px max(7px,env(safe-area-inset-right)) 5px max(7px,env(safe-area-inset-left));font-size:10px;grid-template-columns:31% 1fr 21%}
 #edHud .edPanel{padding:5px 8px}
 #edHud .edMap{width:69px;margin-top:5px}
 #edHud .edTicker div{padding:5px 9px}
 #edHud .edTray{width:min(510px,78vw);max-height:94dvh}
 #edHud .edGrid{grid-template-columns:repeat(5,1fr)}
 #edHud .edGrid button{min-height:47px;padding:5px;font-size:11px}
 #edHud .edIntro p{margin-top:3px}
 #edHud .edIntro h2{font-size:12px}
 #edHud .edTray p{font-size:11px}
 .touch #edHud .edDeck{bottom:0;right:auto;left:62px}
 .touch #edHud .edDeck button:not(:last-child){display:none}
 .touch #edHud .edSlot{bottom:45px;left:17%;max-width:24vw;justify-self:start}
 .touch #edHud .edTicker{bottom:4px;left:43%;max-width:41vw}
 .touch #edHud .edMap{width:63px}
 .touch #edHud .edTopInfo{padding:5px}
 .touch #edHud .edTool{bottom:32%;left:44%;max-width:41vw}
 .touch #edHud .edTool:not([hidden])~.edSlot{display:none}
}
@media(max-width:350px) and (orientation:portrait){.touch.edOn #stick{left:62px;transform:scale(.8)}#edHud .edTicker{font-size:10px}.touch #edHud .edPower{display:none}}
`;
