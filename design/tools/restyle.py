import json
import re,sys,os
P=sys.argv[1]
STRIPE='repeating-linear-gradient(45deg, #efecf9 0 10px, #e4e0f3 10px 20px)'
def crown(sz,extra=''):
    return '<svg aria-hidden="true" width="%d" height="%d" viewBox="0 0 24 24"%s><path fill="#17142b" d="M2.5 7l5 4.5L12 4l4.5 7.5 5-4.5-2 11.5h-15z"/><rect x="4.5" y="20" width="15" height="2.5" fill="#17142b"/></svg>'%(sz,sz,(' style="%s"'%extra) if extra else '')
STYLE='''<style>
@import url('https://fonts.googleapis.com/css2?family=Bagel+Fat+One&display=swap');
body{margin:0}
.ttt{
  --ink:#17142b; --paper:#ffffff; --page:#f5f3fb; --line:#dedbea; --muted:#66627a;
  --sun:#ffd23f; --pink:#ff3d8b; --mint:#2ee6d6; --violet:#7b5cff; --lime:#b6f23a;
  --display:'Bagel Fat One','Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;
  --accent:#17142b; --text-primary:#17142b; --text-secondary:#66627a; --border:#dedbea; --border-subtle:#dedbea; --bg-panel:#ffffff; --bg-window:#f5f3fb;
}
.ttt a{color:inherit;text-decoration:none}
.ttt a:focus-visible,.ttt input:focus-visible,.ttt button:focus-visible{outline:3px solid var(--violet);outline-offset:2px}
.ttt .t-display{font-family:var(--display);font-weight:400}
.ttt .t-nav a{padding:6px 0;border-bottom:3px solid transparent;font-weight:600;color:var(--muted)}
.ttt .t-nav a:hover{color:var(--ink)}
.ttt .t-nav a[aria-current="page"]{color:var(--ink);border-bottom-color:var(--pink)}
.ttt .t-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;box-sizing:border-box;border:2px solid var(--ink);border-radius:12px;font-family:inherit;font-weight:700;font-size:15px;color:var(--ink);cursor:pointer;box-shadow:4px 4px 0 var(--ink);transition:transform .12s,box-shadow .12s}
.ttt .t-btn:hover{transform:translate(2px,2px);box-shadow:2px 2px 0 var(--ink)}
.ttt .t-btn-ink{background:var(--ink);color:var(--paper);box-shadow:4px 4px 0 var(--pink)}
.ttt .t-btn-ink:hover{box-shadow:2px 2px 0 var(--pink)}
.ttt .t-btn-paper{background:var(--paper);color:var(--ink)}
.ttt .t-btn-sm{height:36px;padding:0 16px;font-size:14px;border-radius:999px;box-shadow:none}
.ttt .t-btn-sm:hover{transform:none;box-shadow:none;background:var(--pink);border-color:var(--pink);color:var(--ink)}
.ttt .t-link{font-weight:700;text-decoration:underline;text-underline-offset:3px}
.ttt .t-tabs{display:flex;gap:28px}
.ttt .t-tab{height:44px;display:inline-flex;align-items:center;gap:8px;padding:0 2px;border:0;border-bottom:4px solid transparent;margin-bottom:-2px;background:none;font:inherit;font-size:16px;font-weight:500;color:var(--ink);cursor:pointer}
.ttt .t-tab[aria-selected="true"]{font-weight:800;border-bottom-color:var(--ink)}
.ttt .t-tabn{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 7px;box-sizing:border-box;border:1.5px solid var(--line);border-radius:999px;font-size:12px;font-weight:700}
.ttt .t-link:hover{color:var(--violet)}
.ttt .t-row:hover{background:#fff8dc}
.ttt .t-game .t-thumb{transition:transform .12s,box-shadow .12s}
.ttt .t-game:hover .t-thumb{transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink)}
.ttt .t-input{height:44px;box-sizing:border-box;padding:0 14px;border:2px solid var(--ink);border-radius:10px;background:var(--paper);font:inherit;font-size:16px;color:var(--ink)}
.ttt .t-input::placeholder{color:#9b97ad}
.ttt .t-key{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 8px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:6px;background:var(--paper);box-shadow:0 2px 0 var(--ink);font-size:12px;font-weight:700}
.ttt .t-pr{position:absolute;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}
.ttt .t-track{position:absolute;inset:0;display:flex;transition:transform .5s cubic-bezier(.3,.7,.2,1)}
.ttt .t-slide{position:relative;flex:0 0 100%;min-width:0;overflow:hidden}
.ttt #promo-2:checked ~ .t-track{transform:translateX(-100%)}
.ttt #promo-3:checked ~ .t-track{transform:translateX(-200%)}
.ttt .t-dots{position:absolute;z-index:2;left:50%;bottom:12px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:24px;padding:0 10px;border:2px solid var(--ink);border-radius:999px;background:var(--paper)}
.ttt .t-dots label{width:10px;height:10px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:50%;cursor:pointer}
.ttt #promo-1:checked ~ .t-dots label[for="promo-1"],.ttt #promo-2:checked ~ .t-dots label[for="promo-2"],.ttt #promo-3:checked ~ .t-dots label[for="promo-3"]{background:var(--ink)}
.ttt .t-arrow{display:none;position:absolute;z-index:2;top:50%;width:40px;height:40px;margin-top:-20px;box-sizing:border-box;align-items:center;justify-content:center;border:2px solid var(--ink);border-radius:50%;background:var(--paper);cursor:pointer}
.ttt .t-arrow:hover{background:var(--ink)}
.ttt .t-arrow:hover svg{stroke:#fff}
.ttt .t-prev{left:14px}
.ttt .t-next{right:14px}
.ttt #promo-1:checked ~ .t-arrows [data-on="1"],.ttt #promo-2:checked ~ .t-arrows [data-on="2"],.ttt #promo-3:checked ~ .t-arrows [data-on="3"]{display:flex}
.ttt .t-pr:focus-visible ~ .t-dots{outline:3px solid var(--violet);outline-offset:2px}
@media (max-width:1199px){.ttt .t-arrows{display:none}}
.ttt .t-pview{width:400px;height:440px;overflow:hidden}
.ttt .t-ptrack{display:flex;height:100%;transition:transform .4s cubic-bezier(.3,.7,.2,1)}
.ttt .t-pslide{flex:0 0 100%;min-width:0;display:flex;align-items:center;justify-content:center}
.ttt .pv2:checked ~ .t-pview .t-ptrack{transform:translateX(-100%)}
.ttt .pv3:checked ~ .t-pview .t-ptrack{transform:translateX(-200%)}
.ttt .t-frame{position:relative;width:100%;aspect-ratio:1200/630;container-type:size;overflow:hidden;transition:aspect-ratio .25s}
.ttt.t-share[data-sns="x"] .t-frame,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="x"]:checked) .t-frame{aspect-ratio:16/9}
.ttt.t-share[data-sns="instagram"] .t-frame,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .t-frame{aspect-ratio:1/1}
.ttt.t-share[data-sns="tiktok"] .t-frame,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .t-frame{width:auto;height:100%;aspect-ratio:9/16}
.ttt .t-card-in{position:absolute;inset:0;box-sizing:border-box;padding:5cqw 0 5cqw 5cqw;display:grid;grid-template-columns:1fr 1.2fr;column-gap:4cqw;background:#ffd23f;color:#17142b}
.ttt .c-left{display:flex;flex-direction:column;min-width:0}
.ttt .c-brand{font-size:3cqw;font-weight:800}
.ttt .c-game{margin-top:2.5cqw;font-size:3.6cqw;font-weight:700}
.ttt .c-id{margin-top:auto;display:flex;align-items:baseline;gap:2cqw}
.ttt .c-ini{font-family:var(--display);font-size:9cqw;line-height:1;letter-spacing:.03em}
.ttt .c-score{font-size:3.6cqw;font-weight:700}
.ttt .c-cta{margin-top:3cqw;align-self:flex-start;background:#2ee6d6;padding:1.6cqw 2.6cqw;font-size:3cqw;font-weight:800;line-height:1;box-shadow:.8cqw .8cqw 0 #17142b}
.ttt .c-msg{align-self:center;background:#ff3d8b;padding:5cqw 4cqw;font-family:var(--display);font-size:7.5cqw;line-height:1.15;text-align:center;word-break:keep-all}
.ttt.t-share[data-sns="instagram"] .t-card-in,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .t-card-in,.ttt.t-share[data-sns="tiktok"] .t-card-in,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .t-card-in{display:flex;flex-direction:column;padding:7cqw}
.ttt.t-share[data-sns="instagram"] .c-left,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-left,.ttt.t-share[data-sns="tiktok"] .c-left,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-left{display:contents}
.ttt.t-share[data-sns="instagram"] .c-brand,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-brand,.ttt.t-share[data-sns="tiktok"] .c-brand,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-brand{order:1;font-size:4.2cqw}
.ttt.t-share[data-sns="instagram"] .c-game,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-game,.ttt.t-share[data-sns="tiktok"] .c-game,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-game{order:2;margin-top:3cqw;font-size:5.4cqw}
.ttt.t-share[data-sns="instagram"] .c-msg,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-msg,.ttt.t-share[data-sns="tiktok"] .c-msg,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-msg{order:3;align-self:stretch;margin:5cqw -7cqw 0;padding:5cqw 7cqw;font-size:11cqw}
.ttt.t-share[data-sns="instagram"] .c-id,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-id,.ttt.t-share[data-sns="tiktok"] .c-id,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-id{order:4;margin-top:auto;gap:3cqw}
.ttt.t-share[data-sns="instagram"] .c-ini,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-ini,.ttt.t-share[data-sns="tiktok"] .c-ini,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-ini{font-size:13cqw}
.ttt.t-share[data-sns="instagram"] .c-score,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-score,.ttt.t-share[data-sns="tiktok"] .c-score,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-score{font-size:5.4cqw}
.ttt.t-share[data-sns="instagram"] .c-cta,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .c-cta,.ttt.t-share[data-sns="tiktok"] .c-cta,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-cta{order:5;margin-top:auto;padding:2.4cqw 3.6cqw;font-size:4.4cqw;box-shadow:1cqw 1cqw 0 #17142b}
.ttt.t-share[data-sns="tiktok"] .t-card-in,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .t-card-in{padding:9cqw 8cqw}
.ttt.t-share[data-sns="tiktok"] .c-brand,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-brand{font-size:5cqw}
.ttt.t-share[data-sns="tiktok"] .c-game,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-game{margin-top:14cqw;font-size:6.4cqw}
.ttt.t-share[data-sns="tiktok"] .c-msg,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-msg{margin:9cqw -8cqw 0;padding:7cqw 8cqw;font-size:14cqw}
.ttt.t-share[data-sns="tiktok"] .c-ini,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-ini{font-size:17cqw}
.ttt.t-share[data-sns="tiktok"] .c-score,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-score{font-size:7cqw}
.ttt.t-share[data-sns="tiktok"] .c-cta,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .c-cta{padding:3cqw 4.4cqw;font-size:5.6cqw}
.ttt .t-shot{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0 16px 28px;box-sizing:border-box;text-align:center;background:repeating-linear-gradient(45deg,#efecf9 0 10px,#e4e0f3 10px 20px)}
.ttt .t-shot-bar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;gap:8px;padding:6px 10px;background:#17142b;color:#fff;font-size:11px;font-weight:700;white-space:nowrap}
.ttt .t-pdots{display:flex;align-items:center;gap:8px;height:24px;padding:0 10px;border:2px solid var(--ink);border-radius:999px;background:var(--paper)}
.ttt .t-pdots label{width:10px;height:10px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:50%;cursor:pointer}
.ttt .pv1:checked ~ .t-pnav .t-pdots label[data-pv="1"],.ttt .pv2:checked ~ .t-pnav .t-pdots label[data-pv="2"],.ttt .pv3:checked ~ .t-pnav .t-pdots label[data-pv="3"]{background:var(--ink)}
.ttt .t-parrow{display:none;width:30px;height:30px;box-sizing:border-box;align-items:center;justify-content:center;border:2px solid var(--ink);border-radius:50%;background:var(--paper);cursor:pointer}
.ttt .t-parrow:hover{background:var(--sun)}
.ttt .pv1:checked ~ .t-pnav [data-on="1"],.ttt .pv2:checked ~ .t-pnav [data-on="2"],.ttt .pv3:checked ~ .t-pnav [data-on="3"]{display:flex}
.ttt .t-pr:focus-visible ~ .t-pnav .t-pdots{outline:3px solid var(--violet);outline-offset:3px}
.ttt .t-size{display:none}
.ttt.t-share[data-sns="facebook"] .t-size[data-for="facebook"],.ttt.t-share:not([data-sns]):has(#sns-pick option[value="facebook"]:checked) .t-size[data-for="facebook"],.ttt.t-share[data-sns="x"] .t-size[data-for="x"],.ttt.t-share:not([data-sns]):has(#sns-pick option[value="x"]:checked) .t-size[data-for="x"],.ttt.t-share[data-sns="instagram"] .t-size[data-for="instagram"],.ttt.t-share:not([data-sns]):has(#sns-pick option[value="instagram"]:checked) .t-size[data-for="instagram"],.ttt.t-share[data-sns="tiktok"] .t-size[data-for="tiktok"],.ttt.t-share:not([data-sns]):has(#sns-pick option[value="tiktok"]:checked) .t-size[data-for="tiktok"]{display:inline}
.ttt select.t-input{appearance:auto;font-weight:700;cursor:pointer}
.ttt #pop-share:checked ~ .t-pop-record{display:none !important}
.ttt #pop-share:checked ~ .t-pop-share{display:flex !important}
.ttt .t-live{animation:t-pulse 1.6s ease-in-out infinite}
@keyframes t-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,61,139,.55)}50%{box-shadow:0 0 0 7px rgba(255,61,139,0)}}
.ttt .t-tpls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.ttt .t-tpl{display:flex;flex-direction:column;gap:4px;cursor:pointer;font-size:11px;line-height:14px;text-align:center;color:var(--muted)}
.ttt .t-tpl-chip{position:relative;height:34px;box-sizing:border-box;border:2px solid var(--ink);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;transition:transform .12s,box-shadow .12s}
.ttt .t-tpl:hover .t-tpl-chip{transform:translate(-1px,-1px);box-shadow:2px 2px 0 var(--ink)}
.ttt .t-chip-1{background:#ffd23f;color:#17142b}.ttt .t-chip-2{background:#17142b;color:#2ee6d6}.ttt .t-chip-3{background:linear-gradient(135deg,#fff6cf 0%,#ffd23f 42%,#d99a00 100%);color:#17142b}.ttt .t-chip-4{background:#ffe1ee;color:#c2185b}
.ttt .tp1:checked ~ div .t-tpl[data-tp="1"] .t-tpl-chip,.ttt .tp2:checked ~ div .t-tpl[data-tp="2"] .t-tpl-chip,.ttt .tp3:checked ~ div .t-tpl[data-tp="3"] .t-tpl-chip,.ttt .tp4:checked ~ div .t-tpl[data-tp="4"] .t-tpl-chip{transform:translate(-2px,-2px);box-shadow:3px 3px 0 var(--pink)}
.ttt .tp1:checked ~ div .t-tpl[data-tp="1"],.ttt .tp2:checked ~ div .t-tpl[data-tp="2"],.ttt .tp3:checked ~ div .t-tpl[data-tp="3"],.ttt .tp4:checked ~ div .t-tpl[data-tp="4"]{color:var(--ink);font-weight:700}
.ttt .tpx:focus-visible ~ div .t-tpls{outline:3px solid var(--violet);outline-offset:3px}
.ttt .t-tpl-lock{position:absolute;top:-8px;right:-8px;width:18px;height:18px;box-sizing:border-box;border:2px solid var(--ink);border-radius:50%;background:var(--paper);display:flex;align-items:center;justify-content:center}
.ttt .t-tpl-owned{display:none}
.ttt .own2:checked ~ div .t-tpl[data-tp="2"] .t-tpl-lock,.ttt .own2:checked ~ div .t-tpl[data-tp="2"] .t-tpl-price,.ttt .own3:checked ~ div .t-tpl[data-tp="3"] .t-tpl-lock,.ttt .own3:checked ~ div .t-tpl[data-tp="3"] .t-tpl-price,.ttt .own4:checked ~ div .t-tpl[data-tp="4"] .t-tpl-lock,.ttt .own4:checked ~ div .t-tpl[data-tp="4"] .t-tpl-price{display:none}
.ttt .own2:checked ~ div .t-tpl[data-tp="2"] .t-tpl-owned,.ttt .own3:checked ~ div .t-tpl[data-tp="3"] .t-tpl-owned,.ttt .own4:checked ~ div .t-tpl[data-tp="4"] .t-tpl-owned{display:inline}
.ttt .tp2:checked ~ div .t-card-in{background:#17142b;color:#fff}.ttt .tp2:checked ~ div .c-brand{color:#2ee6d6}.ttt .tp2:checked ~ div .c-msg{background:transparent;color:#2ee6d6;box-shadow:inset 0 0 0 .8cqw #2ee6d6,0 0 6cqw rgba(46,230,214,.55);text-shadow:0 0 3cqw rgba(46,230,214,.8)}.ttt .tp2:checked ~ div .c-ini{color:#ff3d8b;text-shadow:0 0 3cqw rgba(255,61,139,.8)}.ttt .tp2:checked ~ div .t-shot-bar{color:#2ee6d6}
.ttt .tp3:checked ~ div .t-card-in{background:linear-gradient(135deg,#fff6cf 0%,#ffd23f 42%,#d99a00 100%)}.ttt .tp3:checked ~ div .t-card-in::after{content:"";position:absolute;inset:2cqw;border:.6cqw solid #17142b;pointer-events:none}.ttt .tp3:checked ~ div .c-msg{background:#17142b;color:#ffd23f}.ttt .tp3:checked ~ div .t-shot-bar{background:#d99a00;color:#17142b}
.ttt .tp4:checked ~ div .t-card-in{background:#ffe1ee}.ttt .tp4:checked ~ div .c-brand,.ttt .tp4:checked ~ div .c-ini{color:#c2185b}.ttt .tp4:checked ~ div .c-msg{background:#fff;color:#c2185b;box-shadow:inset 0 0 0 .8cqw #ff3d8b}.ttt .tp4:checked ~ div .t-shot-bar{background:#ff3d8b;color:#17142b}
.ttt .tp2:checked ~ .own2:not(:checked) ~ div .t-frame::after,.ttt .tp3:checked ~ .own3:not(:checked) ~ div .t-frame::after,.ttt .tp4:checked ~ .own4:not(:checked) ~ div .t-frame::after{content:"Preview";position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;font-family:var(--display);font-size:20cqw;line-height:1;color:rgba(255,255,255,.55);-webkit-text-stroke:.5cqw rgba(23,20,43,.55);transform:rotate(-16deg);pointer-events:none}
.ttt .t-unlock{display:none}
.ttt .tp2:checked ~ .own2:not(:checked) ~ div .t-share-go,.ttt .tp3:checked ~ .own3:not(:checked) ~ div .t-share-go,.ttt .tp4:checked ~ .own4:not(:checked) ~ div .t-share-go{display:none}
.ttt .tp2:checked ~ .own2:not(:checked) ~ div .t-unlock[data-tp="2"],.ttt .tp3:checked ~ .own3:not(:checked) ~ div .t-unlock[data-tp="3"],.ttt .tp4:checked ~ .own4:not(:checked) ~ div .t-unlock[data-tp="4"]{display:inline-flex}
.ttt .tp2:checked ~ .own2:not(:checked) ~ div .t-save,.ttt .tp3:checked ~ .own3:not(:checked) ~ div .t-save,.ttt .tp4:checked ~ .own4:not(:checked) ~ div .t-save{opacity:.4;pointer-events:none}
.ttt .t-buy{display:none;position:absolute;inset:0;z-index:5;border-radius:20px;background:rgba(23,20,43,.6);align-items:center;justify-content:center}
.ttt .buy2:checked ~ .own2:not(:checked) ~ .t-buy[data-tp="2"],.ttt .buy3:checked ~ .own3:not(:checked) ~ .t-buy[data-tp="3"],.ttt .buy4:checked ~ .own4:not(:checked) ~ .t-buy[data-tp="4"]{display:flex}
.ttt .t-btn-sun{background:var(--sun)}
.ttt [hidden]{display:none !important}
.ttt .t-auth{position:fixed;inset:0;z-index:50;display:flex;align-items:flex-start;justify-content:center;padding:48px 16px;box-sizing:border-box;background:rgba(23,20,43,.6);overflow-y:auto}
.ttt .t-auth-box{position:relative;width:440px;max-width:100%;box-sizing:border-box;margin:auto;background:var(--paper);color:var(--ink);border:2px solid var(--ink);border-radius:20px;box-shadow:8px 8px 0 var(--ink);padding:28px;display:flex;flex-direction:column;gap:14px;font-size:14px;line-height:1.5}
.ttt .t-auth-box h2{margin:0;padding-right:40px;font-size:26px;line-height:1.1}
.ttt .t-auth-box p{margin:0}
.ttt .t-auth-box form{display:flex;flex-direction:column;gap:12px}
.ttt .t-auth-box a{font-weight:700;text-decoration:underline;text-underline-offset:3px}
.ttt .t-wide{width:100%}
.ttt .t-last{margin-left:8px;padding:2px 8px;border:1.5px solid var(--ink);border-radius:999px;background:var(--lime);color:var(--ink);font-size:11px;font-weight:800;line-height:1.4}
.ttt .t-btn[disabled]{opacity:.55;cursor:default;transform:none}
.ttt .t-field{display:flex;flex-direction:column;gap:5px;font-size:14px;font-weight:700}
.ttt .t-field .t-input{width:100%}
.ttt .t-hint{font-size:12px;font-weight:400;color:var(--muted)}
.ttt .t-err{font-size:13px;font-weight:700;color:#b3134f}
.ttt .t-err:empty{display:none}
.ttt .t-note{padding:10px 12px;border:2px solid var(--ink);border-radius:10px;background:var(--mint);font-size:13px;font-weight:600}
.ttt .t-check{display:flex;align-items:flex-start;gap:10px;font-size:13px;cursor:pointer}
.ttt .t-check input{flex-shrink:0;width:18px;height:18px;margin:1px 0 0;accent-color:var(--ink)}
.ttt .t-or{display:flex;align-items:center;gap:12px;font-size:12px;color:var(--muted)}
.ttt .t-or::before,.ttt .t-or::after{content:"";flex:1 1 0;height:1px;background:var(--line)}
.ttt .t-perks{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.ttt .t-perks li{display:flex;align-items:flex-start;gap:10px}
.ttt .t-perks svg{flex-shrink:0;margin-top:2px}
.ttt .t-x{position:absolute;top:12px;right:12px;width:32px;height:32px;padding:0;border:2px solid var(--ink);border-radius:50%;background:var(--paper);color:var(--ink);display:flex;align-items:center;justify-content:center;cursor:pointer}
.ttt .t-x:hover{background:var(--sun)}
.ttt .t-avatar{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;box-sizing:border-box;border:2px solid var(--ink);border-radius:999px;background:var(--sun);font-weight:800;letter-spacing:.08em}
.ttt .t-menu{position:relative}
.ttt .t-menu summary{list-style:none;gap:6px;cursor:pointer;user-select:none}
.ttt .t-menu summary::-webkit-details-marker{display:none}
.ttt .t-menu summary:hover,.ttt .t-menu[open] summary{background:var(--pink)}
.ttt .t-menu summary:focus-visible{outline:3px solid var(--violet);outline-offset:2px}
.ttt .t-menu[open] summary svg{transform:rotate(180deg)}
.ttt .t-menu-pop{position:absolute;z-index:20;top:calc(100% + 8px);right:0;width:190px;box-sizing:border-box;padding:6px;background:var(--paper);border:2px solid var(--ink);border-radius:14px;box-shadow:5px 5px 0 var(--ink);display:flex;flex-direction:column}
.ttt .t-menu-pop a,.ttt .t-menu-pop button{display:flex;align-items:center;height:40px;padding:0 12px;border:0;border-radius:8px;background:none;font:inherit;font-weight:600;color:var(--ink);text-align:left;cursor:pointer}
.ttt .t-menu-pop a:hover,.ttt .t-menu-pop button:hover{background:var(--sun)}
.ttt .t-menu-pop button{margin-top:6px;border-top:1px solid var(--line);border-radius:0 0 8px 8px}
.ttt .t-chipbtn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;box-sizing:border-box;border:2px solid var(--ink);border-radius:999px;background:var(--paper);font:inherit;font-size:13px;font-weight:700;color:var(--ink);cursor:pointer;white-space:nowrap}
.ttt .t-chipbtn:hover{background:var(--sun)}
.ttt .t-chipbtn[aria-pressed="true"]{background:var(--ink);color:var(--paper)}
.ttt .t-chipbtn span{font-weight:600;opacity:.75}
.ttt .t-face{background-size:cover !important;background-position:center !important}
.ttt .t-face.t-has-photo{color:transparent !important}
.ttt .t-face-sm{flex-shrink:0;width:24px;height:24px;margin-left:-6px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:50%}
.ttt label.t-btn:focus-within{outline:3px solid var(--violet);outline-offset:2px}
.ttt .t-card{background:var(--paper);border:2px solid var(--ink);border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:12px}
.ttt .t-card h2{margin:0;font-size:20px;line-height:1.1}
.ttt .t-card p{margin:0}
.ttt .t-rec{display:grid;grid-template-columns:minmax(0,1.3fr) 64px 78px minmax(0,1.15fr) minmax(0,1.6fr) 80px;column-gap:12px;align-items:center;padding:0 16px}
.ttt .t-kv{display:grid;grid-template-columns:104px minmax(0,1fr);align-items:center;min-height:44px;padding:6px 0;box-sizing:border-box;border-top:1px solid var(--line);font-size:13px}
.ttt .t-kv>span:first-child{color:var(--muted)}
.ttt .t-textbtn{padding:0;border:0;background:none;font:inherit;font-weight:600;color:var(--ink);cursor:pointer}
.ttt .t-textbtn:hover{text-decoration:underline;text-underline-offset:3px}
.ttt .t-anav a{display:flex;align-items:center;gap:10px;height:40px;padding:0 12px;border-radius:10px;font-weight:700;color:var(--muted)}
.ttt .t-anav a:hover{background:var(--paper);color:var(--ink)}
.ttt .t-anav a[aria-current="page"]{background:var(--ink);color:var(--paper)}
.ttt .t-pill{display:inline-flex;align-items:center;height:24px;padding:0 10px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap}
.ttt .t-pill[data-s="live"]{background:var(--mint)}
.ttt .t-pill[data-s="new"]{background:var(--lime)}
.ttt .t-pill[data-s="draft"]{background:var(--paper);border-style:dashed}
.ttt .t-pill[data-s="hidden"]{background:#e4e0f3;color:var(--muted);border-color:var(--muted)}
.ttt .t-pill[data-s="active"]{background:var(--mint)}
.ttt .t-pill[data-s="muted"]{background:var(--sun)}
.ttt .t-pill[data-s="suspended"]{background:#ffe1ee;color:#b3134f;border-color:#b3134f}
.ttt .t-mgrid{display:grid;grid-template-columns:minmax(0,1fr) 56px 80px 56px 54px 96px;column-gap:12px;align-items:center;padding:0 16px}
.ttt .t-mrow{cursor:pointer}
.ttt .t-mrow[aria-selected="true"]{background:#fff8dc}
.ttt .t-agrid{display:grid;grid-template-columns:minmax(0,2.2fr) 84px 92px 86px minmax(0,1.1fr) minmax(0,1.2fr) 64px 92px;column-gap:14px;align-items:center;padding:0 16px}
.ttt .t-rgrid{display:grid;grid-template-columns:44px 70px 92px minmax(0,1.6fr) minmax(0,1.3fr) 190px;column-gap:14px;align-items:center;padding:0 16px}
.ttt .t-qgrid{display:grid;grid-template-columns:minmax(0,1fr) 52px 66px 92px minmax(0,1.3fr) minmax(0,1.2fr) 236px;column-gap:14px;align-items:center;padding:0 16px}
.ttt .t-acard{background:var(--paper);border:2px solid var(--ink);border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:14px}
.ttt .t-acard h2{margin:0;font-size:20px;line-height:1.1}
.ttt .t-acard p{margin:0}
.ttt .t-hint2{font-size:12px;font-weight:400;color:var(--muted)}
.ttt .t-row2{display:grid;grid-template-columns:150px minmax(0,1fr) 36px;gap:8px;align-items:center}
.ttt .t-xbtn{width:36px;height:36px;padding:0;box-sizing:border-box;border:2px solid var(--line);border-radius:10px;background:var(--paper);color:var(--muted);font:inherit;font-size:18px;line-height:1;cursor:pointer}
.ttt .t-xbtn:hover{border-color:var(--ink);color:var(--ink)}
.ttt .t-checklist{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px;font-size:13px}
.ttt .t-checklist li{display:flex;align-items:center;gap:8px;color:var(--muted)}
.ttt .t-checklist li::before{content:"";flex-shrink:0;width:14px;height:14px;box-sizing:border-box;border:2px solid var(--line);border-radius:50%}
.ttt .t-checklist li[data-ok]{color:var(--ink);font-weight:600}
.ttt .t-checklist li[data-ok]::before{border-color:var(--ink);background:var(--mint)}
.ttt .t-smallbtn{height:36px;padding:0 12px;font-size:13px;box-shadow:3px 3px 0 var(--ink)}
.ttt .t-result{font-size:13px;font-weight:600}
.ttt .t-flag{display:inline-block;padding:3px 8px;border-radius:6px;background:#ffe1ee;color:#b3134f;font-size:12px;font-weight:700;line-height:1.35}
.ttt [data-removed] > *:not(:last-child){opacity:.4;text-decoration:line-through}
@media (prefers-reduced-motion: reduce){.ttt .t-tpl-chip{transition:none}.ttt .t-ptrack,.ttt .t-frame{transition:none}.ttt .t-track{transition:none}.ttt .t-live{animation:none}.ttt .t-btn,.ttt .t-game .t-thumb{transition:none}}
.ttt .g-prev{position:relative;display:block;aspect-ratio:16 / 9;box-sizing:border-box;border:2px solid var(--ink);border-radius:12px;overflow:hidden;background:var(--paper);transition:transform .12s,box-shadow .12s}
.ttt .g-item:hover .g-prev{transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink)}
.ttt .g-card{position:absolute;inset:0;box-sizing:border-box;padding:11px 0 11px 12px;display:grid;grid-template-columns:minmax(0,1fr) 44%;gap:8px;background:#ffd23f;color:#17142b}
.ttt .g-left{display:flex;flex-direction:column;justify-content:space-between;min-width:0}
.ttt .g-brand{font-size:8px;line-height:10px;font-weight:700;opacity:.75;white-space:nowrap}
.ttt .g-game{font-size:10px;line-height:12px;font-weight:800;white-space:nowrap}
.ttt .g-ini{font-family:"Bagel Fat One","Pretendard",sans-serif;font-size:26px;line-height:26px}
.ttt .g-score{font-size:11px;line-height:13px;font-weight:800;font-variant-numeric:tabular-nums}
.ttt .g-msg{display:flex;align-items:center;justify-content:center;padding:6px;border-radius:10px 0 0 10px;background:#ff3d8b;color:#17142b;font-family:"Bagel Fat One","Pretendard",sans-serif;font-size:13px;line-height:15px;text-align:center}
.ttt .g-card[data-skin="neon"]{background:#17142b;color:#fff}.ttt .g-card[data-skin="neon"] .g-brand{color:#2ee6d6;opacity:1}.ttt .g-card[data-skin="neon"] .g-ini{color:#ff3d8b;text-shadow:0 0 8px rgba(255,61,139,.8)}.ttt .g-card[data-skin="neon"] .g-msg{background:transparent;color:#2ee6d6;box-shadow:inset 0 0 0 2px #2ee6d6,0 0 14px rgba(46,230,214,.55);text-shadow:0 0 8px rgba(46,230,214,.8)}
.ttt .g-card[data-skin="gold"]{background:linear-gradient(135deg,#fff6cf 0%,#ffd23f 42%,#d99a00 100%)}.ttt .g-card[data-skin="gold"]::after{content:"";position:absolute;inset:5px;border:1.5px solid #17142b;pointer-events:none}.ttt .g-card[data-skin="gold"] .g-msg{background:#17142b;color:#ffd23f}
.ttt .g-card[data-skin="sweet"]{background:#ffe1ee}.ttt .g-card[data-skin="sweet"] .g-brand,.ttt .g-card[data-skin="sweet"] .g-ini{color:#c2185b;opacity:1}.ttt .g-card[data-skin="sweet"] .g-msg{background:#fff;color:#c2185b;box-shadow:inset 0 0 0 2px #ff3d8b}
.ttt .g-card[data-skin="pixel"]{background:#b6f23a;color:#17142b}.ttt .g-card[data-skin="pixel"] .g-ini,.ttt .g-card[data-skin="pixel"] .g-msg{font-family:ui-monospace,"Courier New",monospace;font-weight:800;letter-spacing:.04em}.ttt .g-card[data-skin="pixel"] .g-msg{background:#17142b;color:#b6f23a;border-radius:0;font-size:12px}
.ttt .g-card[data-skin="comic"]{background:#fff radial-gradient(#d9d5ea 1.4px,transparent 1.5px) 0 0 / 9px 9px}.ttt .g-card[data-skin="comic"] .g-ini{color:#7b5cff}.ttt .g-card[data-skin="comic"] .g-msg{background:#ffd23f;border:2.5px solid #17142b;border-right:0}
.ttt .g-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 14px;background:var(--page)}
.ttt .g-row{width:100%;box-sizing:border-box;height:40px;padding:0 10px;display:flex;align-items:center;gap:8px;border:2px solid var(--ink);border-radius:10px;background:var(--paper);font-size:12px;font-weight:800}
.ttt .g-plate{height:26px;padding:0 10px;display:inline-flex;align-items:center;gap:5px;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:7px;font-family:"Bagel Fat One","Pretendard",sans-serif;font-size:14px;letter-spacing:.03em}
.ttt .g-bubble{position:relative;margin-right:12px;padding:10px 14px;border:2px solid var(--ink);border-radius:12px;background:var(--pink);font-family:"Bagel Fat One","Pretendard",sans-serif;font-size:15px;line-height:18px}
.ttt .g-stamp{position:absolute;right:-22px;top:-20px;min-width:34px;height:34px;padding:0 8px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border:2px solid var(--ink);border-radius:999px;font-family:var(--font-ui);font-size:11px;font-weight:800}
.ttt .g-price{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
.ttt .g-buy{height:30px;padding:0 14px;display:inline-flex;align-items:center;box-sizing:border-box;border:2px solid var(--ink);border-radius:999px;background:var(--sun);font-size:13px;font-weight:800;cursor:pointer}
.ttt .g-buy:hover{background:var(--pink)}
.ttt .g-free{height:24px;padding:0 10px;display:inline-flex;align-items:center;box-sizing:border-box;border:1.5px solid var(--ink);border-radius:999px;background:var(--lime);font-size:12px;font-weight:700}
</style>'''
# country flags: before the name everywhere; a member who hides it shows the "?" flag
CC={'KJW':'kr','SSH':'kr','PHT':'kr','HJK':'kr','LEE':'kr','JJH':'kr','OHS':'kr','YOU':'kr','YUN':'jp','AAA':'us','ZZZ':'us','DKN':'de','MIN':'vn','HJS':'br'}
HIDE={'SSH'}
CNAME={'kr':'South Korea','jp':'Japan','us':'United States','de':'Germany','vn':'Vietnam','br':'Brazil'}
def _svg(body):
    return 'url("data:image/svg+xml,'+("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 14' preserveAspectRatio='none'>"+body+"</svg>").replace('#','%23').replace('<','%3C').replace('>','%3E')+'")'
FLAGS={
 'kr':"<rect width='20' height='14' fill='#fff'/><g transform='rotate(-34 10 7)'><path d='M6.6 7a3.4 3.4 0 0 1 6.8 0z' fill='#cd2e3a'/><path d='M6.6 7a3.4 3.4 0 0 0 6.8 0z' fill='#0047a0'/><circle cx='8.3' cy='7' r='1.7' fill='#cd2e3a'/><circle cx='11.7' cy='7' r='1.7' fill='#0047a0'/></g><path d='M2.6 4l2.2-2.6M3.4 4.6l2.2-2.6M4.2 5.2l2.2-2.6M13.6 11.4l2.2-2.6M14.4 12l2.2-2.6M15.2 12.6l2.2-2.6M13.6 2.6l2.2 2.6M14.4 2l2.2 2.6M15.2 1.4l2.2 2.6M2.6 10l2.2 2.6M3.4 9.4l2.2 2.6M4.2 8.8l2.2 2.6' stroke='#17142b' stroke-width='.6'/>",
 'jp':"<rect width='20' height='14' fill='#fff'/><circle cx='10' cy='7' r='4.1' fill='#bc002d'/>",
 'us':"<rect width='20' height='14' fill='#b22234'/><path d='M0 3h20M0 7h20M0 11h20' stroke='#fff' stroke-width='2'/><rect width='9' height='8' fill='#3c3b6e'/><path d='M1.5 2h6M1.5 4h6M1.5 6h6' stroke='#fff' stroke-width='.7' stroke-dasharray='.7 1.1'/>",
 'de':"<rect width='20' height='14' fill='#ffce00'/><rect width='20' height='9.4' fill='#dd0000'/><rect width='20' height='4.7' fill='#000'/>",
 'vn':"<rect width='20' height='14' fill='#da251d'/><path d='M10 2.6l1.06 3.26h3.43l-2.77 2.02 1.06 3.26L10 9.12l-2.78 2.02 1.06-3.26-2.77-2.02h3.43z' fill='#ff0'/>",
 'br':"<rect width='20' height='14' fill='#009c3b'/><path d='M10 1.6l7.6 5.4-7.6 5.4-7.6-5.4z' fill='#ffdf00'/><circle cx='10' cy='7' r='3' fill='#002776'/>",
 'zz':"<rect width='20' height='14' fill='#dedbea'/><text x='10' y='11.2' text-anchor='middle' font-family='Arial,sans-serif' font-size='11' font-weight='700' fill='#17142b'>?</text>",
}
def _all_names():
    t=open(__file__,encoding='utf-8').read()
    try: t+=open(os.path.join(P,'HallOfFame.dc.html'),encoding='utf-8').read()
    except Exception: pass
    return sorted(set(re.findall(r"'([A-Z0-9]{3})'",t)))
_REAL=['kr','jp','us','de','vn','br']
for _n in _all_names():
    CC.setdefault(_n,_REAL[sum(map(ord,_n))%len(_REAL)])
NATCSS='.ttt{'+''.join('--f-%s:%s;'%(k,_svg(v)) for k,v in FLAGS.items())+''.join('--flag-%s:var(--f-%s);'%(k,'zz' if k in HIDE else v) for k,v in sorted(CC.items()))+'}\n.ttt .t-nat{display:inline-block;flex-shrink:0;width:20px;height:14px;border-radius:2px;background:#dedbea center/100% 100% no-repeat;box-shadow:0 0 0 1px rgba(23,20,43,.28);vertical-align:-2px}\n'
STYLE=STYLE.replace('</style>',NATCSS+'</style>')
def nat(ini,extra='',admin=False):
    cc=CC[ini]; hid=ini in HIDE
    if admin:
        return '<span class="t-nat" role="img" aria-label="%s%s" title="%s%s" style="background-image: var(--f-%s);%s%s"></span>'%(CNAME[cc],', hidden on the site' if hid else '',CNAME[cc],', hidden on the site' if hid else '',cc,' opacity: 0.4;' if hid else '',extra)
    return '<span class="t-nat" role="img" aria-label="%s" style="background-image: var(--flag-%s);%s"></span>'%('Country hidden' if hid else CNAME[cc],ini,extra)
NAT_T=lambda field,extra='': '<span class="t-nat" aria-hidden="true" style="background-image: var(--flag-{{%s}});%s"></span>'%(field,extra)
def header(active):
    cur=lambda k: ' aria-current="page"' if k==active else ''
    home='#games' if active=='all' else 'Main.dc.html'
    return '''  <header style="background: var(--paper)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 10px 24px; min-height: 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 32px">
      <a href="Main.dc.html" style="display: flex; align-items: center; gap: 10px">
        <span class="t-display" style="font-size: 24px; line-height: 1">TagTheTop</span>
      </a>
      <nav class="t-nav" aria-label="Main menu" style="display: flex; gap: 24px; flex-grow: 1; font-size: 15px">
        <a href="HallOfFame.dc.html"'''+cur('hof')+'''>Hall of Fame</a>
        <a href="GiftShop.dc.html"'''+cur('shop')+'''>Gift Shop</a>
      </nav>
      <label style="display: flex; align-items: center; height: 36px; padding: 0 14px; gap: 8px; border: 2px solid var(--ink); border-radius: 999px; background: var(--page)">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
        <input type="search" aria-label="Search games" placeholder="Search games" style="width: 150px; border: 0; background: transparent; font: inherit; color: var(--ink); outline-offset: 6px">
      </label>
      <div class="t-guest" style="display: flex; align-items: center; gap: 16px">
        <a href="#login" data-auth-open="login" style="font-weight: 600">Log in</a>
        <a href="#signup" data-auth-open="signup" class="t-btn t-btn-sm t-btn-ink">Sign up</a>
      </div>
      <div class="t-user" hidden style="display: flex; align-items: center; gap: 14px">
        <details class="t-menu">
          <summary class="t-avatar" aria-label="Account menu, signed in as HJK"><span class="t-face t-face-sm" data-acct-photo hidden></span><span data-user-ini>HJK</span><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg></summary>
          <div class="t-menu-pop">
            <a href="MyRecords.dc.html">My records</a>
            <a href="MyItems.dc.html">My items</a>
            <a href="Account.dc.html">Account</a>
            <button type="button" data-auth-logout>Log out</button>
          </div>
        </details>
      </div>
    </div>
  </header>
'''
FOOTER='''  <footer style="margin-top: auto; position: sticky; bottom: 0; z-index: 2; background: var(--paper); border-top: 2px solid var(--ink)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 18px 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; font-size: 13px; color: var(--muted)">
      <span style="flex-grow: 1"><span class="t-display" style="font-size: 16px; color: var(--ink)">TagTheTop</span>&nbsp;&nbsp;Casual games, no install needed</span>
      <a href="#terms">Terms of Service</a>
      <a href="#privacy">Privacy Policy</a>
      <a href="#ads">Advertise</a>
    </div>
  </footer>
'''
ROOT_OPEN='<div class="ttt" data-theme="light" style="background: var(--page); color: var(--ink); font-family: var(--font-ui); font-size: 14px; line-height: 1.45; min-width: 1128px; min-height: 1700px; display: flex; flex-direction: column">\n'
def head(title,bundle=False):
    return '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>'''+title+'''</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/tokens.css">
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/components/bundle.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&display=swap">
'''+('<script src="ds/alfredimageworksdesignsystem_a98d82/components/bundle.js"></script>\n' if bundle else '')+'''</head>
<body>
<x-dc>
<helmet>
'''+STYLE+'''
</helmet>
'''
AD='<div role="img" aria-label="Ad slot 300×250" style="%sbox-sizing: border-box; border: 2px dashed var(--line); border-radius: 12px; background: var(--paper); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 12px; color: var(--muted)"><span style="font-weight: 700">Advertisement</span><span>300×250</span></div>'
def hero_left(title, when, initials, msg, score, desc, buttons, tag='h1'):
    return '''      <div style="flex: 999 1 440px; min-width: 0; min-height: 320px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px">
        <div style="display: flex; align-items: center; gap: 12px">
          '''+crown(34,'flex-shrink: 0; transform: rotate(-8deg)')+'''
          <'''+tag+''' class="t-display" style="margin: 0; flex-grow: 1; font-size: 30px; line-height: 1.1">'''+title+'''</'''+tag+'''>
'''+when+'''        </div>

        <div style="display: flex; align-items: center; gap: 24px">
          <span style="display: flex; align-items: center; gap: 14px; flex-shrink: 0">'''+nat(initials,' width: 54px; height: 38px; border-radius: 5px')+'''<span class="t-display" style="font-size: 72px; line-height: 1; letter-spacing: 0.03em">'''+initials+'''</span></span>
          <span class="t-display" style="flex: 1 1 0; min-width: 0; height: 136px; box-sizing: border-box; padding: 10px 18px 12px; background: var(--pink); border: 2px solid var(--ink); border-radius: 16px; box-shadow: 6px 6px 0 var(--ink); display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 30px; line-height: 1.25; text-align: center; word-break: keep-all">'''+msg+'''</span>
        </div>

        <div style="display: flex; align-items: baseline; gap: 12px">
          <span class="t-display" style="font-size: 40px; line-height: 1; font-variant-numeric: tabular-nums">'''+score+'''</span>
          <span style="font-size: 14px; font-weight: 600">points</span>
        </div>
        <p style="margin: 0; font-size: 14px; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">'''+desc+'''</p>
        <div style="display: flex; flex-wrap: wrap; gap: 14px; margin-top: 2px">
'''+buttons+'''        </div>
      </div>
'''
WHEN='''          <span style="display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 12px; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 13px; font-weight: 600; white-space: nowrap"><span aria-hidden="true" class="t-live" style="width: 8px; height: 8px; border-radius: 50%; background: var(--pink)"></span>1 min ago</span>
'''
PANEL_OPEN='      <div style="flex: 1 1 500px; max-width: 500px; min-width: 0; box-sizing: border-box; background: var(--paper); border: 2px solid var(--ink); border-radius: 20px; box-shadow: 6px 6px 0 var(--ink); overflow: hidden; display: flex; flex-direction: column">\n'
LG='88px 40px 20px 38px minmax(0, 1fr) 58px 50px'
def live_panel(last):
    return PANEL_OPEN+'''        <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px 12px">
          <h2 class="t-display" style="margin: 0; display: flex; align-items: center; gap: 10px; font-size: 20px; line-height: 1"><span aria-hidden="true" class="t-live" style="width: 10px; height: 10px; border-radius: 50%; background: var(--pink)"></span>Live records</h2>
          <span style="font-size: 12px; color: var(--muted)">Every game, as records come in</span>
        </div>
        <div style="display: grid; grid-template-columns: '''+LG+'''; column-gap: 8px; align-items: center; height: 28px; padding: 0 16px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)">
          <span>Game</span><span>Rank</span><span style="grid-column: span 2">Name</span><span style="padding-left: 6px">Message</span><span style="text-align: right">Score</span><span style="text-align: right">When</span>
        </div>
        <sc-for list="{{live}}" as="c" hint-placeholder-count="5">
          <a href="Game.dc.html" class="t-row" style="display: grid; grid-template-columns: '''+LG+'''; column-gap: 8px; align-items: center; height: 38px; padding: 0 16px; border-bottom: 1px solid var(--line); font-size: 13px">
            <span style="font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{c.game}}</span>
            <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 700; font-size: 12px; background: {{c.chipBg}}; border: 1.5px solid {{c.chipLine}}">{{c.rank}}</span></span>
            '''+NAT_T('c.champ')+'''
            <span style="font-weight: 800; letter-spacing: 0.04em">{{c.champ}}</span>
            <span style="padding-left: 6px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{c.msg}}</span>
            <span style="text-align: right; font-weight: 600; font-variant-numeric: tabular-nums">{{c.score}}</span>
            <span style="text-align: right; font-size: 12px; color: var(--muted)">{{c.ago}}</span>
          </a>
        </sc-for>
'''+last+'''      </div>
'''
def hero(label, left, right):
    return '''  <section id="hall" aria-label="'''+label+'''" style="background: var(--sun); color: var(--ink)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">

'''+left+'\n'+right+'''    </div>
  </section>
'''
BTN=lambda cls,href,text: '          <a href="%s" class="t-btn %s">%s</a>\n'%(href,cls,text)
LIVE_JS='''    const chip = (rank) => rank === '#1'
      ? { chipBg: '#ffd23f', chipLine: '#17142b' }
      : { chipBg: '#f5f3fb', chipLine: '#dedbea' };
    const live = [
      { ago: '3 min', game: 'Block Stack', rank: '#2', champ: 'KJW', score: '209,750', msg: '한 줄 차이로 졌다 곧 다시 온다' },
      { ago: '6 min', game: 'Minesweeper', rank: '#1', champ: 'SSH', score: '9,870', msg: '한 번도 안 찍고 깼음 진짜임' },
      { ago: '9 min', game: 'Jump Runner', rank: '#4', champ: 'DKN', score: '14,880', msg: '점프 타이밍 연구 중' },
      { ago: '14 min', game: 'Brick Breaker', rank: '#1', champ: 'KJW', score: '248,600', msg: '이 점수 넘으면 커피 삼' },
      { ago: '21 min', game: 'Tile Match', rank: '#3', champ: 'KJW', score: '35,600', msg: '한 판만 더' }
    ].map((r) => Object.assign({}, r, chip(r.rank)));
'''
LIVE_LEFT=lambda buttons: hero_left('New #1 in Snake', WHEN, 'MIN', '꼬리 물기 금지', '4,820', 'Took the Snake throne from <b>DKN</b> by 30 points.', buttons)
def game_card(dotspan=True):
    return '''          <a href="Game.dc.html" class="t-game" style="display: flex; flex-direction: column; gap: 10px; min-width: 0">
            <span aria-hidden="true" class="t-thumb" style="aspect-ratio: 16 / 9; border: 2px solid var(--ink); border-radius: 12px; background: '''+STRIPE+'''; display: flex; align-items: flex-end; padding: 6px 10px; box-sizing: border-box; font-size: 12px; font-weight: 600; color: var(--muted)">Thumbnail 16:9</span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
              <span style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{g.game}}</span>
              <span style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 3px; background: {{g.dot}}; border: 1.5px solid var(--ink); box-sizing: border-box"></span>{{g.genre}}</span>
            </span>
            <sc-if value="{{g.claimed}}" hint-placeholder-val="{{true}}">
              <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px">
                <span style="display: flex; align-items: center; gap: 6px">
                  '''+crown(14)+'''
                  '''+NAT_T('g.champ')+'''
                  <span style="font-weight: 800; letter-spacing: 0.04em">{{g.champ}}</span>
                </span>
                <span style="font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums">{{g.score}}</span>
              </span>
            </sc-if>
            <sc-if value="{{g.open}}" hint-placeholder-val="{{false}}">
              <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px">
                <span style="color: var(--muted)">No champion yet</span>
                <span style="height: 22px; padding: 0 10px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--lime); border: 1.5px solid var(--ink); font-size: 12px; font-weight: 700">Be the first</span>
              </span>
            </sc-if>
          </a>
'''
DOTS="{ 'Arcade': '#ffd23f', 'Puzzle': '#2ee6d6', 'Action': '#ff3d8b', 'Card & Board': '#7b5cff' }"
TAIL='</div>\n</x-dc>\n'
def script(body,w=1200,h=1700):
    return '''<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%d,"height":%d}}'>
%s</script>
</body>
</html>
'''%(w,h,body)

# ================= MAIN =================
STAR='M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 17.6l-6.4 3.6 1.4-7.2-5.3-5 7.2-.9z'
CROWNP='M2.5 7l5 4.5L12 4l4.5 7.5 5-4.5-2 11.5h-15z'
def shape(kind,size,color,pos,rot):
    inner='<path fill="%s" stroke="#17142b" stroke-width="0.6" stroke-linejoin="round" d="%s"/>'%(color,STAR if kind=='star' else CROWNP)
    if kind=='crown': inner+='<rect x="4.5" y="20" width="15" height="2.5" fill="%s" stroke="#17142b" stroke-width="0.6"/>'%color
    return '          <svg aria-hidden="true" width="%d" height="%d" viewBox="-1 -1 26 26" style="position: absolute; %s; transform: rotate(%ddeg)">%s</svg>\n'%(size,size,pos,rot,inner)
def slide(n,bg,blob,tagbg,tag,head,sub,btn,href,shapes):
    art=('          <span style="position: absolute; left: calc(50%% - 860px); top: -180px; width: 520px; height: 520px; border-radius: 50%%; background: %s"></span>\n'%blob
        +'          <span style="position: absolute; left: calc(50%% - 250px); bottom: -260px; width: 460px; height: 460px; border-radius: 50%%; background: %s"></span>\n'%blob
        +''.join(shape(*x) for x in shapes))
    return '''      <div class="t-slide" role="group" aria-label="Promotion %d of 3" style="background: %s">
        <div aria-hidden="true" style="position: absolute; inset: 0; overflow: hidden; pointer-events: none">
%s        </div>
        <div style="position: relative; max-width: 1080px; margin: 0 auto; padding: 36px 24px 0; box-sizing: border-box">
          <div style="max-width: 470px; height: 320px; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 14px">
            <span style="height: 28px; padding: 0 12px; display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; background: %s; font-size: 13px; font-weight: 700">%s</span>
            <h1 class="t-display" style="margin: 0; font-size: 56px; line-height: 1.02">%s</h1>
            <p style="margin: 0; max-width: 34ch; font-size: 16px; line-height: 1.5; font-weight: 600">%s</p>
            <a href="%s" class="t-btn t-btn-ink" style="margin-top: 6px">%s</a>
          </div>
        </div>
      </div>
'''%(n,bg,art,tagbg,tag,head,sub,href,btn)
SLIDES=(slide(1,'var(--sun)','#ffe37a','var(--pink)','Launch week','Every throne<br>is empty','Set the first record in any game and your name and message go on top.','Pick a game','#games',
  [('crown',170,'#2ee6d6','left: calc(50% - 190px); top: 190px',14),('star',96,'#ff3d8b','left: calc(50% - 700px); top: 40px',-14),('star',64,'#7b5cff','left: calc(50% - 90px); top: 44px',18),('star',44,'#b6f23a','left: calc(50% - 640px); bottom: 60px',10),('crown',120,'#7b5cff','left: calc(50% + 560px); top: 30px',-12),('star',80,'#2ee6d6','left: calc(50% + 620px); bottom: 40px',16)])
 +slide(2,'var(--mint)','#7ff1e6','var(--paper)','New games','3 new games,<br>0 champions','Sudoku, Memory Match and Pinball just arrived. The first record takes the top.','Play the new games','#games',
  [('star',150,'#ffd23f','left: calc(50% - 170px); top: 200px',-10),('crown',90,'#ff3d8b','left: calc(50% - 700px); top: 50px',-12),('star',56,'#7b5cff','left: calc(50% - 80px); top: 50px',14),('star',44,'#ffd23f','left: calc(50% - 650px); bottom: 56px',20),('star',110,'#ff3d8b','left: calc(50% + 570px); top: 40px',12),('crown',84,'#ffd23f','left: calc(50% + 620px); bottom: 36px',-14)])
 +slide(3,'var(--pink)','#ff7fb1','var(--sun)','Share your rank','Say it<br>from the top','Take a rank, write your message, and send the card to your friends.','See the Hall of Fame','HallOfFame.dc.html',
  [('crown',160,'#ffd23f','left: calc(50% - 180px); top: 196px',12),('star',90,'#2ee6d6','left: calc(50% - 700px); top: 44px',-16),('star',60,'#b6f23a','left: calc(50% - 86px); top: 46px',16),('star',44,'#ffd23f','left: calc(50% - 640px); bottom: 60px',8),('crown',110,'#2ee6d6','left: calc(50% + 565px); top: 34px',-10),('star',84,'#ffd23f','left: calc(50% + 615px); bottom: 40px',18)]))
CHEV=lambda d: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="%s"/></svg>'%d
def arrows():
    out=''
    for on,(pv,nx) in {1:(3,2),2:(1,3),3:(2,1)}.items():
        out+='      <label class="t-arrow t-prev" data-on="%d" for="promo-%d" aria-label="Previous promotion">%s</label>\n'%(on,pv,CHEV('M15 5l-7 7 7 7'))
        out+='      <label class="t-arrow t-next" data-on="%d" for="promo-%d" aria-label="Next promotion">%s</label>\n'%(on,nx,CHEV('M9 5l7 7-7 7'))
    return out
NEWROW=lambda href: '''        <a href="'''+href+'''" style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 0 16px; background: var(--mint); font-size: 13px; font-weight: 700">
          <span>3 new games have no champion yet</span>
          <span style="white-space: nowrap; text-decoration: underline; text-underline-offset: 3px">Set the first record</span>
        </a>
'''
main_hero=('''  <section id="hall" class="t-promo" aria-label="Promotions and live records" style="position: relative; overflow: hidden; color: var(--ink)">
    <input class="t-pr" type="radio" name="promo" id="promo-1" aria-label="Show promotion 1 of 3" checked>
    <input class="t-pr" type="radio" name="promo" id="promo-2" aria-label="Show promotion 2 of 3">
    <input class="t-pr" type="radio" name="promo" id="promo-3" aria-label="Show promotion 3 of 3">
    <div class="t-track">
'''+SLIDES+'''    </div>
    <div style="position: relative; z-index: 1; pointer-events: none; max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
      <div aria-hidden="true" style="flex: 999 1 440px; min-width: 0; min-height: 320px"></div>
'''+live_panel(NEWROW('#games')).replace('<div style="flex: 1 1 500px; max-width: 500px;','<div style="pointer-events: auto; flex: 1 1 500px; max-width: 500px;',1)+'''    </div>
    <div class="t-arrows">
'''+arrows()+'''    </div>
    <div class="t-dots" role="group" aria-label="Choose a promotion">
      <label for="promo-1" aria-label="Promotion 1"></label>
      <label for="promo-2" aria-label="Promotion 2"></label>
      <label for="promo-3" aria-label="Promotion 3"></label>
    </div>
  </section>
''')
assert 'pointer-events: auto; flex: 1 1 500px' in main_hero
MAIN=head('TagTheTop Home',bundle=True)+ROOT_OPEN+'\n'+header('all')+'\n'+main_hero+'''
  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">

    <main id="games" style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <div style="border-bottom: 2px solid var(--ink)">
        <div class="t-tabs" role="tablist" aria-label="Sort games"><sc-for list="{{tabs}}" as="t" hint-placeholder-count="3"><button type="button" role="tab" class="t-tab" aria-selected="{{t.sel}}" on-click="{{t.pick}}">{{t.label}}<sc-if value="{{t.hasCount}}" hint-placeholder-val="{{false}}"><span class="t-tabn">{{t.count}}</span></sc-if></button></sc-for></div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 18px">
        <sc-for list="{{games}}" as="g" hint-placeholder-count="17">
'''+game_card()+'''        </sc-for>
      </div>
    </main>

    <aside aria-label="Sidebar" style="flex: 1 1 300px; max-width: 300px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      '''+AD%'height: 250px; '+'''
    </aside>
  </div>

'''+FOOTER+TAIL+script('''class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { tab: 0 };
  }
  renderVals() {
    const dots = '''+DOTS+''';
    const all = [
      { game: 'Brick Breaker', genre: 'Arcade', champ: 'KJW', score: '248,600' },
      { game: 'Block Stack', genre: 'Puzzle', champ: 'PHT', score: '212,300' },
      { game: 'Number Merge', genre: 'Puzzle', champ: 'YUN', score: '65,536' },
      { game: 'Bubble Shooter', genre: 'Arcade', champ: 'AAA', score: '54,100' },
      { game: 'Jump Runner', genre: 'Action', champ: 'JJH', score: '18,250' },
      { game: 'Minesweeper', genre: 'Puzzle', champ: 'SSH', score: '9,870' },
      { game: 'Solitaire', genre: 'Card & Board', champ: 'LEE', score: '7,440' },
      { game: 'Snake', genre: 'Arcade', champ: 'MIN', score: '4,820' },
      { game: 'Tile Match', genre: 'Puzzle', champ: 'OHS', score: '38,900' },
      { game: 'Space Dodger', genre: 'Action', champ: 'DKN', score: '27,450' },
      { game: 'Word Hunt', genre: 'Puzzle', champ: 'HJS', score: '12,360' },
      { game: 'Fruit Slice', genre: 'Action', champ: 'YUN', score: '31,700' },
      { game: 'Maze Escape', genre: 'Puzzle', champ: 'LEE', score: '8,240' },
      { game: 'Pixel Racer', genre: 'Arcade', champ: 'AAA', score: '22,180' }
    ];
    const fresh = [
      { game: 'Sudoku', genre: 'Puzzle', open: true },
      { game: 'Memory Match', genre: 'Card & Board', open: true },
      { game: 'Pinball', genre: 'Action', open: true }
    ];
'''+LIVE_JS+'''    return {
      // Popular: the order above stands in for plays in the last 7 days. New: newest first. A-Z: by name.
      tabs: ['Popular', 'New', 'A–Z'].map((label, i) => ({ label: label, hasCount: false, sel: i === this.state.tab ? 'true' : 'false', pick: () => this.setState({ tab: i }) })),
      tab: this.state.tab,
      setTab: (i) => this.setState({ tab: i }),
      games: [all.concat(fresh), fresh.slice().reverse().concat(all.slice().reverse()), all.concat(fresh).slice().sort((a, b) => a.game.localeCompare(b.game))][this.state.tab]
        .map((g) => Object.assign({}, g, { dot: dots[g.genre], open: !!g.open, claimed: !g.open })),
      live: live
    };
  }
}
''')
open(os.path.join(P,'Main.dc.html'),'w',encoding='utf-8').write(MAIN)

# hero with a single slide: no arrows, no dots
def _cut(s,a,b):
    i=s.index(a); j=s.index(b,i); return s[:i]+s[j:]
_h=main_hero
_h=_h.replace('    <input class="t-pr" type="radio" name="promo" id="promo-2" aria-label="Show promotion 2 of 3">\n','').replace('    <input class="t-pr" type="radio" name="promo" id="promo-3" aria-label="Show promotion 3 of 3">\n','')
_h=_h.replace('Show promotion 1 of 3','Show promotion 1 of 1').replace(SLIDES,SLIDES[:SLIDES.index('      <div class="t-slide" role="group" aria-label="Promotion 2 of 3"')].replace('Promotion 1 of 3','Promotion 1 of 1'))
_h=_cut(_h,'    <div class="t-arrows">','  </section>')
assert 'promo-2' not in _h and 't-dots' not in _h and _h.count('class="t-slide"')==1
_m=MAIN.replace(main_hero,_h)
_m=_cut(_m,'\n  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px;',TAIL)
assert 'min-height: 1700px' in _m and '"height":1700' in _m
_m=_m.replace('min-height: 1700px','min-height: 0').replace('"height":1700','"height":480')
open(os.path.join(P,'MainTop1.dc.html'),'w',encoding='utf-8').write(_m)

# ================= SHARE PARTS =================
EM=' width: .8em; height: .56em; margin-right: .14em; border-radius: .05em; vertical-align: .08em'
CARD='''          <div class="t-pslide"><div class="t-frame" role="img" aria-label="Rank card: Block Stack champion, HJK, 215,800 points, message 이 점수 넘으면 커피 삼">
            <div class="t-card-in">
              <div class="c-left">
                <span class="c-brand">tagthetop.com, rank verified</span>
                <span class="c-game">Block Stack champion</span>
                <span class="c-id"><span class="c-ini" style="white-space: nowrap">'''+nat('HJK',EM)+'''HJK</span><span class="c-score">215,800</span></span>
              </div>
              <span class="c-msg">이 점수 넘으면 커피 삼</span>
            </div>
          </div></div>
'''
def shot(n,what):
    return '''          <div class="t-pslide"><div class="t-frame" role="img" aria-label="Game capture %d">
            <div class="t-shot">
              <span style="font-size: 15px; font-weight: 800">Game capture %d</span>
              <span style="font-size: 12px; color: var(--muted)">%s</span>
              <span class="t-shot-bar"><span>Block Stack, #1</span><span>HJK 215,800</span></span>
            </div>
          </div></div>
'''%(n,n,what)
CH=lambda d: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="%s"/></svg>'%d
def parrow(kind):
    m={1:(3,2),2:(1,3),3:(2,1)}; out=''
    for on,(pv,nx) in m.items():
        t=pv if kind=='prev' else nx
        out+='<label class="t-parrow" data-on="%d" for="pv-%d" aria-label="%s image">%s</label>'%(on,t,'Previous' if kind=='prev' else 'Next',CH('M15 5l-7 7 7 7' if kind=='prev' else 'M9 5l7 7-7 7'))
    return out
rowS='<div style="display: grid; grid-template-columns: 124px minmax(0, 1fr); align-items: center; min-height: 32px; border-bottom: 1px solid var(--line); font-size: 13px"><span style="color: var(--muted)">%s</span><span%s>%s</span></div>\n'
SHARE_INNER='''  <div style="position: relative; width: 400px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px">
    <div style="font-size: 13px; font-weight: 700">Preview</div>
    <input class="t-pr pv1" type="radio" name="pv" id="pv-1" aria-label="Show the rank card" checked>
    <input class="t-pr pv2" type="radio" name="pv" id="pv-2" aria-label="Show game capture 1">
    <input class="t-pr pv3" type="radio" name="pv" id="pv-3" aria-label="Show game capture 2">
    <div class="t-pview">
      <div class="t-ptrack">
'''+CARD+shot(1,'Saved automatically at game over')+shot(2,'Saved automatically at your highest combo')+'''      </div>
    </div>
    <div class="t-pnav" style="display: flex; align-items: center; justify-content: center; gap: 14px">
      '''+parrow('prev')+'''
      <div class="t-pdots" role="group" aria-label="Choose an image" style="display: flex; align-items: center; gap: 8px; height: 24px; padding: 0 10px; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper)">
        <label for="pv-1" data-pv="1" aria-label="Rank card" style="width: 10px; height: 10px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 50%; cursor: pointer"></label>
        <label for="pv-2" data-pv="2" aria-label="Game capture 1" style="width: 10px; height: 10px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 50%; cursor: pointer"></label>
        <label for="pv-3" data-pv="3" aria-label="Game capture 2" style="width: 10px; height: 10px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 50%; cursor: pointer"></label>
      </div>
      '''+parrow('next')+'''
    </div>
    <div class="t-tpls" role="group" aria-label="Card template">
      <label class="t-tpl" data-tp="1" for="tp-1"><span class="t-tpl-chip t-chip-1">Classic</span><span>Free</span></label>
      <label class="t-tpl" data-tp="2" for="tp-2"><span class="t-tpl-chip t-chip-2">Neon<span class="t-tpl-lock" aria-hidden="true"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span></span><span><span class="t-tpl-price">$0.99</span><span class="t-tpl-owned">Owned</span></span></label>
      <label class="t-tpl" data-tp="3" for="tp-3"><span class="t-tpl-chip t-chip-3">Gold<span class="t-tpl-lock" aria-hidden="true"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span></span><span><span class="t-tpl-price">$0.99</span><span class="t-tpl-owned">Owned</span></span></label>
      <label class="t-tpl" data-tp="4" for="tp-4"><span class="t-tpl-chip t-chip-4">Sweet<span class="t-tpl-lock" aria-hidden="true"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span></span><span><span class="t-tpl-price">$0.99</span><span class="t-tpl-owned">Owned</span></span></label>
    </div>
  </div>

  <div style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 16px">
    <div>
      <h1 class="t-display" style="margin: 0; font-size: 28px; line-height: 1.1">Share your rank</h1>
    </div>

    <div style="display: flex; flex-direction: column; gap: 6px">
      <label for="sns-pick" style="font-size: 13px; font-weight: 700">Share to</label>
      <div style="display: flex; gap: 12px">
        <select id="sns-pick" class="t-input" style="flex: 1 1 0; min-width: 0">
          <option value="facebook" selected>Facebook</option>
          <option value="x">X</option>
          <option value="instagram">Instagram</option>
          <option value="tiktok">TikTok</option>
        </select>
        <button type="button" class="t-btn t-btn-ink t-share-go" style="flex-shrink: 0">Share</button>
        <label for="buy-2" role="button" tabindex="0" class="t-btn t-btn-sun t-unlock" data-tp="2" style="flex-shrink: 0">Unlock Neon, $0.99</label>
        <label for="buy-3" role="button" tabindex="0" class="t-btn t-btn-sun t-unlock" data-tp="3" style="flex-shrink: 0">Unlock Gold, $0.99</label>
        <label for="buy-4" role="button" tabindex="0" class="t-btn t-btn-sun t-unlock" data-tp="4" style="flex-shrink: 0">Unlock Sweet, $0.99</label>
      </div>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: 12px">
      <button type="button" class="t-btn t-btn-paper t-save" style="height: 40px; padding: 0 16px; font-size: 14px">Save images</button>
      <button type="button" class="t-btn t-btn-paper" style="height: 40px; padding: 0 16px; font-size: 14px">Copy verification link</button>
    </div>

    <div>
      <div style="font-size: 13px; font-weight: 700; min-height: 30px; display: flex; align-items: center; border-bottom: 1px solid var(--line)">What's on the card</div>
      '''+rowS%('Game and rank','','Block Stack champion (rank #1)')+'      '+rowS%('Initials and score',' style="font-weight: 700"','HJK, 215,800')+'      '+rowS%('Message','','이 점수 넘으면 커피 삼')+'      '+rowS%('Verification link',' style="font-weight: 600"','tagthetop.com/r/8F3K2')+'''    </div>

    <p style="margin: auto 0 0; font-size: 12px; line-height: 1.6; color: var(--muted)">The link opens this record with a button to beat it. The rank is frozen when you share. Instagram and TikTok can't be posted to from a desktop browser, so there Share saves the images for you to upload in the app.</p>
  </div>
'''
SHARE_INNER=(SHARE_INNER
  .replace('<div style="position: relative; width: 400px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px">','<div style="position: relative; width: 300px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px">')
  .replace('<div class="t-pview">','<div class="t-pview" style="width: 300px; height: 300px">')
  .replace('<div style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 16px">','<div style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 12px">')
  .replace('<h1 class="t-display" style="margin: 0; font-size: 28px; line-height: 1.1">Share your rank</h1>','<h2 class="t-display" style="margin: 0; padding-right: 40px; font-size: 24px; line-height: 1.1">Share your rank</h2>')
  .replace('min-height: 32px; border-bottom: 1px solid var(--line); font-size: 13px','min-height: 30px; border-bottom: 1px solid var(--line); font-size: 13px')
  .replace('<p style="margin: auto 0 0; font-size: 12px; line-height: 1.6; color: var(--muted)">','<p style="margin: 0; font-size: 12px; line-height: 1.55; color: var(--muted)">'))
assert 'width: 300px; height: 300px' in SHARE_INNER and '<h2 class="t-display"' in SHARE_INNER and 'min-height: 30px' in SHARE_INNER
XICON='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
PANEL_STYLE='position: relative; width: 760px; max-width: 100%; box-sizing: border-box; background: var(--paper); color: var(--ink); border: 2px solid var(--ink); border-radius: 20px; padding: 24px 28px; gap: 28px; font-size: 14px; line-height: 1.45'
TPL_INPUTS='  <input class="t-pr tpx tp1" type="radio" name="tp" id="tp-1" aria-label="Classic template, free" checked>\n'+''.join('  <input class="t-pr tpx tp%d" type="radio" name="tp" id="tp-%d" aria-label="%s template, $0.99">\n'%(i,i,n) for i,n in ((2,'Neon'),(3,'Gold'),(4,'Sweet')))+''.join('  <input class="t-pr buy%d" type="checkbox" id="buy-%d" aria-label="Open the %s purchase">\n'%(i,i,n) for i,n in ((2,'Neon'),(3,'Gold'),(4,'Sweet')))+''.join('  <input class="t-pr own%d" type="checkbox" id="own-%d" aria-label="%s is unlocked">\n'%(i,i,n) for i,n in ((2,'Neon'),(3,'Gold'),(4,'Sweet')))
def buy_dialog(i,n):
    return '''  <div class="t-buy" data-tp="%d" role="dialog" aria-label="Unlock the %s template">
    <div style="width: 340px; max-width: calc(100%% - 32px); box-sizing: border-box; background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; box-shadow: 6px 6px 0 var(--ink); padding: 22px 24px; display: flex; flex-direction: column; gap: 12px">
      <div style="display: flex; align-items: center; gap: 14px">
        <span class="t-tpl-chip t-chip-%d" style="width: 72px; height: 40px; flex-shrink: 0">%s</span>
        <div style="min-width: 0">
          <div class="t-display" style="font-size: 22px; line-height: 1.1">Unlock %s</div>
          <div style="font-size: 13px; color: var(--muted)">Card template, $0.99 once</div>
        </div>
      </div>
      <p style="margin: 0; font-size: 13px; line-height: 1.55">Use it on every game and every share. It only changes how your card looks. Your score and rank stay the same.</p>
      <p style="margin: 0; font-size: 12px; line-height: 1.5; color: var(--muted)">This is a prototype. Nothing is charged.</p>
      <div style="display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 4px">
        <label for="buy-%d" role="button" tabindex="0" class="t-btn t-btn-paper" style="height: 40px; padding: 0 16px; font-size: 14px">Cancel</label>
        <label for="own-%d" role="button" tabindex="0" class="t-btn t-btn-ink" style="height: 40px; padding: 0 16px; font-size: 14px">Pay $0.99</label>
      </div>
    </div>
  </div>
'''%(i,n,i,n,n,i,i)
BUYS=''.join(buy_dialog(i,n) for i,n in ((2,'Neon'),(3,'Gold'),(4,'Sweet')))
def share_panel(display,shadow,close):
    return '<div class="t-pop-share" style="display: %s; %s%s">\n%s\n'%(display,PANEL_STYLE,shadow,close)+TPL_INPUTS+SHARE_INNER+BUYS+'</div>\n'
# ================= GAME =================
RG='44px 20px 40px minmax(0, 1fr) 68px 40px'
rank_panel=PANEL_OPEN+'''        <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px 12px">
          <h2 class="t-display" style="margin: 0; font-size: 20px; line-height: 1">Block Stack ranking</h2>
          <span style="font-size: 12px; color: var(--muted)">This game's records only</span>
        </div>
        <div style="display: grid; grid-template-columns: '''+RG+'''; column-gap: 8px; align-items: center; height: 28px; padding: 0 16px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)">
          <span>Rank</span><span style="grid-column: span 2">Name</span><span style="padding-left: 6px">Message</span><span style="text-align: right">Score</span><span style="text-align: right">When</span>
        </div>
        <sc-for list="{{top}}" as="r" hint-placeholder-count="5">
          <div style="display: grid; grid-template-columns: '''+RG+'''; column-gap: 8px; align-items: center; height: 38px; padding: 0 16px; border-bottom: 1px solid var(--line); font-size: 13px">
            <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 700; font-size: 12px; background: var(--page); border: 1.5px solid var(--line)">#{{r.rank}}</span></span>
            '''+NAT_T('r.champ')+'''
            <span style="font-weight: 800; letter-spacing: 0.04em">{{r.champ}}</span>
            <span style="padding-left: 6px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{r.msg}}</span>
            <span style="text-align: right; font-weight: 600; font-variant-numeric: tabular-nums">{{r.score}}</span>
            <span style="text-align: right; font-size: 12px; color: var(--muted)">{{r.ago}}</span>
          </div>
        </sc-for>
        <div style="display: grid; grid-template-columns: '''+RG+'''; column-gap: 8px; align-items: center; min-height: 44px; padding: 0 16px; background: var(--mint); font-size: 13px; font-weight: 700">
          <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-size: 12px; background: var(--paper); border: 1.5px solid var(--ink)">#12</span></span>
          '''+nat('YOU')+'''
          <span style="font-weight: 800; letter-spacing: 0.04em">YOU</span>
          <span style="padding-left: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">43,400 points to the throne</span>
          <span style="text-align: right; font-variant-numeric: tabular-nums">168,900</span>
          <span style="text-align: right; font-size: 12px; font-weight: 400">4 d</span>
        </div>
      </div>
'''
game_hero=hero('Block Stack Hall of Fame', hero_left('#1 in Block Stack','', 'PHT','선영아 사랑해','212,300','1,284 challengers so far. On the throne for 2h 6m.', BTN('t-btn-ink','#play','Take the throne')+BTN('t-btn-paper','#ranking','Full ranking')), rank_panel).replace(' id="hall"','')
key=lambda k: '<span class="t-key">%s</span>'%k
ctrl=[('← →','Move block left or right'),('↓','Soft drop'),('↑|X','Rotate clockwise'),('Z','Rotate counterclockwise'),('Space','Hard drop to the bottom'),('C','Hold block, or swap with the held block'),('P','Pause, press again to resume'),('F','Toggle fullscreen')]
ctrl_html=''.join('            <span style="display: flex; gap: 4px">%s</span><span>%s</span>\n'%(''.join(key(x) for x in re.split(r'[ |]',k)),v) for k,v in ctrl)
scoring=[('Clear 1 line','100'),('Clear 2 lines at once','300'),('Clear 3 lines at once','500'),('Clear 4 lines at once','800'),('Each back-to-back clear','+50'),('Hard drop, per cell','2')]
sc_html=''.join('              <span>%s</span><span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span>\n'%x for x in scoring)
GAME=head('TagTheTop Play: Block Stack')+ROOT_OPEN.replace('class="ttt"','class="ttt t-share"')+'\n'+header('')+'\n'+game_hero+'''
  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">

    <main style="flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <div id="play" style="position: relative; aspect-ratio: 16 / 9; min-height: 440px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 16px; background: '''+STRIPE+'''; display: flex; align-items: center; justify-content: center; padding: 16px">

        <div class="t-pop" style="position: relative; max-width: 100%; max-height: 100%; display: flex; justify-content: center">
        <input class="t-pr" type="checkbox" id="pop-share" aria-label="Show the share view">
        <form class="t-pop-record" aria-label="Register your record" style="position: relative; width: 540px; max-width: 100%; max-height: 100%; overflow-y: auto; box-sizing: border-box; background: var(--paper); border: 2px solid var(--ink); border-radius: 20px; box-shadow: 8px 8px 0 var(--ink); padding: 26px 28px; display: flex; flex-direction: column; gap: 14px">
          <button type="button" aria-label="Close" style="position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; padding: 0; border: 2px solid var(--ink); border-radius: 50%; background: var(--paper); color: var(--ink); display: flex; align-items: center; justify-content: center; cursor: pointer">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
          <div><span class="t-display" style="display: inline-block; padding: 6px 14px 8px; background: var(--lime); border: 2px solid var(--ink); border-radius: 10px; font-size: 18px; line-height: 1; transform: rotate(-3deg)">New record</span></div>
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px">
            <span class="t-display" style="font-size: 42px; line-height: 1; font-variant-numeric: tabular-nums">215,800</span>
            <span style="font-size: 14px; color: var(--muted); text-align: right">Beats <b style="color: var(--ink)">PHT</b>'s 212,300 by 3,500</span>
          </div>
          <div style="display: flex; gap: 14px; align-items: flex-start">
            <label data-ini-guest style="flex: 0 0 112px; display: none; flex-direction: column; gap: 5px; font-size: 14px; font-weight: 700">Initials
              <input class="t-input" data-record-initials type="text" maxlength="3" placeholder="AAA" aria-describedby="hint-initials" style="width: 100%; height: 40px; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase">
              <span id="hint-initials" style="font-size: 12px; font-weight: 400; color: var(--muted)">3 letters or numbers</span>
            </label>
            <div data-ini-member style="flex: 0 0 112px; display: flex; flex-direction: column; gap: 5px; font-size: 14px; font-weight: 700">Initials
              <span style="height: 40px; display: flex; align-items: center; gap: 8px">'''+nat('HJK',' width: 26px; height: 18px; border-radius: 3px')+'''<span class="t-display" data-acct-ini style="font-size: 28px; line-height: 1; letter-spacing: 0.06em">HJK</span></span>
              <a href="account.html" target="_blank" rel="noopener" class="t-link" style="align-self: flex-start; font-size: 12px; font-weight: 600">Change</a>
            </div>
            <label style="flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 5px; font-size: 14px; font-weight: 700">Message
              <input class="t-input" type="text" maxlength="20" placeholder="Say something to the next challenger" aria-describedby="hint-message" style="width: 100%; height: 40px">
              <span id="hint-message" style="font-size: 12px; font-weight: 400; color: var(--muted)">Up to 20 characters. You can leave it empty.</span>
            </label>
          </div>
          <p style="margin: 0; font-size: 13px; line-height: 1.5; color: var(--muted)">Your initials and message stay at the top of this game until someone beats your score. After you register, you can share your rank card.</p>
          <p style="margin: 0; padding-top: 10px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted)">Try again plays a short video ad (15 to 30 seconds) before the next run. Your first run of each game has no ad.</p>
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px">
            <button type="button" class="t-btn t-btn-paper" style="height: 40px; padding: 0 14px; font-size: 14px">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/></svg>
              Try again
              <span style="padding: 1px 6px; border: 1.5px solid var(--ink); border-radius: 6px; font-size: 11px; font-weight: 700">Ad</span>
            </button>
            <span style="flex-grow: 1"></span>
            <label for="pop-share" role="button" tabindex="0" class="t-btn t-btn-paper" style="height: 40px; padding: 0 14px; font-size: 14px">Share my rank</label>
            <button type="button" data-register class="t-btn t-btn-ink" style="height: 40px; padding: 0 14px; font-size: 14px">Register</button>
          </div>
        </form>
        '''+share_panel('none','; box-shadow: 8px 8px 0 var(--ink)','  <label for="pop-share" role="button" tabindex="0" aria-label="Close share and go back to your record" style="position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 50%; background: var(--paper); display: flex; align-items: center; justify-content: center; cursor: pointer">'+XICON+'</label>')+'''        </div>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start; margin-top: 20px">
      <div style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
      <div style="display: flex; flex-wrap: wrap; gap: 24px 40px">
        <section style="flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
          <div>
            <h2 class="t-display" style="margin: 0 0 8px; font-size: 20px; line-height: 1.2">About the game</h2>
            <p style="margin: 0; line-height: 1.7; color: var(--muted)">Rotate and move the falling blocks to stack them. Fill a horizontal line with no gaps and it clears for points. The next three blocks are shown in advance, and the game ends when the stack reaches the top of the screen.</p>
          </div>
          <div>
            <h3 style="margin: 0 0 8px; font-size: 15px; font-weight: 700">Scoring</h3>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 96px; row-gap: 4px; line-height: 1.7">
'''+sc_html+'''            </div>
          </div>
        </section>
        <section style="flex: 1 1 260px; min-width: 0">
          <h2 class="t-display" style="margin: 0 0 12px; font-size: 20px; line-height: 1.2">Controls</h2>
          <div style="display: grid; grid-template-columns: 96px minmax(0, 1fr); row-gap: 8px; align-items: center; line-height: 1.5">
'''+ctrl_html+'''          </div>
          <p style="margin: 12px 0 0; font-size: 12px; color: var(--muted)">Restart and sound settings are in the in-game menu. Hold can be used once per block.</p>
        </section>
      </div>
      <h2 class="t-display" style="margin: 16px 0 0; padding-top: 24px; border-top: 2px solid var(--ink); font-size: 20px; line-height: 1.2">Similar games</h2>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 18px">
        <sc-for list="{{similar}}" as="g" hint-placeholder-count="3">
'''+game_card()+'''        </sc-for>
      </div>
      </div>
        '''+AD%'flex: 1 1 300px; max-width: 300px; height: 250px; '+'''
      </div>
    </main>

  </div>

'''+FOOTER+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    const dots = '''+DOTS+''';
    const ranks = [
      { rank: 1, champ: 'PHT', ago: '2 h', msg: '선영아 사랑해', score: '212,300' },
      { rank: 2, champ: 'KJW', ago: '3 min', msg: '한 줄 차이로 졌다 곧 다시 온다', score: '209,750' },
      { rank: 3, champ: 'YUN', ago: '5 h', msg: '내일 점심시간에 다시 도전한다', score: '198,400' },
      { rank: 4, champ: 'AAA', ago: '1 d', msg: '4줄 지우기만 노리는 사람', score: '191,120' },
      { rank: 5, champ: 'SSH', ago: '1 d', msg: '레벨 12의 벽은 생각보다 높았다', score: '186,060' },
      { rank: 6, champ: 'LEE', ago: '2 d', msg: '회의 시작 5분 전에 세운 기록', score: '181,480' }
    ];
    const similar = [
      { game: 'Number Merge', genre: 'Puzzle', champ: 'YUN', score: '65,536' },
      { game: 'Minesweeper', genre: 'Puzzle', champ: 'SSH', score: '9,870' },
      { game: 'Solitaire', genre: 'Card & Board', champ: 'LEE', score: '7,440' }
    ];
    return {
      top: ranks.slice(1, 6),
      similar: similar.map((g) => Object.assign({}, g, { dot: dots[g.genre], open: false, claimed: true }))
    };
  }
}
''')
# the game page shows an empty game area; the game-over popup gets its own board
_i=GAME.index('      <div id="play"'); _j=GAME.index('\n\n      <div style="display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start; margin-top: 20px">')
PLAY=GAME[_i:_j]
assert PLAY.count('<div class="t-pop" style=')==1
GAME=GAME.replace('<div class="t-pop" style=','<div class="t-pop" hidden style=',1)
open(os.path.join(P,'Game.dc.html'),'w',encoding='utf-8').write(GAME)
GAMEOVER=head('Game over: record popup')+'<div class="ttt t-share" data-sns="facebook" data-theme="light" style="width: 1032px; background: var(--page); color: var(--ink); font-family: var(--font-ui); font-size: 14px; line-height: 1.45">\n'+PLAY+'\n'+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',1032,581)
open(os.path.join(P,'GameOver.dc.html'),'w',encoding='utf-8').write(GAMEOVER)

# ================= HALL OF FAME =================
old=open(os.path.join(P,'HallOfFame.dc.html'),encoding='utf-8').read()
a=old.index('    const r = (rank, champ'); b=old.index("    const genres = [") if "    const genres = [" in old else old.index("    // countries:")
GAMES_JS=old[a:b]
assert GAMES_JS.count("game: '")==17
GAMES_JS=GAMES_JS.replace("weight: rank === 1 ? '700' : '400'","chipBg: rank === 1 ? '#ffd23f' : 'transparent', chipLine: rank === 1 ? '#17142b' : 'transparent'")
BG='34px 20px 38px 60px minmax(0, 1fr)'
# ---- world map for Hall of Fame, By country ----
_WM=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'world-map.json'),encoding='utf-8'))
MAP_DEMO=['np','ch','qa']  # Nepal (not a rectangle), Switzerland (square), Qatar (11:28): examples of flags in the same 4:3 frame
MAP_CC=sorted(set(v for v in CC.values()))+MAP_DEMO
import base64 as _b64
MAP_IMG={c:'url("data:image/svg+xml;base64,%s")'%_b64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','web','flags',c+'.svg'),'rb').read()).decode() for c in MAP_CC}
MAP_PINS={c:_WM['pins'][c.upper()] for c in MAP_CC if c.upper() in _WM['pins']}
def _map_svg():
    land=''.join(_WM['shapes'].values())+_WM['other']
    return ('<svg aria-hidden="true" viewBox="0 0 %d %d" preserveAspectRatio="none" style="display: block; width: 100%%; height: 100%%">'
            '<g style="stroke-width: {{mapStroke}}; stroke-linejoin: round"><path d="%s" style="fill: var(--paper); stroke: #b9b4cc"/></g></svg>')%(_WM['W'],_WM['H'],land)
ZBTN='<button type="button" aria-label="%s" on-click="{{%s}}" style="width: 36px; height: 36px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); display: flex; align-items: center; justify-content: center; cursor: pointer; opacity: {{%s}}; box-shadow: 2px 2px 0 var(--ink)">%s</button>'
MAP_SECTION='''<section aria-label="World map" style="grid-column: 1 / 3; grid-row: 1; border: 2px solid var(--ink); border-radius: 16px; overflow: hidden; background: var(--paper)">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 28px; padding: 0 16px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page); border-bottom: 1px solid var(--line)">
            <h2 style="margin: 0; font-size: 12px; font-weight: 600">World map</h2>
            <span>Scroll or pinch to zoom, drag to move</span>
          </div>
          <div style="position: relative; isolation: isolate; aspect-ratio: 2 / 1; overflow: hidden; overflow: clip; background: #dff4f7; cursor: grab; touch-action: none">
            <div style="position: absolute; inset: 0; transform-origin: 0 0; transform: {{mapTf}}; transition: transform .35s cubic-bezier(.3,.7,.2,1)">'''+_map_svg()+'''</div>
            <sc-for list="{{pins}}" as="p" hint-placeholder-count="6">
              <sc-if value="{{p.show}}" hint-placeholder-val="{{true}}">
              <button type="button" aria-label="{{p.label}}" aria-expanded="{{p.open}}" on-click="{{p.pick}}" style="position: absolute; left: {{p.left}}; top: {{p.top}}; z-index: {{p.z}}; transform: translate(-50%, -100%); padding: 0; border: 0; background: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; transition: left .35s cubic-bezier(.3,.7,.2,1), top .35s cubic-bezier(.3,.7,.2,1)">
                <span style="position: relative; display: block">
                  <span class="t-nat" style="display: block; width: 24px; height: 18px; border-radius: 2px; background: #fff {{p.img}} center / 100% 100% no-repeat; box-shadow: 0 0 0 {{p.lineW}} {{p.line}}"></span>
                  <sc-if value="{{p.badge}}" hint-placeholder-val="{{true}}"><span style="position: absolute; top: -9px; right: -12px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--pink); color: var(--ink); font-size: 11px; font-weight: 800; line-height: 15px; text-align: center">{{p.thrones}}</span></sc-if>
                </span>
                <svg aria-hidden="true" width="10" height="6" viewBox="0 0 10 6" style="display: block; margin-top: {{p.tipGap}}"><path d="M0 0h10L5 6z" style="fill: {{p.line}}"/></svg>
              </button>
              </sc-if>
            </sc-for>
            <sc-if value="{{pop.on}}" hint-placeholder-val="{{true}}">
            <div role="dialog" aria-label="{{pop.name}}, best in each game" style="position: absolute; left: {{pop.left}}; top: {{pop.top}}; z-index: 1000; transform: {{pop.tf}}; width: 400px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 16px; overflow: hidden; background: var(--paper); box-shadow: 4px 4px 0 var(--ink); cursor: default">
              <div style="display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 8px 0 14px; border-bottom: 1px solid var(--line)">
                <span class="t-nat" aria-hidden="true" style="width: 20px; height: 15px; background: #fff {{pop.img}} center / 100% 100% no-repeat"></span>
                <span style="font-size: 14px; font-weight: 800">{{pop.name}}</span>
                <span style="flex-grow: 1; font-size: 12px; color: var(--muted)">{{pop.thrones}}</span>
                <button type="button" aria-label="Close" on-click="{{pop.close}}" style="width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: none; display: flex; align-items: center; justify-content: center; cursor: pointer"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="#17142b" stroke-width="2.2" stroke-linecap="round"/></svg></button>
              </div>
              <div style="display: grid; grid-template-columns: minmax(0, 1fr) 44px 40px 64px minmax(0, 1fr); column-gap: 8px; align-items: center; height: 28px; padding: 0 14px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page); border-bottom: 1px solid var(--line)">
                <span>Game</span><span>World</span><span>Name</span><span style="text-align: right">Score</span><span style="padding-left: 6px">Message</span>
              </div>
              <div style="max-height: {{pop.rowsMax}}; overflow-y: auto">
                <sc-for list="{{pop.best}}" as="r" hint-placeholder-count="5">
                  <a href="Game.dc.html" class="t-row" style="display: grid; grid-template-columns: minmax(0, 1fr) 44px 40px 64px minmax(0, 1fr); column-gap: 8px; align-items: center; height: 34px; padding: 0 14px; border-bottom: 1px solid var(--line); font-size: 13px">
                    <span style="font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{r.game}}</span>
                    <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 700; font-size: 12px; background: {{r.chipBg}}; border: 1.5px solid {{r.chipLine}}">#{{r.rank}}</span></span>
                    <span style="font-weight: 800; letter-spacing: 0.04em">{{r.champ}}</span>
                    <span style="text-align: right; font-weight: 600; font-variant-numeric: tabular-nums">{{r.score}}</span>
                    <span style="padding-left: 6px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{r.msg}}</span>
                  </a>
                </sc-for>
              </div>
            </div>
            </sc-if>
            <div style="position: absolute; z-index: 1001; left: 12px; bottom: 12px; display: flex; flex-direction: column; gap: 6px">
              '''+ZBTN%('Zoom in','zoomIn','canIn','<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="#17142b" stroke-width="2.4" stroke-linecap="round"/></svg>')+'''
              '''+ZBTN%('Zoom out','zoomOut','canOut','<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" stroke="#17142b" stroke-width="2.4" stroke-linecap="round"/></svg>')+'''
              '''+ZBTN%('Show the whole world','zoomFit','canOut','<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="#17142b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>')+'''
            </div>
            <span style="position: absolute; z-index: 1001; left: 58px; bottom: 12px; height: 24px; padding: 0 10px; display: inline-flex; align-items: center; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--paper); font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums">{{zoomLabel}}</span>
          </div>
          <p style="margin: 0; padding: 12px 16px; font-size: 12px; line-height: 1.5; color: var(--muted)">The number on a flag is that country's thrones. Flags stay on their country, so zoom in where they overlap. Pick a flag or a country below to see its best in each game.</p>
        </section>
        '''

HOF=head('TagTheTop Hall of Fame',bundle=True)+ROOT_OPEN+'\n'+header('hof')+'\n'+hero('Live records', LIVE_LEFT(BTN('t-btn-ink','Game.dc.html','Take the throne')).replace('<h1 ','<h2 ').replace('</h1>','</h2>'), live_panel(NEWROW('Main.dc.html'))).replace(' id="hall"','')+'''
  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">

    <main style="flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 24px; border-bottom: 2px solid var(--ink)">
        <div class="t-tabs" role="tablist" aria-label="Hall of Fame views"><sc-for list="{{tabs}}" as="t" hint-placeholder-count="2"><button type="button" role="tab" class="t-tab" aria-selected="{{t.sel}}" on-click="{{t.pick}}">{{t.label}}<sc-if value="{{t.hasCount}}" hint-placeholder-val="{{true}}"><span class="t-tabn">{{t.count}}</span></sc-if></button></sc-for></div>
        <sc-if value="{{byGame}}" hint-placeholder-val="{{true}}">
          <label style="display: flex; align-items: center; gap: 8px; width: 260px; height: 38px; margin-bottom: 8px; padding: 0 12px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper)">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <input type="search" aria-label="Find a game" placeholder="Find a game" value="{{q}}" on-input="{{setQ}}" style="flex: 1 1 0; min-width: 0; border: 0; background: transparent; font: inherit; font-size: 14px; color: var(--ink)">
          </label>
        </sc-if>
      </div>

      <sc-if value="{{byGame}}" hint-placeholder-val="{{true}}">
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 18px; margin-top: 8px">
        '''+AD%'grid-column: 3; grid-row: 1; min-height: 250px; '+'''
        <sc-for list="{{boards}}" as="b" hint-placeholder-count="8">
          <section style="border: 2px solid var(--ink); border-radius: 16px; overflow: hidden; background: var(--paper); display: flex; flex-direction: column; min-width: 0">
            <a href="Game.dc.html" style="display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-bottom: 2px solid var(--ink)">
              <span aria-hidden="true" style="width: 44px; height: 26px; flex-shrink: 0; border: 1.5px solid var(--ink); border-radius: 6px; box-sizing: border-box; background: repeating-linear-gradient(45deg, #efecf9 0 6px, #e4e0f3 6px 12px)"></span>
              <span style="font-size: 15px; font-weight: 700; flex-grow: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{b.game}}</span>
              <span style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 3px; background: {{b.dot}}; border: 1.5px solid var(--ink); box-sizing: border-box"></span>{{b.genre}}</span>
            </a>
            <sc-if value="{{b.open}}" hint-placeholder-val="{{false}}">
              <a href="Game.dc.html" style="flex-grow: 1; min-height: 170px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; font-size: 13px">
                <span style="color: var(--muted)">No champion yet</span>
                <span style="height: 26px; padding: 0 12px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--lime); border: 1.5px solid var(--ink); font-size: 13px; font-weight: 700">Be the first</span>
              </a>
            </sc-if>
            <sc-if value="{{b.claimed}}" hint-placeholder-val="{{true}}">
              <sc-for list="{{b.top}}" as="r" hint-placeholder-count="5">
                <div style="display: grid; grid-template-columns: '''+BG+'''; column-gap: 8px; align-items: center; height: 34px; padding: 0 14px; border-bottom: 1px solid var(--line); font-size: 13px">
                  <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; box-sizing: border-box; border-radius: 999px; font-weight: 700; font-size: 12px; background: {{r.chipBg}}; border: 1.5px solid {{r.chipLine}}">{{r.rank}}</span></span>
                  '''+NAT_T('r.champ')+'''
                  <span style="font-weight: 800; letter-spacing: 0.04em">{{r.champ}}</span>
                  <span style="text-align: right; font-weight: 600; font-variant-numeric: tabular-nums">{{r.score}}</span>
                  <span style="padding-left: 4px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{r.msg}}</span>
                </div>
              </sc-for>
            </sc-if>
            <a href="Game.dc.html" style="margin-top: auto; height: 40px; padding: 0 14px; display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--muted); background: var(--page)">
              <span>{{b.players}}</span>
              <span class="t-link" style="color: var(--ink)">Full ranking</span>
            </a>
          </section>
        </sc-for>
        <sc-if value="{{noMatch}}" hint-placeholder-val="{{false}}">
          <p style="grid-column: 1 / 3; margin: 0; padding: 24px 0; font-size: 14px; color: var(--muted)">No game matches “{{q}}”.</p>
        </sc-if>
      </div>
      </sc-if>

      <sc-if value="{{byCountry}}" hint-placeholder-val="{{false}}">
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 18px; margin-top: 8px; align-items: start">
        '''+MAP_SECTION+AD%'grid-column: 3; grid-row: 1; min-height: 250px; '+'''
        <section aria-label="Countries" style="grid-column: 1 / 3; grid-row: 2; border: 2px solid var(--ink); border-radius: 16px; overflow: hidden; background: var(--paper)">
          <div style="display: grid; grid-template-columns: 36px minmax(0, 1fr) 70px 70px 70px; column-gap: 12px; align-items: center; height: 28px; padding: 0 16px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page); border-bottom: 1px solid var(--line)">
            <span>#</span><span>Country</span><span style="text-align: right">Thrones</span><span style="text-align: right">Top 5 spots</span><span style="text-align: right">Players</span>
          </div>
          <sc-for list="{{countries}}" as="c" hint-placeholder-count="6">
            <button type="button" class="t-row" aria-label="{{c.name}} on the map" on-click="{{c.pick}}" style="width: 100%; display: grid; grid-template-columns: 36px minmax(0, 1fr) 70px 70px 70px; column-gap: 12px; align-items: center; height: 38px; padding: 0 16px; border: 0; border-bottom: 1px solid var(--line); background: var(--paper); font: inherit; font-size: 13px; color: var(--ink); text-align: left; cursor: pointer">
              <span><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; box-sizing: border-box; border-radius: 999px; font-weight: 800; font-size: 12px; background: {{c.chipBg}}; border: 1.5px solid {{c.chipLine}}">{{c.place}}</span></span>
              <span style="display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 700"><span class="t-nat" aria-hidden="true" style="width: 20px; height: 15px; background: #fff {{c.img}} center / 100% 100% no-repeat"></span><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{c.name}}</span><sc-if value="{{c.mine}}" hint-placeholder-val="{{false}}"><span style="flex-shrink: 0; height: 20px; padding: 0 8px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 11px; font-weight: 700">You're here</span></sc-if></span>
              <span style="text-align: right; font-weight: 800; font-variant-numeric: tabular-nums">{{c.thrones}}</span>
              <span style="text-align: right; font-weight: 600; font-variant-numeric: tabular-nums">{{c.spots}}</span>
              <span style="text-align: right; color: var(--muted); font-variant-numeric: tabular-nums">{{c.players}}</span>
            </button>
          </sc-for>
          <p style="margin: 0; padding: 12px 16px; font-size: 12px; line-height: 1.5; color: var(--muted)">A throne is a game where a player from that country holds #1. Ties go to more top 5 spots. Players who hide their country are left out.</p>
        </section>

      </div>
      </sc-if>
    </main>

  </div>

'''+FOOTER+TAIL+script('''class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { tab: START_TAB, q: '', sel: 'kr', pop: 'np', mk: 1, mcx: 500, mcy: 250 };
  }
  renderVals() {
    const dots = '''+DOTS+''';
'''+GAMES_JS+'''    // countries: who holds which places. Hidden players are left out.
    const cc = '''+json.dumps({k:('' if k in HIDE else v) for k,v in CC.items()})+''';
    const names = '''+json.dumps(CNAME)+''';
    const here = 'kr';
    const byCc = {};
    games.forEach((g) => g.top.forEach((r) => {
      const c = cc[r.champ]; if (!c) return;
      const o = byCc[c] || (byCc[c] = { cc: c, name: names[c], thrones: 0, spots: 0, who: {}, best: {} });
      if (r.rank === 1) o.thrones += 1;
      o.spots += 1; o.who[r.champ] = 1;
      if (!o.best[g.game] || o.best[g.game].rank > r.rank) o.best[g.game] = Object.assign({ game: g.game }, r, { chipBg: r.rank === 1 ? '#ffd23f' : 'var(--page)', chipLine: r.rank === 1 ? '#17142b' : 'var(--line)' });
    }));
    // three more countries, only to show flags of other shapes and ratios on the map
    const IMG = '''+json.dumps(MAP_IMG)+''';
    [['np', 'Nepal', 'Snake', 'RAM', '4,610', 'next time'], ['ch', 'Switzerland', 'Tile Match', 'LUC', '36,200', 'pas mal'], ['qa', 'Qatar', 'Jump Runner', 'ALI', '17,900', 'yalla']].forEach((d) => {
      byCc[d[0]] = { cc: d[0], name: d[1], thrones: 0, spots: 1, who: { [d[3]]: 1 }, best: { [d[2]]: { game: d[2], rank: 2, champ: d[3], score: d[4], msg: d[5], chipBg: 'var(--page)', chipLine: 'var(--line)' } } };
    });
    const ranked = Object.values(byCc).sort((a, b) => b.thrones - a.thrones || b.spots - a.spots);
    const sel = byCc[this.state.sel] || ranked[0];
    const countries = ranked.map((o, i) => ({
      cc: o.cc, img: IMG[o.cc], name: o.name, thrones: o.thrones, spots: o.spots, players: Object.keys(o.who).length * 37 + 11,
      place: i + 1, chipBg: i === 0 ? '#ffd23f' : 'transparent', chipLine: i === 0 ? '#17142b' : 'transparent',
      mine: o.cc === here, picked: o.cc === sel.cc ? 'true' : 'false',
      bg: o.cc === sel.cc ? 'var(--mint)' : 'var(--paper)',
      pick: () => this.setState(Object.assign({ pop: o.cc }, PINS[o.cc] ? focusOn(PINS[o.cc]) : {}))
    }));
    // map: zoom mk with the point (mcx, mcy) in the middle, kept inside the map's edges
    const PINS = '''+json.dumps(MAP_PINS)+''', MW = 1000, MH = 500;
    const mk = this.state.mk, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const ox = cl(0.5 - this.state.mcx / MW * mk, 1 - mk, 0), oy = cl(0.5 - this.state.mcy / MH * mk, 1 - mk, 0);
    // the board's map is about 680 by 340 and the popup 400 wide, always the same size beside its flag;
    // with no room there, the map moves (at least 2x) so the flag sits a quarter in from its side
    const VW = 680, VH = 340, PW = 400;
    const roomAt = (sx) => sx * VW + 22 + PW <= VW - 8 || sx * VW - 22 - PW >= 8;
    const focusOn = (at) => { const nk = Math.max(mk, 2), u = at[0] / MW, v = at[1] / MH, fx = (u < 0.5 ? 0.25 : 0.75) - u * nk; return { mk: nk, mcx: (0.5 - fx) * MW / nk, mcy: v * MH }; };
    const pins = ranked.filter((o) => PINS[o.cc]).map((o) => {
      const sx = PINS[o.cc][0] / MW * mk + ox, sy = PINS[o.cc][1] / MH * mk + oy;
      return { cc: o.cc, thrones: o.thrones, badge: o.thrones > 0, label: o.name + ', ' + o.thrones + (o.thrones === 1 ? ' throne' : ' thrones'),
        left: (sx * 100).toFixed(2) + '%', top: (sy * 100).toFixed(2) + '%', show: sx > 0 && sx < 1 && sy > 0.06 && sy < 1,
        z: o.cc === this.state.pop ? 999 : Math.round(sy * 500), open: o.cc === this.state.pop ? 'true' : 'false',
        line: o.cc === this.state.pop ? '#b100ff' : 'var(--ink)', img: IMG[o.cc],
        lineW: o.cc === this.state.pop ? '3px' : '1.5px', tipGap: o.cc === this.state.pop ? '3px' : '1px',
        pick: () => this.setState(this.state.pop === o.cc ? { pop: null } : Object.assign({ pop: o.cc }, roomAt(sx) ? {} : focusOn(PINS[o.cc]))) };
    });
    // the popup sits beside its flag, on the side with more room
    const po = this.state.pop && byCc[this.state.pop];
    let pop = { on: false };
    if (po && PINS[po.cc]) {
      const sx = PINS[po.cc][0] / MW * mk + ox, sy = PINS[po.cc][1] / MH * mk + oy;
      const px = sx * VW, py = sy * VH, rows = Object.keys(po.best).length, rowsMax = 170, ph = 80 + Math.min(170, rows * 34);
      let L = px + 22 + PW <= VW - 8 ? px + 22 : px - 22 - PW, T = py - 36;
      L = cl(L, 8, VW - PW - 8); T = cl(T, 8, Math.max(8, VH - ph - 8));
      const lay = { left: (L / VW * 100).toFixed(2) + '%', top: (T / VH * 100).toFixed(2) + '%', rowsMax: rowsMax + 'px' };
      if (sx > 0 && sx < 1 && sy > 0 && sy < 1) pop = {
        on: true, cc: po.cc, img: IMG[po.cc], name: po.name, thrones: po.thrones + (po.thrones === 1 ? ' throne' : ' thrones'),
        left: lay.left, top: lay.top, tf: 'none', rowsMax: lay.rowsMax,
        best: Object.values(po.best).sort((a, b) => a.rank - b.rank),
        close: () => this.setState({ pop: null }) };
    }
    const at = PINS[sel.cc] || [MW / 2, MH / 2];
    const best = Object.values(sel.best).sort((a, b) => a.rank - b.rank);
    const q = this.state.q.trim().toLowerCase();
    const list = q ? games.filter((x) => x.game.toLowerCase().indexOf(q) !== -1) : games;
    const tab = this.state.tab;
'''+LIVE_JS+'''    return {
      tabs: [['By game', games.length], ['By country', ranked.length]].map((t, i) => ({ label: t[0], count: t[1], hasCount: true, sel: i === this.state.tab ? 'true' : 'false', pick: () => this.setState({ tab: i }) })),
      tab: tab,
      setTab: (i) => this.setState({ tab: i }),
      byGame: tab === 0, byCountry: tab === 1,
      q: this.state.q,
      setQ: (e) => this.setState({ q: e && e.target ? e.target.value : '' }),
      noMatch: !!q && !list.length,
      boards: list.map((x) => Object.assign({}, x, { dot: dots[x.genre], open: !!x.open, claimed: !x.open })),
      countries: countries,
      pins: pins, pop: pop, mapStroke: (0.7 / mk).toFixed(3),
      mapTf: 'translate(' + (ox * 100).toFixed(3) + '%, ' + (oy * 100).toFixed(3) + '%) scale(' + mk + ')',
      zoomLabel: mk + '×', canIn: mk < 8 ? 1 : 0.4, canOut: mk > 1 ? 1 : 0.4,
      zoomIn: () => this.setState({ mk: Math.min(8, mk * 2), mcx: mk === 1 ? at[0] : this.state.mcx, mcy: mk === 1 ? at[1] : this.state.mcy }),
      zoomOut: () => this.setState({ mk: Math.max(1, mk / 2) }),
      zoomFit: () => this.setState({ mk: 1, mcx: MW / 2, mcy: MH / 2 }),
      sel: { cc: sel.cc, name: sel.name, games: best.length + (best.length === 1 ? ' game' : ' games'), best: best },
      live: live
    };
  }
}
''')
open(os.path.join(P,'HallOfFame.dc.html'),'w',encoding='utf-8').write(HOF.replace('START_TAB','0'))
open(os.path.join(P,'HallOfFameCountry.dc.html'),'w',encoding='utf-8').write(HOF.replace('START_TAB','1').replace('<title>TagTheTop Hall of Fame</title>','<title>TagTheTop Hall of Fame: by country</title>'))

# ================= SHARE BOARDS =================
SHARE=head('Share your rank')+'<div class="ttt t-share" data-theme="light" style="width: 760px; font-family: var(--font-ui)">\n'+share_panel('flex','','  <span aria-hidden="true" style="position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 50%; background: var(--paper); display: flex; align-items: center; justify-content: center">'+XICON+'</span>')+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',760,483)
open(os.path.join(P,'ShareFlow.dc.html'),'w',encoding='utf-8').write(SHARE)
import re as _re
def state(fname,sfx,on):
    h=_re.sub(r'(id|for)="((?:pv|tp|buy|own)-\d|sns-pick)"',lambda m:'%s="%s-%s"'%(m.group(1),m.group(2),sfx),SHARE)
    h=h.replace('name="pv"','name="pv-%s"'%sfx).replace('name="tp"','name="tp-%s"'%sfx)
    h=h.replace('id="tp-1-%s" aria-label="Classic template, free" checked>'%sfx,'id="tp-1-%s" aria-label="Classic template, free">'%sfx)
    for k in on:
        n=h.count('id="%s-%s" '%(k,sfx)); assert n==1,(k,n)
        h=_re.sub(r'(id="%s-%s" aria-label="[^"]*")>'%(k,sfx),r'\1 checked>',h)
    h=h.replace('<div class="ttt t-share" data-theme="light" style="width: 760px;','<div class="ttt t-share" data-sns="facebook" data-theme="light" style="width: 760px;')
    open(os.path.join(P,fname+'.dc.html'),'w',encoding='utf-8').write(h)
state('ShareTpl1','s1',['tp-2'])
state('ShareTpl2','s2',['tp-2','buy-2'])
state('ShareTpl3','s3',['tp-2','buy-2','own-2'])
CARD_ONLY=CARD.replace('          <div class="t-pslide">','').replace('</div></div>\n','</div>\n')
for fname,sns,w,h,label in [('ShareFacebook','facebook',480,252,'Facebook rank card'),('ShareX','x',480,270,'X rank card'),('ShareInstagram','instagram',360,360,'Instagram rank card'),('ShareTikTok','tiktok',360,640,'TikTok rank card')]:
    page=head(label)+'<div class="ttt t-share" data-sns="%s" data-theme="light" style="width: %dpx; height: %dpx; overflow: hidden; display: flex; align-items: center; justify-content: center; font-family: var(--font-ui); line-height: 1.45">\n'%(sns,w,h)+CARD_ONLY+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',w,h)
    open(os.path.join(P,fname+'.dc.html'),'w',encoding='utf-8').write(page)
AUTH_H={'method':591,'code':400,'profile':419,'done':363,'find':376,'sent':381,'login':576}
# ================= SIGN UP =================
AX='<button type="button" class="t-x" data-auth-close aria-label="Close">'+XICON.replace('stroke="#17142b"','stroke="currentColor"')+'</button>'
TICK='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
PROTO='<p style="font-size: 12px; color: var(--muted)">This is a prototype. No real account is created.</p>'
AUTH_STEPS={
'method':'''<section class="t-auth-box" data-step="method" role="dialog" aria-modal="true" aria-labelledby="auth-h-method">
  '''+AX+'''
  <div class="t-note" data-auth-record>Your 215,800 in Block Stack needs an account to go on the board.</div>
  <h2 id="auth-h-method" class="t-display" data-auth-title>Create your account</h2>
  <p data-auth-lead>Your records stay on the board for good, and we tell you when someone beats you.</p>
  <button type="button" class="t-btn t-btn-paper t-wide" data-auth-provider="Google"><span data-auth-label>Continue with Google</span><span class="t-last" data-auth-last hidden>Last used</span></button>
  <button type="button" class="t-btn t-btn-paper t-wide" data-auth-provider="Apple"><span data-auth-label>Continue with Apple</span><span class="t-last" data-auth-last hidden>Last used</span></button>
  <div class="t-or">or</div>
  <form data-auth-email novalidate>
    <label class="t-field">Email
      <input class="t-input" type="email" name="email" autocomplete="email" placeholder="you@example.com">
    </label>
    <div class="t-err" role="alert"></div>
    <button type="submit" class="t-btn t-btn-ink t-wide" data-auth-provider-email><span>Continue with email</span><span class="t-last" data-auth-last hidden>Last used</span></button>
  </form>
  <p style="font-size: 13px"><span data-auth-switch-text>Already have an account?</span> <a href="#login" data-auth-switch>Log in</a></p>
  <p style="font-size: 13px" data-auth-trouble hidden><a href="#find" data-auth-find>Can't log in? Find your account</a></p>
  '''+PROTO+'''
</section>
''',
'code':'''<section class="t-auth-box" data-step="code" role="dialog" aria-modal="true" aria-labelledby="auth-h-code">
  '''+AX+'''
  <h2 id="auth-h-code" class="t-display">Check your email</h2>
  <p>We sent a 6-digit code to <b data-auth-email-show>you@example.com</b>. It works for 10 minutes.</p>
  <form data-auth-code novalidate>
    <label class="t-field">Code
      <input class="t-input" type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="font-weight: 800; letter-spacing: 0.3em">
    </label>
    <div class="t-err" role="alert"></div>
    <button type="submit" class="t-btn t-btn-ink t-wide">Verify</button>
  </form>
  <p style="font-size: 13px">Didn't get it? <button type="button" class="t-textbtn" data-auth-resend style="text-decoration: underline; text-underline-offset: 3px">Send a new code</button> <span data-auth-resend-note role="status" style="color: var(--muted)"></span></p>
  <p style="font-size: 13px"><a href="#signup" data-auth-back>Use a different email</a></p>
  <p style="font-size: 12px; color: var(--muted)">This is a prototype. No email is sent, and any 6 digits work.</p>
</section>
''',
'profile':'''<section class="t-auth-box" data-step="profile" role="dialog" aria-modal="true" aria-labelledby="auth-h-profile">
  '''+AX+'''
  <div class="t-note" data-auth-new hidden>No account yet for this sign-in. Let's create one.</div>
  <h2 id="auth-h-profile" class="t-display">Pick your initials</h2>
  <p>These 3 characters are your name on every board. <span data-auth-with>Signing up with Google.</span></p>
  <form data-auth-profile novalidate>
    <label class="t-field">Initials
      <input class="t-input" type="text" name="initials" maxlength="3" placeholder="AAA" autocomplete="off" style="width: 112px; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase">
      <span class="t-hint">3 letters or numbers. You can change them later.</span>
    </label>
    <label class="t-check"><input type="checkbox" name="terms"><span>I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</span></label>
    <label class="t-check"><input type="checkbox" name="alerts"><span>Email me when someone beats my record.</span></label>
    <div class="t-err" role="alert"></div>
    <button type="submit" class="t-btn t-btn-ink t-wide">Create account</button>
  </form>
  '''+PROTO+'''
</section>
''',
'find':'''<section class="t-auth-box" data-step="find" role="dialog" aria-modal="true" aria-labelledby="auth-h-find">
  '''+AX+'''
  <h2 id="auth-h-find" class="t-display">Find your account</h2>
  <p>Enter an email you may have used: the one you signed up with, or the one on your Google or Apple account. We send a message that says how you signed up, with a link that logs you in.</p>
  <form data-auth-find-form novalidate>
    <label class="t-field">Email
      <input class="t-input" type="email" name="email" autocomplete="email" placeholder="you@example.com">
    </label>
    <div class="t-err" role="alert"></div>
    <button type="submit" class="t-btn t-btn-ink t-wide">Send the email</button>
  </form>
  <p style="font-size: 13px"><a href="#login" data-auth-to-login>Back to log in</a></p>
</section>
''',
'sent':'''<section class="t-auth-box" data-step="sent" role="dialog" aria-modal="true" aria-labelledby="auth-h-sent">
  '''+AX+'''
  <h2 id="auth-h-sent" class="t-display">Check your email</h2>
  <p>If an account uses <b data-auth-find-show>you@example.com</b>, a message is on its way. It says how you signed up and has a link that logs you in. The link works for 30 minutes.</p>
  <p style="font-size: 13px; color: var(--muted)">Nothing after a few minutes? Look in spam, or try another email you may have used.</p>
  <div style="padding: 10px 12px; border: 2px dashed var(--line); border-radius: 10px; font-size: 12px; color: var(--muted)">Prototype only, no email is sent. What the real service would do: <span data-auth-find-sim style="color: var(--ink); font-weight: 600">send nothing, because no account in this browser uses that email.</span></div>
  <div style="display: flex; flex-wrap: wrap; gap: 12px">
    <button type="button" class="t-btn t-btn-ink" data-auth-to-login style="height: 40px; padding: 0 16px; font-size: 14px">Back to log in</button>
    <button type="button" class="t-btn t-btn-paper" data-auth-find-again style="height: 40px; padding: 0 16px; font-size: 14px">Try another email</button>
  </div>
</section>
''',
'done':'''<section class="t-auth-box" data-step="done" role="dialog" aria-modal="true" aria-labelledby="auth-h-done">
  '''+AX+'''
  <div><span class="t-display" style="display: inline-block; padding: 6px 14px 8px; background: var(--lime); border: 2px solid var(--ink); border-radius: 10px; font-size: 18px; line-height: 1; transform: rotate(-3deg)">You're in</span></div>
  <h2 id="auth-h-done" class="t-display"><span data-auth-hello>Welcome</span>, <span data-auth-ini>HJK</span></h2>
  <div class="t-note" data-auth-already hidden style="background: var(--sun)">You already had an account with this sign-in, so we logged you in.</div>
  <div class="t-note" data-auth-record>215,800 is registered. You hold the Block Stack throne.</div>
  <ul class="t-perks">
    <li>'''+TICK+'''<span>Your records stay on the board for good.</span></li>
    <li>'''+TICK+'''<span>Your name shows in the rankings and the Hall of Fame.</span></li>
    <li data-alerts="on">'''+TICK+'''<span>We email you when someone beats your record.</span></li>
    <li data-alerts="off" hidden>'''+TICK+'''<span>Rank emails are off. You can turn them on in your account.</span></li>
  </ul>
  <button type="button" class="t-btn t-btn-ink t-wide" data-auth-finish>Back to my record</button>
</section>
'''}
_m=AUTH_STEPS['method']
AUTH_STEPS['login']=(_m.replace('<div class="t-note" data-auth-record>','<div class="t-note" data-auth-record hidden>').replace('>Create your account</h2>','>Log in</h2>')
  .replace('Your records stay on the board for good, and we tell you when someone beats you.','Welcome back. Use the same way you signed up.')
  .replace('<span data-auth-switch-text>Already have an account?</span> <a href="#login" data-auth-switch>Log in</a>','<span data-auth-switch-text>New here?</span> <a href="#signup" data-auth-switch>Sign up</a>')
  .replace('<p style="font-size: 13px" data-auth-trouble hidden>','<p style="font-size: 13px" data-auth-trouble>')
  .replace('<span data-auth-label>Continue with Google</span><span class="t-last" data-auth-last hidden>','<span data-auth-label>Continue with Google</span><span class="t-last" data-auth-last>'))
assert AUTH_STEPS['login'].count(' hidden>')==_m.count(' hidden>')-1
for key,fname,label in [('method','SignUp1','Sign up: choose how'),('code','SignUp2','Sign up: email code'),('profile','SignUp3','Sign up: initials and terms'),('done','SignUp4','Sign up: done'),('login','SignUp6','Log in'),('find','SignUp7','Find your account'),('sent','SignUp8','Find your account: email sent')]:
    page=head(label)+'<div class="ttt" data-theme="light" style="width: 456px; box-sizing: border-box; padding: 0 16px 16px 0; font-family: var(--font-ui)">\n'+AUTH_STEPS[key]+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',456,AUTH_H[key])
    open(os.path.join(P,fname+'.dc.html'),'w',encoding='utf-8').write(page)
HEAD_IN=header('').replace('<div class="t-guest" style','<div class="t-guest" hidden style').replace('<div class="t-user" hidden style','<div class="t-user" style')
assert HEAD_IN.count(' hidden ')==1
HEAD_IN=HEAD_IN.replace('<details class="t-menu">','<details class="t-menu" open>')
open(os.path.join(P,'SignUp5.dc.html'),'w',encoding='utf-8').write(head('Header after sign up')+'<div class="ttt" data-theme="light" style="width: 1200px; background: var(--page); color: var(--ink); font-family: var(--font-ui); font-size: 14px; line-height: 1.45; min-height: 264px">\n'+HEAD_IN+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',1200,264))
# ================= MY RECORDS + ACCOUNT =================
GDOT={'Arcade':'#ffd23f','Puzzle':'#2ee6d6','Action':'#ff3d8b','Card & Board':'#7b5cff'}
# game, genre, rank, score, message, now, last played, dropped lately
RECS=[('Block Stack','Puzzle',1,'215,800','이 점수 넘으면 커피 삼','On the throne for 12 min','Today',False),
      ('Snake','Arcade',4,'4,310','꼬리 조심','Dropped from #3. 180 points to win it back.','Yesterday',True),
      ('Word Hunt','Puzzle',10,'8,450','턱걸이','Hanging on at #10, 60 points ahead of #11','Dec 6',False),
      ('Bubble Shooter','Arcade',9,'39,800','색깔은 못 속여','Dropped from #8. 1,150 points to win it back.','Dec 5',True),
      ('Brick Breaker','Arcade',7,'201,400','','Holding #7 for 5 days','Dec 3',False),
      ('Number Merge','Puzzle',12,'16,384','다음엔 65536','4,096 points to the top 10','Dec 3',False),
      ('Maze Escape','Puzzle',14,'5,480','출구는 어디','Dropped from #9. 620 points to the top 10.','Dec 1',True),
      ('Solitaire','Card & Board',6,'5,900','점심시간의 왕','Holding #6 for 2 weeks','Nov 29',False),
      ('Jump Runner','Action',15,'9,640','','820 points to the top 10','Nov 27',False),
      ('Tile Match','Puzzle',18,'24,700','','2,300 points to the top 10','Nov 24',False),
      ('Fruit Slice','Action',22,'17,300','','4,100 points to the top 10','Nov 21',False),
      ('Minesweeper','Puzzle',26,'6,120','','1,900 points to the top 10','Nov 20',False),
      ('Space Dodger','Action',31,'11,200','','6,800 points to the top 10','Nov 16',False),
      ('Pixel Racer','Arcade',40,'9,100','','5,600 points to the top 10','Nov 14',False)]
PAGE_N=6
DOWN='<svg aria-label="Dropped lately" role="img" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#b3134f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'
def rec_row(i,g,genre,rank,score,msg,now,when,dropped):
    if rank==1: chip='background: var(--sun); border: 1.5px solid var(--ink)'
    elif rank<=10: chip='background: var(--paper); border: 1.5px solid var(--ink)'
    else: chip='background: transparent; border: 1.5px solid transparent; color: var(--muted)'
    m='<span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>'%msg if msg else '<span style="color: var(--muted)">No message</span>'
    return '''          <div class="t-rec t-row" data-rec data-game="%s" data-rank="%d" data-order="%d"%s%s style="min-height: 60px; border-top: 1px solid var(--line); font-size: 13px">
            <span style="display: flex; align-items: center; gap: 10px; min-width: 0"><span aria-hidden="true" style="flex-shrink: 0; width: 10px; height: 10px; border-radius: 50%%; background: %s; border: 1.5px solid var(--ink)"></span><span style="min-width: 0; display: flex; flex-direction: column"><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted)">%s%s</span></span></span>
            <span style="display: flex; align-items: center; gap: 4px"><span style="display: inline-flex; align-items: center; justify-content: center; min-width: 36px; height: 24px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 800; font-size: 12px; %s">#%d</span>%s</span>
            <span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span>
            %s
            <span style="padding: 8px 0; color: var(--muted); line-height: 1.4">%s</span>
            <a href="Game.dc.html" class="t-link" style="text-align: right; white-space: nowrap">Play again</a>
          </div>
'''%(g.lower(),rank,i,' data-dropped' if dropped else '',' hidden' if i>=PAGE_N else '',GDOT[genre],g,nat('YUN' if g=='Word Hunt' else 'HJK',' width: 16px; height: 11px'),when,chip,rank,DOWN if dropped else '',score,m,now)
N_ALL=len(RECS); N_TOP=sum(1 for r in RECS if r[2]<=10); N_THR=sum(1 for r in RECS if r[2]==1); N_DROP=sum(1 for r in RECS if r[7])
def chipb(key,label,n,on=False):
    return '          <button type="button" role="tab" class="t-tab" data-rec-filter="%s" aria-selected="%s">%s<span class="t-tabn">%d</span></button>\n'%(key,'true' if on else 'false',label,n)
OUT_BLOCK='''  <div data-acct-out hidden style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 72px 24px; display: flex; justify-content: center">
    <div style="width: 440px; max-width: 100%; box-sizing: border-box; background: var(--paper); border: 2px solid var(--ink); border-radius: 20px; box-shadow: 8px 8px 0 var(--ink); padding: 28px; display: flex; flex-direction: column; gap: 14px">
      <h1 class="t-display" style="margin: 0; font-size: 26px; line-height: 1.1">Log in to see this page</h1>
      <p style="margin: 0">Your ranks, messages and account details live here once you log in.</p>
      <div style="display: flex; flex-wrap: wrap; gap: 12px">
        <a href="#login" data-auth-open="login" class="t-btn t-btn-ink">Log in</a>
        <a href="#signup" data-auth-open="signup" class="t-btn t-btn-paper">Sign up</a>
      </div>
    </div>
  </div>
'''
def tile(px,fs,radius):
    return '<span class="t-display t-face" data-acct-ini data-acct-photo aria-hidden="true" style="width: %dpx; height: %dpx; flex-shrink: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: var(--paper); border: 2px solid var(--ink); border-radius: %dpx; box-shadow: 6px 6px 0 var(--ink); font-size: %dpx; line-height: 1; letter-spacing: 0.03em">HJK</span>'%(px,px,radius,fs)
def stat(n,label,last=False):
    return '          <span style="flex: 1 1 0; min-width: 0; padding: 10px 16px;%s display: flex; align-items: baseline; gap: 8px"><span class="t-display" style="font-size: 26px; line-height: 1">%s</span><span style="font-size: 13px; font-weight: 600">%s</span></span>\n'%('' if last else ' border-right: 2px solid var(--ink);',n,label)
MENU_CUR=lambda page,h: h.replace('<a href="%s.dc.html">'%page,'<a href="%s.dc.html" aria-current="page" style="background: var(--page)">'%page)
RECORDS=head('TagTheTop: my records')+ROOT_OPEN+'\n'+MENU_CUR('MyRecords',header(''))+OUT_BLOCK+'''
  <section data-acct-in aria-label="My profile" style="background: var(--sun)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; min-height: 400px; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px">
      <div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
        <div style="display: flex; align-items: center; gap: 24px">
          '''+tile(112,42,24)+'''
          <div style="min-width: 0">
            <h1 class="t-display" style="margin: 0; font-size: 44px; line-height: 1.05">My records</h1>
            <p style="margin: 8px 0 0; font-size: 15px; font-weight: 600">Playing as '''+nat('HJK',' margin-right: 2px')+''' <span data-acct-ini>HJK</span> since <span data-acct-since>Dec 8, 2026</span></p>
          </div>
        </div>
        <div style="display: flex; max-width: 520px; background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden">
'''+stat(N_THR,'throne now')+stat(N_TOP,'in a top 10')+stat(N_ALL,'games played',True)+'''        </div>
      </div>

      <div style="flex: 1 1 400px; max-width: 440px; min-width: 0; box-sizing: border-box; background: var(--paper); border: 2px solid var(--ink); border-radius: 20px; box-shadow: 6px 6px 0 var(--ink); padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 12px">
        <div style="display: flex; align-items: center; gap: 10px">
          '''+crown(26,'flex-shrink: 0; transform: rotate(-8deg)')+'''
          <h2 class="t-display" style="margin: 0; flex-grow: 1; font-size: 20px; line-height: 1.1">Your throne</h2>
          <span style="display: flex; align-items: center; height: 26px; padding: 0 12px; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 12px; font-weight: 600; white-space: nowrap">On it for 12 min</span>
        </div>
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px">
          <span style="font-size: 15px; font-weight: 700">Block Stack</span>
          <span><span class="t-display" style="font-size: 30px; line-height: 1; font-variant-numeric: tabular-nums">215,800</span> <span style="font-size: 13px; font-weight: 600">points</span></span>
        </div>
        <span class="t-display" style="height: 84px; box-sizing: border-box; padding: 8px 16px 10px; background: var(--pink); border: 2px solid var(--ink); border-radius: 12px; display: flex; align-items: center; justify-content: center; overflow: hidden; font-size: 24px; line-height: 1.2; text-align: center; word-break: keep-all">이 점수 넘으면 커피 삼</span>
        <div style="display: flex; flex-wrap: wrap; gap: 12px">
          <a href="Game.dc.html" class="t-btn t-btn-ink" style="height: 40px; padding: 0 16px; font-size: 14px">Share my rank</a>
          <a href="Game.dc.html" class="t-btn t-btn-paper" style="height: 40px; padding: 0 16px; font-size: 14px">Play again</a>
        </div>
      </div>
    </div>
  </section>

  <div data-acct-in style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
    <main data-recs style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; margin-bottom: -6px">
        <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Rank records</h2>
        <span data-rec-count role="status" style="font-size: 13px; color: var(--muted)">Showing '''+str(PAGE_N)+''' of '''+str(N_ALL)+''', your best in each game</span>
      </div>
      <div style="border-bottom: 2px solid var(--ink)">
        <div class="t-tabs" role="tablist" aria-label="Filter records">
'''+chipb('all','All',N_ALL,True)+chipb('top10','Top 10',N_TOP)+chipb('out','Outside top 10',N_ALL-N_TOP)+chipb('dropped','Dropped lately',N_DROP)+'''        </div>
      </div>
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px">
        <label style="flex: 1 1 220px; display: flex; align-items: center; height: 40px; padding: 0 14px; gap: 8px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper)">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
          <input type="search" data-rec-search aria-label="Search your records by game" placeholder="Search your records by game" style="flex: 1 1 0; min-width: 0; border: 0; background: transparent; font: inherit; color: var(--ink); outline-offset: 6px">
        </label>
        <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700">Sort
          <select data-rec-sort class="t-input" style="height: 40px; font-size: 14px">
            <option value="latest" selected>Latest play</option>
            <option value="rank">Best rank</option>
            <option value="name">Game, A to Z</option>
          </select>
        </label>
      </div>
      <div style="background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden">
        <div class="t-rec t-rec-head" style="height: 32px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page)">
          <span>Game</span><span>Rank</span><span style="text-align: right">Score</span><span>Message</span><span>Now</span><span></span>
        </div>
        <div data-rec-list>
'''+''.join(rec_row(i,*r) for i,r in enumerate(RECS))+'''        </div>
        <div data-rec-empty hidden style="padding: 28px 16px; border-top: 1px solid var(--line); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px">
          <span style="font-weight: 700">No records match.</span>
          <button type="button" class="t-chipbtn" data-rec-clear>Show all records</button>
        </div>
      </div>
      <div style="display: flex; justify-content: center">
        <button type="button" class="t-btn t-btn-paper" data-rec-more style="height: 40px; padding: 0 18px; font-size: 14px">Show '''+str(min(PAGE_N,N_ALL-PAGE_N))+''' more</button>
      </div>
      <a href="Main.dc.html" class="t-row" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 12px 16px; background: var(--mint); border: 2px solid var(--ink); border-radius: 12px; font-size: 13px; font-weight: 600">
        <span>3 new games have no champion yet</span><span style="font-weight: 800; text-decoration: underline; text-underline-offset: 3px">Set the first record</span>
      </a>
    </main>

    <aside style="flex: 1 1 300px; max-width: 300px; min-width: 0">
      '''+AD%'width: 300px; max-width: 100%; height: 250px; '+'''
    </aside>
  </div>

'''+FOOTER+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''')
open(os.path.join(P,'MyRecords.dc.html'),'w',encoding='utf-8').write(RECORDS)

CHECK='''<label class="t-check" style="align-items: flex-start; font-size: 14px"><input type="checkbox" %s><span><span style="font-weight: 700">%s</span><br><span style="font-size: 13px; color: var(--muted)">%s</span></span></label>'''
ACCOUNT=head('TagTheTop: account')+ROOT_OPEN+'\n'+MENU_CUR('Account',header(''))+OUT_BLOCK+'''
  <section data-acct-in aria-label="Account" style="background: var(--sun)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px">
      <div style="flex: 1 1 240px; min-width: 0">
        <h1 class="t-display" style="margin: 0; font-size: 44px; line-height: 1.05">Account</h1>
        <p style="margin: 6px 0 0; font-size: 15px; font-weight: 600">Playing as '''+nat('HJK',' margin-right: 2px')+''' <span data-acct-ini>HJK</span> since <span data-acct-since>Dec 8, 2026</span></p>
      </div>
    </div>
  </section>

  <div data-acct-in style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
    <main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <div class="t-card" data-acct-picture>
        <h2 class="t-display">Profile picture</h2>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 16px 20px">
          <span class="t-display t-face" data-acct-ini data-acct-photo aria-hidden="true" style="width: 84px; height: 84px; flex-shrink: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background-color: var(--sun); border: 2px solid var(--ink); border-radius: 20px; font-size: 30px; line-height: 1; letter-spacing: 0.03em">HJK</span>
          <div style="flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 10px">
            <p style="color: var(--muted)">Shown on your pages and in the menu instead of the plain tile. JPG, PNG or WebP, up to 5 MB. We crop it to a square.</p>
            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px">
              <label class="t-btn t-btn-paper" style="height: 40px; padding: 0 16px; font-size: 14px"><input class="t-pr" type="file" accept="image/png,image/jpeg,image/webp" data-acct-file>Upload a picture</label>
              <button type="button" class="t-textbtn" data-acct-photo-remove hidden>Remove picture</button>
            </div>
          </div>
        </div>
        <span class="t-err" role="alert"></span>
      </div>

      <div data-acct-initials class="t-card">
        <h2 class="t-display"><label for="acct-initials">Initials</label></h2>
        <p style="color: var(--muted)">Your name on every board and rank card. 3 letters or numbers.</p>
        <input id="acct-initials" class="t-input" type="text" name="initials" maxlength="3" value="HJK" autocomplete="off" style="width: 112px; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase">
        <span class="t-err" role="alert"></span>
      </div>

      <div data-acct-country class="t-card">
        <h2 class="t-display">Country</h2>
        <p style="color: var(--muted)">Your flag goes before your initials on every board, record page and rank card. Each record keeps the country you were in when you registered it. You can't pick it.</p>
        <div>
          <div class="t-kv" style="border-top-color: var(--ink)"><span>Right now</span><span style="display: flex; align-items: center; gap: 8px; font-weight: 600">'''+nat('HJK')+'''South Korea</span></div>
          <div class="t-kv"><span>If hidden</span><span style="display: flex; align-items: center; gap: 8px; color: var(--muted)"><span class="t-nat" role="img" aria-label="Country hidden" style="background-image: var(--f-zz)"></span>shown in place of your flag</span></div>
        </div>
        '''+CHECK%('data-acct-pref="hideCountry"','Hide my country','Shows the question-mark flag everywhere, on your past records too. Turn it off to show your flags again.')+'''
      </div>

      <div class="t-card">
        <h2 class="t-display">Sign-in</h2>
        <div>
          <div class="t-kv" style="border-top-color: var(--ink)"><span>Method</span><span data-acct-method style="font-weight: 600; overflow-wrap: anywhere">Google</span></div>
          <div class="t-kv"><span>Member since</span><span data-acct-since style="font-weight: 600">Dec 8, 2026</span></div>
        </div>
      </div>

      <div class="t-card">
        <h2 class="t-display">Emails</h2>
        '''+CHECK%('data-acct-pref="alerts" checked','When someone beats my record','Who passed you and how many points win it back.')+'''
        '''+CHECK%('data-acct-pref="newGames"','When a new game opens','A head start on thrones nobody holds yet.')+'''
      </div>

      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px">
        <button type="button" class="t-btn t-btn-ink" data-acct-save>Save</button>
        <span data-acct-status role="status" style="font-size: 13px; font-weight: 700"></span>
      </div>
    </main>

    <aside style="flex: 1 1 300px; max-width: 300px; min-width: 0">
      '''+AD%'width: 300px; max-width: 100%; height: 250px; '+'''
    </aside>
  </div>

'''+FOOTER+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''')
open(os.path.join(P,'Account.dc.html'),'w',encoding='utf-8').write(ACCOUNT)
print('written')
# appended to restyle.py: admin pages

# ================= GIFT SHOP =================
def gcard(skin):
    return '<span class="g-card" data-skin="%s"><span class="g-left"><span class="g-brand">tagthetop.com</span><span class="g-game">Block Stack champion</span><span><span class="g-ini">%sHJK</span><br><span class="g-score">215,800</span></span></span><span class="g-msg">Beat this<br>if you can</span></span>'%(skin,nat('HJK',EM))
def gmini(skin,name):
    return '          <span class="g-prev" role="img" aria-label="%s template preview" style="border-radius: 10px"><span class="g-card" data-skin="%s" style="padding: 8px 0 8px 8px"><span class="g-left"><span class="g-ini" style="font-size: 18px; line-height: 18px">HJK</span><span class="g-score" style="font-size: 9px">215,800</span></span><span class="g-msg" style="font-size: 9px; line-height: 11px; padding: 3px">Beat this</span></span></span>\n'%(name,skin)
def gstamp(text,bg):
    return '<span class="g-stage"><span class="g-bubble">Beat this if you can<span class="g-stamp" style="background: %s">%s</span></span></span>'%(bg,text)
def gitem(prev,name,kind,dot,price):
    foot='<span class="g-free">Free for everyone</span>' if price is None else '<span class="g-price">%s</span><span class="g-buy" role="button" tabindex="0">Buy</span>'%price
    return """          <div class="g-item" style="display: flex; flex-direction: column; gap: 10px; min-width: 0">
            <span class="g-prev" role="img" aria-label="%s preview">%s</span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
              <span style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>
              <span style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 3px; background: %s; border: 1.5px solid var(--ink); box-sizing: border-box"></span>%s</span>
            </span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 30px">%s</span>
          </div>
"""%(name,prev,name,dot,kind,foot)
def gsection(title,note,items):
    return """        <section style="display: flex; flex-direction: column; gap: 14px">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px">
            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">%s</h2>
            <span style="font-size: 13px; color: var(--muted)">%s</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 18px">
%s          </div>
        </section>
"""%(title,note,''.join(items))
SKINS=[gitem(gcard('classic'),'Classic','Card template','#ffd23f',None),
       gitem(gcard('neon'),'Neon','Card template','#ffd23f','$0.99'),
       gitem(gcard('gold'),'Gold','Card template','#ffd23f','$0.99'),
       gitem(gcard('sweet'),'Sweet','Card template','#ffd23f','$0.99'),
       gitem(gcard('pixel'),'Pixel','Card template','#ffd23f','$0.99'),
       gitem(gcard('comic'),'Comic','Card template','#ffd23f','$0.99')]
STAMPS=[gitem(gstamp('GG','var(--lime)'),'GG stamp','Stamp','#ff3d8b','$0.49'),
        gitem(gstamp('Rematch','var(--sun)'),'Rematch stamp','Stamp','#ff3d8b','$0.49'),
        gitem(gstamp('No. 1','var(--mint)'),'No. 1 stamp','Stamp','#ff3d8b','$0.49')]
SHOP=head('TagTheTop: gift shop')+ROOT_OPEN+'\n'+header('shop')+"""
  <section aria-label="Gift Shop" style="background: var(--mint)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; min-height: 400px; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px">
      <div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 16px">
        <span style="height: 28px; padding: 0 12px; display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; background: var(--sun); font-size: 13px; font-weight: 800">New</span>
        <h1 class="t-display" style="margin: 0; font-size: 44px; line-height: 1.05">Gift Shop</h1>
        <p style="margin: 0; max-width: 440px; font-size: 16px; line-height: 1.5; font-weight: 600">Templates and extras for the card you share when you take a rank. Buy once and keep it on your account.</p>
        <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px">
          <a href="#skins" class="t-btn t-btn-ink">See card templates</a>
          <a href="#how" class="t-btn t-btn-paper">How it works</a>
        </div>
      </div>
      <div style="flex: 1 1 400px; max-width: 420px; min-width: 0; box-sizing: border-box; padding: 18px 20px 20px; border: 2px solid var(--ink); border-radius: 20px; background: var(--paper); box-shadow: 6px 6px 0 var(--ink); display: flex; flex-direction: column; gap: 14px">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
          <h2 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">Launch pack</h2>
          <span style="height: 26px; padding: 0 10px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 12px; font-weight: 700">3 card templates</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
"""+gmini('neon','Neon')+gmini('gold','Gold')+gmini('sweet','Sweet')+"""        </div>
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
          <span style="display: flex; align-items: baseline; gap: 8px"><span class="t-display" style="font-size: 30px; line-height: 1">$1.99</span><span style="font-size: 13px; color: var(--muted); text-decoration: line-through">$2.97</span></span>
          <span class="t-btn t-btn-sun" role="button" tabindex="0">Buy the pack</span>
        </div>
      </div>
    </div>
  </section>

  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
    <main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 32px">
      <div style="border-bottom: 2px solid var(--ink); margin-bottom: -12px">
        <div class="t-tabs" role="tablist" aria-label="Sort items">
          <button type="button" role="tab" class="t-tab" aria-selected="true">Popular</button>
          <button type="button" role="tab" class="t-tab" aria-selected="false">New</button>
        </div>
      </div>
      <div id="skins">
"""+gsection('Card templates','The look of your rank card',SKINS)+"""      </div>
"""+gsection('Message stamps','A stamp on the message you leave',STAMPS)+"""
        <section id="packs" style="display: flex; flex-direction: column; gap: 14px">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px">
            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Packs</h2>
            <span style="font-size: 13px; color: var(--muted)">Templates and stamps together</span>
          </div>
          <div style="height: 120px; box-sizing: border-box; border: 2px dashed var(--line); border-radius: 16px; background: repeating-linear-gradient(45deg, #efecf9 0 10px, #e4e0f3 10px 20px); display: flex; align-items: center; justify-content: center"><span style="height: 32px; padding: 0 14px; display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper); font-size: 15px; font-weight: 800">Coming soon</span></div>
        </section>
      <section id="how" aria-label="How it works" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 2px solid var(--ink); border-radius: 16px; background: var(--paper); overflow: hidden">
        <div style="padding: 16px 18px; border-right: 2px solid var(--ink); display: flex; flex-direction: column; gap: 4px"><span style="font-size: 15px; font-weight: 800">Pick</span><span style="font-size: 13px; color: var(--muted)">Every item is shown on a sample record.</span></div>
        <div style="padding: 16px 18px; border-right: 2px solid var(--ink); display: flex; flex-direction: column; gap: 4px"><span style="font-size: 15px; font-weight: 800">Buy once</span><span style="font-size: 13px; color: var(--muted)">It stays on your account. No subscription.</span></div>
        <div style="padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 15px; font-weight: 800">Use it</span><span style="font-size: 13px; color: var(--muted)">Choose it in Share your rank when you take a rank.</span></div>
      </section>
    </main>

    <aside style="flex: 1 1 300px; max-width: 300px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      """+AD%'width: 300px; max-width: 100%; height: 250px; '+"""
    </aside>
  </div>

"""+FOOTER+TAIL+script("""class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
""")
open(os.path.join(P,'GiftShop.dc.html'),'w',encoding='utf-8').write(SHOP)

# ================= MY ITEMS =================
def gown(prev,name,kind,dot,used):
    foot='<span style="height: 26px; padding: 0 12px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 12px; font-weight: 700">In use</span>' if used else '<span style="font-size: 13px; color: var(--muted)">Owned</span><span class="g-buy" role="button" tabindex="0" style="background: var(--paper)">Use</span>'
    return """          <div class="g-item" style="display: flex; flex-direction: column; gap: 10px; min-width: 0">
            <span class="g-prev" role="img" aria-label="%s preview"%s>%s</span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
              <span style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>
              <span style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 3px; background: %s; border: 1.5px solid var(--ink); box-sizing: border-box"></span>%s</span>
            </span>
            <span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 30px">%s</span>
          </div>
"""%(name,' style="box-shadow: 4px 4px 0 var(--pink)"' if used else '',prev,name,dot,kind,foot)
def gbuy(date,item,price,last=False):
    return '          <div style="display: grid; grid-template-columns: 120px minmax(0, 1fr) 70px; align-items: center; gap: 12px; min-height: 44px; padding: 0 18px;%s font-size: 13px"><span style="color: var(--muted)">%s</span><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span></div>\n'%('' if last else ' border-bottom: 1px solid var(--line);',date,item,price)
OWNED_SKINS=[gown(gcard('classic'),'Classic','Card template','#ffd23f',False),
             gown(gcard('neon'),'Neon','Card template','#ffd23f',True),
             gown(gcard('gold'),'Gold','Card template','#ffd23f',False),
             gown(gcard('sweet'),'Sweet','Card template','#ffd23f',False)]
OWNED_STAMPS=[gown(gstamp('GG','var(--lime)'),'GG stamp','Stamp','#ff3d8b',True),
              gown(gstamp('Rematch','var(--sun)'),'Rematch stamp','Stamp','#ff3d8b',False)]
ITEMS=head('TagTheTop: my items')+ROOT_OPEN+'\n'+MENU_CUR('MyItems',header(''))+OUT_BLOCK+"""
  <section data-acct-in aria-label="My items" style="background: var(--sun)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; min-height: 400px; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px">
      <div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
        <div style="display: flex; align-items: center; gap: 24px">
          """+tile(112,34,24)+"""
          <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0">
            <h1 class="t-display" style="margin: 0; font-size: 44px; line-height: 1.05">My items</h1>
            <p style="margin: 0; font-size: 15px; font-weight: 600">Templates and stamps you own. Choose what your rank card uses.</p>
          </div>
        </div>
        <div style="display: flex; align-self: flex-start; border: 2px solid var(--ink); border-radius: 16px; background: var(--paper); overflow: hidden; min-width: 360px">
"""+stat(4,'card templates')+stat(2,'stamps',True)+"""        </div>
      </div>
      <div style="flex: 1 1 380px; max-width: 400px; min-width: 0; box-sizing: border-box; padding: 18px 20px 20px; border: 2px solid var(--ink); border-radius: 20px; background: var(--paper); box-shadow: 6px 6px 0 var(--ink); display: flex; flex-direction: column; gap: 12px">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
          <h2 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">Your card now</h2>
          <span style="font-size: 13px; color: var(--muted)">Neon template, GG stamp</span>
        </div>
        <span class="g-prev" role="img" aria-label="Your rank card with the Neon template and the GG stamp" style="overflow: visible"><span class="g-card" data-skin="neon" style="padding: 18px 0 18px 20px; border-radius: 10px"><span class="g-left"><span class="g-brand" style="font-size: 11px; line-height: 14px">tagthetop.com</span><span class="g-game" style="font-size: 14px; line-height: 17px">Block Stack champion</span><span><span class="g-ini" style="font-size: 44px; line-height: 44px">"""+nat('HJK',EM)+"""HJK</span><br><span class="g-score" style="font-size: 16px; line-height: 19px">215,800</span></span></span><span class="g-msg" style="position: relative; font-size: 20px; line-height: 23px">Beat this<br>if you can<span class="g-stamp" style="background: var(--lime); color: var(--ink); text-shadow: none; right: 10px; top: -16px">GG</span></span></span></span>
        <a href="Game.dc.html" class="t-btn t-btn-sm t-btn-ink" style="align-self: flex-start">Share my rank</a>
      </div>
    </div>
  </section>

  <div data-acct-in style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
    <main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 32px">
"""+gsection('Card templates','One template is in use at a time',OWNED_SKINS)+gsection('Message stamps','Shown on the message you leave',OWNED_STAMPS)+"""
      <section style="display: flex; flex-direction: column; gap: 14px">
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px">
          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Purchases</h2>
          <span style="font-size: 13px; color: var(--muted)">3 purchases, $2.97 in total</span>
        </div>
        <div style="border: 2px solid var(--ink); border-radius: 16px; background: var(--paper); overflow: hidden">
          <div style="display: grid; grid-template-columns: 120px minmax(0, 1fr) 70px; align-items: center; gap: 12px; height: 36px; padding: 0 18px; background: var(--page); border-bottom: 1px solid var(--line); font-size: 12px; font-weight: 700; color: var(--muted)"><span>Date</span><span>Item</span><span style="text-align: right">Price</span></div>
"""+gbuy('Dec 8, 2026','Rematch stamp','$0.49')+gbuy('Dec 5, 2026','GG stamp','$0.49')+gbuy('Dec 3, 2026','Launch pack: Neon, Gold and Sweet templates','$1.99',True)+"""        </div>
      </section>
    </main>

    <aside style="flex: 1 1 300px; max-width: 300px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      """+AD%'width: 300px; max-width: 100%; height: 250px; '+"""
    </aside>
  </div>

"""+FOOTER+TAIL+script("""class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
""")
open(os.path.join(P,'MyItems.dc.html'),'w',encoding='utf-8').write(ITEMS)

def ashell(active, title, body, h):
    nav=lambda key,href,label: '<a href="%s"%s>%s</a>'%(href,' aria-current="page"' if key==active else '',label)
    return head(title)+'''<div class="ttt" data-theme="light" style="background: var(--page); color: var(--ink); font-family: var(--font-ui); font-size: 14px; line-height: 1.45; min-width: 1128px; min-height: '''+str(h)+'''px; display: flex; flex-direction: column">
  <header style="background: var(--ink); color: var(--paper)">
    <div style="height: 56px; padding: 0 24px; display: flex; align-items: center; gap: 12px">
      <span class="t-display" style="font-size: 22px; line-height: 1">TagTheTop</span>
      <span style="height: 22px; padding: 0 9px; display: inline-flex; align-items: center; border-radius: 6px; background: var(--lime); color: var(--ink); font-size: 12px; font-weight: 800">Admin</span>
      <span style="flex-grow: 1"></span>
      <a href="Main.dc.html" style="font-weight: 600; color: var(--paper); text-decoration: underline; text-underline-offset: 3px">View site</a>
      <span style="font-weight: 600; color: #b9b5cc">Signed in as operator</span>
    </div>
  </header>
  <div style="flex-grow: 1; display: flex; align-items: stretch">
    <nav class="t-anav" aria-label="Admin menu" style="width: 220px; flex-shrink: 0; box-sizing: border-box; padding: 24px 16px; border-right: 2px solid var(--line); display: flex; flex-direction: column; gap: 4px">
      '''+nav('games','AdminGames.dc.html','All games')+'''
      '''+nav('add','AdminGameEdit.dc.html','Add a game').replace('<a ','<a data-nav-add ')+'''
      '''+nav('home','AdminHome.dc.html','Home page')+'''
      '''+nav('records','AdminRecords.dc.html','Records')+'''
      '''+nav('members','AdminMembers.dc.html','Members')+'''
      '''+nav('settings','AdminSettings.dc.html','Settings')+'''
      <p style="margin: 18px 12px 0; font-size: 12px; line-height: 1.5; color: var(--muted)">Payouts and ads come later.</p>
      <p style="margin: auto 12px 0; padding-top: 16px; font-size: 12px; line-height: 1.5; color: var(--muted)">Prototype. Changes stay in this browser.</p>
    </nav>
    <main style="flex-grow: 1; min-width: 0; box-sizing: border-box; padding: 36px 40px 56px">
      <div style="max-width: 1080px; display: flex; flex-direction: column; gap: 20px">
'''+body+'''      </div>
    </main>
  </div>
'''+TAIL+script('''class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
''',1200,h)

GENRES=['Arcade','Puzzle','Action','Card & Board']
GDOT2={'Arcade':'#ffd23f','Puzzle':'#2ee6d6','Action':'#ff3d8b','Card & Board':'#7b5cff'}
# id, title, genre, status, plays7, avg, champ, score, developer, exclusive
SEED=[('brick-breaker','Brick Breaker','Arcade','live','12,480','9m 10s','KJW','248,600','Paddle & Co',False),
('block-stack','Block Stack','Puzzle','live','18,920','11m 30s','PHT','212,300','Bricksmith',True),
('number-merge','Number Merge','Puzzle','live','7,310','8m 05s','YUN','65,536','Two Tiles',False),
('bubble-shooter','Bubble Shooter','Arcade','live','6,040','7m 20s','AAA','54,100','Pop Lab',False),
('jump-runner','Jump Runner','Action','live','3,980','5m 45s','JJH','18,250','Leap Works',False),
('minesweeper','Minesweeper','Puzzle','live','2,760','6m 30s','SSH','9,870','Grid Garden',False),
('solitaire','Solitaire','Card & Board','live','4,520','9m 50s','LEE','7,440','Deck Hands',False),
('snake','Snake','Arcade','live','1,910','4m 15s','MIN','4,820','Pixel Pond',False),
('tile-match','Tile Match','Puzzle','live','3,350','7m 40s','OHS','38,900','Grid Garden',False),
('space-dodger','Space Dodger','Action','live','2,480','5m 05s','DKN','27,450','Leap Works',False),
('word-hunt','Word Hunt','Puzzle','live','1,870','6m 55s','HJS','12,360','Two Tiles',False),
('fruit-slice','Fruit Slice','Action','live','2,990','4m 50s','YUN','31,700','Pop Lab',False),
('maze-escape','Maze Escape','Puzzle','live','1,450','5m 30s','LEE','8,240','Pixel Pond',False),
('pixel-racer','Pixel Racer','Arcade','live','2,210','6m 10s','AAA','22,180','Paddle & Co',False),
('sudoku','Sudoku','Puzzle','new','640','7m 15s','','','Grid Garden',False),
('memory-match','Memory Match','Card & Board','new','520','4m 40s','','','Deck Hands',False),
('pinball','Pinball','Action','new','810','6m 20s','','','Bricksmith',True),
('color-sort','Color Sort','Puzzle','draft','','','','','Pop Lab',False),
('tower-hop','Tower Hop','Action','hidden','','','','','Leap Works',False)]
SLABEL={'live':'Live','new':'New','draft':'Draft','hidden':'Hidden'}
def acount(st): return sum(1 for g in SEED if g[3]==st)
def agrow(g):
    gid,t,genre,st,plays,avg,champ,score,dev,ex=g
    one=('<span style="font-weight: 800; letter-spacing: 0.04em">%s</span> <span style="color: var(--muted); font-variant-numeric: tabular-nums">%s</span>'%(champ,score)) if champ else '<span style="color: var(--muted)">No champion yet</span>'
    return '''          <div class="t-agrid t-row" data-grow="%s" style="min-height: 60px; border-top: 1px solid var(--line); font-size: 13px">
            <span style="display: flex; align-items: center; gap: 12px; min-width: 0"><span aria-hidden="true" data-gthumb style="flex-shrink: 0; width: 64px; height: 36px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 6px; background: %s; background-size: cover; background-position: center"></span><span style="min-width: 0; display: flex; flex-direction: column"><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 8px; height: 8px; border-radius: 2px; background: %s; border: 1.5px solid var(--ink)"></span>%s</span></span></span>
            <span><span class="t-pill" data-s="%s">%s</span></span>
            <span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span>
            <span style="text-align: right; font-variant-numeric: tabular-nums">%s</span>
            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">%s</span>
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>
            <span>%s</span>
            <a href="AdminGameEdit.dc.html" class="t-link" style="text-align: right">Edit</a>
          </div>
'''%(gid,STRIPE,t,GDOT2[genre],genre,st,SLABEL[st],plays or '<span style="color: var(--muted); font-weight: 400">None</span>',avg or '<span style="color: var(--muted)">None</span>',one,dev,'70:30' if ex else '60:40')
def fchip(key,label,n,on=False):
    return '          <button type="button" role="tab" class="t-tab" data-gfilter="%s" aria-selected="%s">%s<span class="t-tabn">%d</span></button>\n'%(key,'true' if on else 'false',label,n)
GAMES_BODY='''        <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px">
          <div>
            <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Games</h1>
            <p data-gsummary style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">'''+'%d games: %d live, %d new, %d draft, %d hidden'%(len(SEED),acount('live'),acount('new'),acount('draft'),acount('hidden'))+'''</p>
          </div>
          <a href="AdminGameEdit.dc.html" data-gadd class="t-btn t-btn-ink">Add a game</a>
        </div>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; border-bottom: 2px solid var(--ink)">
          <div class="t-tabs" role="tablist" aria-label="Filter by status" style="flex-grow: 1">
'''+fchip('all','All',len(SEED),True)+fchip('live','Live',acount('live'))+fchip('new','New',acount('new'))+fchip('draft','Draft',acount('draft'))+fchip('hidden','Hidden',acount('hidden'))+'''          </div>
          <label style="flex: 0 1 280px; display: flex; align-items: center; height: 40px; padding: 0 14px; gap: 8px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper)">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
            <input type="search" data-gsearch aria-label="Search games or developers" placeholder="Search games or developers" style="flex: 1 1 0; min-width: 0; border: 0; background: transparent; font: inherit; color: var(--ink); outline-offset: 6px">
          </label>
        </div>
        <div style="background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden">
          <div class="t-agrid" style="height: 34px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page)">
            <span>Game</span><span>Status</span><span style="text-align: right">Plays, 7 days</span><span style="text-align: right">Avg. play</span><span>#1</span><span>Developer</span><span>Split</span><span></span>
          </div>
          <div data-glist>
'''+''.join(agrow(g) for g in SEED)+'''          </div>
          <div data-gempty hidden style="padding: 28px 16px; border-top: 1px solid var(--line); text-align: center; font-weight: 700">No games match.</div>
        </div>
        <p style="margin: 0; font-size: 12px; color: var(--muted)">Split is developer : TagTheTop for rewarded video and in-game revenue. Banner revenue is all TagTheTop. Exclusive games get 70:30.</p>
        <script type="application/json" data-gseed>'''+json.dumps([dict(id=g[0],title=g[1],genre=g[2],status=g[3],plays=g[4],avg=g[5],champ=g[6],score=g[7],dev=g[8],exclusive=g[9]) for g in SEED],ensure_ascii=False)+'''</script>
'''
open(os.path.join(P,'AdminGames.dc.html'),'w',encoding='utf-8').write(ashell('games','TagTheTop admin: games',GAMES_BODY,1520))

# ---------- game editor (shown with Block Stack)
CTRL=[('← →','Move block left or right'),('↓','Soft drop'),('↑ or X','Rotate clockwise'),('Z','Rotate counterclockwise'),('Space','Hard drop to the bottom'),('C','Hold block, or swap with the held block'),('P','Pause, press again to resume'),('F','Toggle fullscreen')]
SCOR=[('Clear 1 line','100'),('Clear 2 lines at once','300'),('Clear 3 lines at once','500'),('Clear 4 lines at once','800'),('Each back-to-back clear','+50'),('Hard drop, per cell','2')]
def row2(kind,a,b,pa,pb):
    return '              <div class="t-row2" data-row><input class="t-input" data-a value="%s" placeholder="%s" aria-label="%s" style="height: 36px; font-size: 13px"><input class="t-input" data-b value="%s" placeholder="%s" aria-label="%s" style="height: 36px; font-size: 13px"><button type="button" class="t-xbtn" data-xrow aria-label="Remove this row">×</button></div>\n'%(a,pa,'Key' if kind=='controls' else 'Event',b,pb,'What it does' if kind=='controls' else 'Points')
FIELD=lambda label,inner,hint='': '            <label class="t-field">'+label+'\n              '+inner+('\n              <span class="t-hint2">'+hint+'</span>' if hint else '')+'\n            </label>\n'
INP=lambda name,val,ph='',extra='': '<input class="t-input" name="%s" value="%s" placeholder="%s"%s>'%(name,val,ph,extra)
ABOUT='Rotate and move the falling blocks to stack them. Fill a horizontal line with no gaps and it clears for points. The next three blocks are shown in advance, and the game ends when the stack reaches the top.'
CHECKS=[('title','Title and page address'),('genre','Genre and one-line description'),('thumb','Thumbnail'),('build','Game link opens'),('controls','At least one control'),('max','Review limit'),('dev','Developer and contact')]
EDIT_BODY='''        <div style="display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600"><a href="AdminGames.dc.html" class="t-link">Games</a><span style="color: var(--muted)">/</span><span data-gcrumb>Block Stack</span></div>
        <div style="display: flex; align-items: center; gap: 14px">
          <h1 class="t-display" data-gtitle style="margin: 0; font-size: 30px; line-height: 1.05">Block Stack</h1>
          <span class="t-pill" data-s="live" data-gpill>Live</span>
        </div>
        <form data-gform novalidate style="display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start">
          <div style="display: flex; flex-direction: column; gap: 20px">
          <section class="t-acard" aria-labelledby="ge-basic">
            <h2 id="ge-basic" class="t-display">Basic info</h2>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px">
'''+FIELD('Title',INP('title','Block Stack','Game title'))+FIELD('Page address',INP('slug','block-stack','game-name'),'tagthetop.com/play/<b data-slugview>block-stack</b>')+'''            </div>
            <div style="display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 14px">
'''+FIELD('Genre','<select class="t-input" name="genre">'+''.join('<option%s>%s</option>'%(' selected' if g=='Puzzle' else '',g) for g in GENRES)+'</select>')+FIELD('One-line description',INP('blurb','Stack falling blocks and clear lines','Shown under the title','maxlength="60"'),'Up to 60 characters')+'''            </div>
'''+FIELD('About the game','<textarea class="t-input" name="about" rows="3" style="height: auto; padding: 10px 14px; line-height: 1.5; resize: vertical">'+ABOUT+'</textarea>')+'''          </section>

          <section class="t-acard" aria-labelledby="ge-thumb">
            <h2 id="ge-thumb" class="t-display">Thumbnail</h2>
            <div style="display: flex; align-items: center; gap: 20px">
              <span data-thumbview aria-hidden="true" style="flex-shrink: 0; width: 219px; height: 123px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 12px; background: '''+STRIPE+'''; background-size: cover; background-position: center"></span>
              <div style="display: flex; flex-direction: column; gap: 10px">
                <p class="t-hint2" style="font-size: 13px">16:9, at least 1280×720. JPG, PNG or WebP, up to 2 MB. Shown at 219×123 on the home page.</p>
                <span><label class="t-btn t-btn-paper t-smallbtn"><input class="t-pr" type="file" accept="image/png,image/jpeg,image/webp" data-thumbfile>Upload thumbnail</label></span>
                <span class="t-err" data-thumberr role="alert"></span>
              </div>
            </div>
          </section>

          <section class="t-acard" aria-labelledby="ge-build">
            <h2 id="ge-build" class="t-display">Game link</h2>
'''+FIELD('Game address',INP('build','https://games.bricksmith.example/block-stack/index.html','https://…'),'Put the finished game on a server first, then paste its address here. It should run in a 16:9 area.')+'''            <div style="display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 10px 14px; align-items: center">
              <button type="button" class="t-btn t-btn-paper t-smallbtn" data-testplay>Check the link</button>
              <span class="t-result" data-testplay-out>Opens. Loaded in 1.4 s.</span>
            </div>
            <p class="t-hint2" style="font-size: 13px">At game over the game calls <code style="font-size: 12px; padding: 1px 5px; border-radius: 5px; background: var(--page)">tagTheTop.gameOver(score)</code>. That opens the record popup.</p>
          </section>

          <section class="t-acard" aria-labelledby="ge-how">
            <h2 id="ge-how" class="t-display">How to play</h2>
            <span style="font-size: 14px; font-weight: 700">Controls</span>
            <div data-rows="controls" style="display: flex; flex-direction: column; gap: 8px">
'''+''.join(row2('controls',a,b,'Key','What it does') for a,b in CTRL)+'''            </div>
            <span><button type="button" class="t-chipbtn" data-addrow="controls">Add a control</button></span>
            <span style="margin-top: 6px; font-size: 14px; font-weight: 700">Scoring</span>
            <div data-rows="scoring" style="display: flex; flex-direction: column; gap: 8px">
'''+''.join(row2('scoring',a,b,'Event','Points') for a,b in SCOR)+'''            </div>
            <span><button type="button" class="t-chipbtn" data-addrow="scoring">Add a scoring rule</button></span>
          </section>

          <section class="t-acard" aria-labelledby="ge-rank">
            <h2 id="ge-rank" class="t-display">Ranking method</h2>
            <span style="font-size: 14px; font-weight: 700">Who ranks higher</span>
            <div style="display: flex; gap: 20px; font-size: 14px; margin-top: -6px">
              <label class="t-check" style="font-size: 14px"><input type="radio" name="order" value="high" checked><span>The higher score</span></label>
              <label class="t-check" style="font-size: 14px"><input type="radio" name="order" value="low"><span>The shorter time</span></label>
            </div>
            <div style="display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 14px; align-items: end">
'''+FIELD('Hold for review above',INP('max','400,000','e.g. 400,000','inputmode="numeric"'))+'''              <p class="t-hint2" style="font-size: 13px; padding-bottom: 12px">A record above this number is not shown until you approve it in Records. It catches tampered scores.</p>
            </div>
          </section>

          <section class="t-acard" aria-labelledby="ge-dev">
            <h2 id="ge-dev" class="t-display">Developer and contract</h2>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px">
'''+FIELD('Developer',INP('dev','Bricksmith','Studio or person'))+FIELD('Contact email',INP('email','hello@bricksmith.example','name@studio.com','type="email"'))+'''            </div>
            <label class="t-check" style="font-size: 14px"><input type="checkbox" name="exclusive" checked><span>Exclusive to TagTheTop</span></label>
            <p data-split style="padding: 10px 12px; border-radius: 10px; background: var(--page); font-size: 13px"><b>Exclusive split.</b> Rewarded video and in-game revenue: developer 70, TagTheTop 30. Banner revenue: all TagTheTop.</p>
          </section>

          <section class="t-acard" aria-labelledby="ge-pub">
            <h2 id="ge-pub" class="t-display">On the site</h2>
            <div style="display: flex; align-items: center; gap: 10px; font-size: 14px">
              <span>Show the New label for</span>
              <input class="t-input" name="newdays" type="number" min="0" max="60" value="14" aria-label="Days with the New label" style="width: 80px; height: 36px">
              <span>days after it goes live</span>
            </div>
          </section>
          </div>

          <aside style="position: sticky; top: 24px; display: flex; flex-direction: column; gap: 16px">
            <div class="t-acard" style="gap: 12px">
              <h2 class="t-display">Ready to go live</h2>
              <ul class="t-checklist" data-checklist>
'''+''.join('                <li data-c="%s" data-ok>%s</li>\n'%c for c in CHECKS)+'''              </ul>
              <div data-acts-draft hidden style="display: flex; flex-direction: column; gap: 10px; margin-top: 4px">
                <button type="button" class="t-btn t-btn-ink" data-publish>Publish</button>
                <button type="button" class="t-btn t-btn-paper" data-savedraft>Save draft</button>
              </div>
              <div data-acts-live style="display: flex; flex-direction: column; gap: 10px; margin-top: 4px">
                <button type="button" class="t-btn t-btn-ink" data-savelive>Save changes</button>
                <button type="button" class="t-btn t-btn-paper" data-hidegame>Hide from the site</button>
              </div>
              <div data-acts-hidden hidden style="display: flex; flex-direction: column; gap: 10px; margin-top: 4px">
                <button type="button" class="t-btn t-btn-ink" data-showgame>Show on the site again</button>
                <button type="button" class="t-btn t-btn-paper" data-savehidden>Save changes</button>
              </div>
              <span data-gmsg role="status" class="t-result"></span>
            </div>
            <p class="t-hint2" style="font-size: 12px; line-height: 1.5">Hiding takes the game off the home page and its page. Records stay, and come back when you show it again.</p>
          </aside>
        </form>
'''
open(os.path.join(P,'AdminGameEdit.dc.html'),'w',encoding='utf-8').write(ashell('games','TagTheTop admin: edit game',EDIT_BODY,2710))

# ---------- records (minimal)
REVIEW=[('Pixel Racer',1,'ZZZ','9,999,999','ez','Above the believable score (40,000)','score'),
('Block Stack',3,'YUN','198,400','내일 점심시간에 다시 도전한다','Reported by 3 players','message'),
('Snake',2,'DKN','4,790','[filtered word] 30점 차이','Caught by the word filter','message')]
BOARD=[(1,'PHT','212,300','선영아 사랑해'),(2,'KJW','209,750','한 줄 차이로 졌다 곧 다시 온다'),(3,'YUN','198,400','내일 점심시간에 다시 도전한다'),(4,'AAA','191,120','4줄 지우기만 노리는 사람'),(5,'SSH','186,060','레벨 12의 벽은 생각보다 높았다'),(6,'LEE','181,480','회의 시작 5분 전에 세운 기록'),(7,'MIN','176,200',''),(8,'OHS','171,900','한 판만 더'),(9,'DKN','170,450',''),(10,'JJH','169,800','')]
def qrow(g,rk,ini,sc,msg,why,kind):
    acts=('<button type="button" class="t-chipbtn" data-ok-row>Approve</button><button type="button" class="t-chipbtn" data-rm-row>Remove record</button>' if kind=='score'
          else '<button type="button" class="t-chipbtn" data-ok-row>Keep</button><button type="button" class="t-chipbtn" data-hide-msg>Hide message</button>')
    return '''            <div class="t-qgrid t-row" data-rrow style="min-height: 56px; border-top: 1px solid var(--line); font-size: 13px">
              <span style="font-weight: 700">%s</span><span style="font-weight: 800">#%d</span><span style="display: flex; align-items: center; gap: 6px; font-weight: 800; letter-spacing: 0.04em">%s%s</span><span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span><span data-msg style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span><span class="t-flag">%s</span></span><span style="display: flex; justify-content: flex-end; gap: 8px">%s</span>
            </div>
'''%(g,rk,nat(ini,admin=True),ini,sc,msg,why,acts)
def brow(rk,ini,sc,msg):
    m=msg or '<span style="color: var(--muted)">No message</span>'
    return '''            <div class="t-rgrid t-row" data-rrow style="min-height: 56px; border-top: 1px solid var(--line); font-size: 13px">
              <span style="font-weight: 800">#%d</span><span style="display: flex; align-items: center; gap: 6px; font-weight: 800; letter-spacing: 0.04em">%s%s</span><span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">%s</span><span data-msg style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span style="color: var(--muted)">%s</span><span style="display: flex; justify-content: flex-end; gap: 8px">%s<button type="button" class="t-chipbtn" data-rm-row>Remove</button></span>
            </div>
'''%(rk,nat(ini,admin=True),ini,sc,m,['1 min ago','2 h ago','5 h ago','Yesterday','Yesterday','2 days ago','3 days ago','4 days ago','5 days ago','6 days ago'][rk-1],'<button type="button" class="t-chipbtn" data-hide-msg>Hide message</button>' if msg else '')
REC_BODY='''        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Records</h1>
          <p style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">Check records that look wrong and messages players reported. A removed record can be restored for 30 days.</p>
        </div>
        <section style="display: flex; flex-direction: column; gap: 20px">
          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Needs review <span data-qcount style="font-family: var(--font-ui); font-size: 14px; color: var(--muted)">3</span></h2>
          <div style="background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden" data-queue>
            <div class="t-qgrid" style="height: 32px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page)"><span>Game</span><span>Rank</span><span>Name</span><span style="text-align: right">Score</span><span>Message</span><span>Why</span><span></span></div>
'''+''.join(qrow(*r) for r in REVIEW)+'''            <div data-qempty hidden style="padding: 22px 16px; border-top: 1px solid var(--line); text-align: center; font-weight: 700">Nothing to review.</div>
          </div>
        </section>
        <section style="display: flex; flex-direction: column; gap: 20px; margin-top: 12px">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: -6px">
            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top 10</h2>
            <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700">Game
              <select class="t-input" data-bgame style="height: 40px; font-size: 14px">'''+''.join('<option%s>%s</option>'%(' selected' if g[1]=='Block Stack' else '',g[1]) for g in SEED if g[3] in ('live','new'))+'''</select>
            </label>
          </div>
          <div style="background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden">
            <div class="t-rgrid" style="height: 32px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page)"><span>Rank</span><span>Name</span><span style="text-align: right">Score</span><span>Message</span><span>Set</span><span></span></div>
            <div data-board>
'''+''.join(brow(*r) for r in BOARD)+'''            </div>
          </div>
          <p data-bnote hidden style="margin: 0; font-size: 12px; color: var(--muted)">Prototype: every game shows the Block Stack sample.</p>
        </section>
'''
open(os.path.join(P,'AdminRecords.dc.html'),'w',encoding='utf-8').write(ashell('records','TagTheTop admin: records',REC_BODY,1280))

# ---------- members
# initials, email, sign-in, joined, last seen, records, thrones, status, reports, records sample
MEM=[('PHT','pht@example.com','Google','Nov 14','1 min ago',6,1,'active',0,[('Block Stack',1,'212,300','선영아 사랑해'),('Number Merge',5,'24,960','')]),
('KJW','kjw@example.com','Email','Nov 12','3 min ago',9,2,'active',0,[('Brick Breaker',1,'248,600','이 점수 넘으면 커피 삼'),('Block Stack',2,'209,750','한 줄 차이로 졌다 곧 다시 온다')]),
('YUN','yun@example.com','Apple','Nov 15','5 h ago',7,2,'active',3,[('Number Merge',1,'65,536','2등은 아무도 기억하지 않는다'),('Block Stack',3,'198,400','내일 점심시간에 다시 도전한다')]),
('AAA','aaa@example.com','Google','Nov 13','Yesterday',8,2,'active',0,[('Bubble Shooter',1,'54,100','누가 좀 이겨봐 제발 심심하다'),('Pixel Racer',1,'22,180','브레이크는 장식')]),
('SSH','ssh@example.com','Email','Nov 18','Yesterday',5,1,'active',0,[('Minesweeper',1,'9,870','한 번도 안 찍고 깼음 진짜임')]),
('LEE','lee@example.com','Google','Nov 12','2 days ago',7,2,'active',0,[('Solitaire',1,'7,440','회의 전 한 판'),('Maze Escape',1,'8,240','왼손 법칙이면 된다')]),
('DKN','dkn@example.com','Email','Nov 20','2 h ago',6,1,'muted',1,[('Space Dodger',1,'27,450','운석은 내 친구'),('Snake',2,'4,790','[filtered word] 30점 차이')]),
('MIN','min@example.com','Apple','Nov 21','3 days ago',5,1,'active',0,[('Snake',1,'4,820','꼬리 물기 금지')]),
('OHS','ohs@example.com','Google','Nov 16','4 days ago',6,1,'active',0,[('Tile Match',1,'38,900','눈이 빠질 것 같다')]),
('JJH','jjh@example.com','Email','Nov 25','5 days ago',4,1,'active',0,[('Jump Runner',1,'18,250','손목 나갈 뻔했지만 후회 없음')]),
('HJS','hjs@example.com','Google','Nov 27','6 days ago',5,1,'active',0,[('Word Hunt',1,'12,360','사전은 안 봤음')]),
('ZZZ','zzz@example.com','Email','Dec 7','Yesterday',1,0,'suspended',0,[('Pixel Racer',1,'9,999,999','ez')])]
MLABEL={'active':'Active','muted':'Messages muted','suspended':'Suspended'}
def mcount(st): return sum(1 for m in MEM if m[7]==st)
def mrow(i,m):
    ini,email,how,joined,seen,recs,thr,st,rep_,_=m
    return '''            <div class="t-mgrid t-row t-mrow" data-mrow="%s" role="button" tabindex="0" aria-selected="%s" style="min-height: 56px; border-top: 1px solid var(--line); font-size: 13px">
              <span style="display: flex; align-items: center; gap: 10px; min-width: 0"><span class="t-display" aria-hidden="true" style="flex-shrink: 0; width: 44px; height: 30px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 8px; background: var(--sun); display: flex; align-items: center; justify-content: center; font-size: 13px; letter-spacing: 0.03em">%s</span>%s<span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span></span>
              <span style="color: var(--muted)">%s</span><span style="color: var(--muted)">%s</span><span style="text-align: right; font-weight: 700">%d</span><span style="text-align: right">%s</span><span style="display: flex; justify-content: flex-end">%s</span>
            </div>
'''%(ini,'true' if i==2 else 'false',ini,nat(ini,admin=True),email,joined,seen,recs,('<span class="t-flag">%d</span>'%rep_) if rep_ else '<span style="color: var(--muted)">0</span>','<span class="t-pill" data-s="%s">%s</span>'%(st,'Muted' if st=='muted' else MLABEL[st]))
def mchip(key,label,n,on=False):
    return '          <button type="button" role="tab" class="t-tab" data-mfilter="%s" aria-selected="%s">%s<span class="t-tabn">%d</span></button>\n'%(key,'true' if on else 'false',label,n)
_y=MEM[2]
OPT=lambda xs: ''.join('<option>%s</option>'%x for x in xs)
MEM_BODY='''        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Members</h1>
          <p data-msummary style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">'''+'%d members: %d active, %d muted, %d suspended'%(len(MEM),mcount('active'),mcount('muted'),mcount('suspended'))+'''</p>
        </div>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; border-bottom: 2px solid var(--ink)">
          <div class="t-tabs" role="tablist" aria-label="Filter members" style="flex-grow: 1">
'''+mchip('all','All',len(MEM),True)+mchip('reported','Reported',sum(1 for m in MEM if m[8]))+mchip('muted','Muted',mcount('muted'))+mchip('suspended','Suspended',mcount('suspended'))+'''          </div>
          <label style="flex: 0 1 280px; display: flex; align-items: center; height: 40px; padding: 0 14px; gap: 8px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper)">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
            <input type="search" data-msearch aria-label="Search by initials or email" placeholder="Search by initials or email" style="flex: 1 1 0; min-width: 0; border: 0; background: transparent; font: inherit; color: var(--ink); outline-offset: 6px">
          </label>
        </div>
        <div style="display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; align-items: start">
          <div style="background: var(--paper); border: 2px solid var(--ink); border-radius: 16px; overflow: hidden">
            <div class="t-mgrid" style="height: 34px; font-size: 12px; font-weight: 600; color: var(--muted); background: var(--page)"><span>Member</span><span>Joined</span><span>Last seen</span><span style="text-align: right">Records</span><span style="text-align: right">Reports</span><span style="text-align: right">Status</span></div>
            <div data-mlist>
'''+''.join(mrow(i,m) for i,m in enumerate(MEM))+'''            </div>
            <div data-mempty hidden style="padding: 28px 16px; border-top: 1px solid var(--line); text-align: center; font-weight: 700">No members match.</div>
          </div>

          <aside data-mdetail class="t-acard" style="position: sticky; top: 24px; gap: 14px">
            <div style="display: flex; align-items: center; gap: 12px">
              <span class="t-display" data-md-ini aria-hidden="true" style="flex-shrink: 0; width: 64px; height: 48px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 12px; background: var(--sun); display: flex; align-items: center; justify-content: center; font-size: 20px; letter-spacing: 0.03em">'''+_y[0]+'''</span>
              <div style="min-width: 0; display: flex; flex-direction: column; gap: 4px; align-items: flex-start">
                <span data-md-email style="font-weight: 700; overflow-wrap: anywhere">'''+_y[1]+'''</span>
                <span class="t-pill" data-s="active" data-md-pill>Active</span>
              </div>
            </div>
            <div>
              <div class="t-kv" style="border-top-color: var(--ink)"><span>Sign-in</span><span data-md-how style="font-weight: 600">'''+_y[2]+'''</span></div>
              <div class="t-kv"><span>Joined</span><span data-md-joined style="font-weight: 600">'''+_y[3]+'''</span></div>
              <div class="t-kv"><span>Last seen</span><span data-md-seen style="font-weight: 600">'''+_y[4]+'''</span></div>
              <div class="t-kv"><span>Records</span><span data-md-recs style="font-weight: 600">7 records, 2 thrones</span></div>
            </div>
            <div data-md-reports class="t-flag" style="align-self: flex-start">Reported by 3 players</div>
            <div data-md-list style="display: flex; flex-direction: column; font-size: 13px">
'''+''.join('              <div style="padding: 8px 0; border-top: 1px solid var(--line)"><div style="display: flex; justify-content: space-between; gap: 8px; font-weight: 700"><span>%s #%d</span><span style="font-variant-numeric: tabular-nums">%s</span></div><div style="color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</div></div>\n'%(g,r,sc,msg or 'No message') for g,r,sc,msg in _y[9])+'''            </div>
            <a href="AdminRecords.dc.html" class="t-link" style="align-self: flex-start; font-size: 13px">Open Records</a>

            <div data-md-act style="display: flex; flex-direction: column; gap: 10px; padding-top: 14px; border-top: 2px solid var(--ink)">
              <label class="t-field" style="font-size: 13px">Action
                <select class="t-input" data-md-kind style="height: 38px; font-size: 13px"><option value="muted">Mute messages</option><option value="suspended">Suspend account</option></select>
              </label>
              <p data-md-explain class="t-hint2">Records still count, but this member's messages are not shown.</p>
              <div style="display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 8px">
                <label class="t-field" style="font-size: 13px">Reason<select class="t-input" data-md-reason style="height: 38px; font-size: 13px">'''+OPT(['Offensive message','Offensive initials','Score tampering','Spam or ads','Other'])+'''</select></label>
                <label class="t-field" style="font-size: 13px">For<select class="t-input" data-md-len style="height: 38px; font-size: 13px">'''+OPT(['7 days','30 days','Until lifted'])+'''</select></label>
              </div>
              <button type="button" class="t-btn t-btn-ink" data-md-apply style="height: 40px; font-size: 14px">Apply</button>
            </div>
            <div data-md-held hidden style="display: flex; flex-direction: column; gap: 10px; padding-top: 14px; border-top: 2px solid var(--ink)">
              <p data-md-heldtext style="font-size: 13px; font-weight: 600">Suspended for score tampering until lifted.</p>
              <button type="button" class="t-btn t-btn-paper" data-md-lift style="height: 40px; font-size: 14px">Lift it</button>
            </div>
            <div style="display: flex; flex-direction: column; gap: 10px">
              <button type="button" class="t-textbtn" data-md-del style="align-self: flex-start; color: #b3134f; font-size: 13px">Delete account</button>
              <div data-md-confirm hidden style="padding: 12px; border: 2px solid var(--ink); border-radius: 10px; background: #ffe1ee; font-size: 13px; display: flex; flex-direction: column; gap: 10px">
                <span style="font-weight: 600">This removes the account and takes its records off every board. It can't be undone.</span>
                <span style="display: flex; flex-wrap: wrap; gap: 8px"><button type="button" class="t-btn t-btn-ink" data-md-delyes style="height: 36px; padding: 0 12px; font-size: 13px; box-shadow: none">Delete for good</button><button type="button" class="t-btn t-btn-paper" data-md-delno style="height: 36px; padding: 0 12px; font-size: 13px; box-shadow: none">Keep</button></span>
              </div>
            </div>
            <span data-md-msg role="status" class="t-result"></span>
          </aside>
        </div>
        <script type="application/json" data-mseed>'''+json.dumps([dict(ini=m[0],email=m[1],how=m[2],joined=m[3],seen=m[4],recs=m[5],thrones=m[6],status=m[7],reports=m[8],list=m[9],held=('Score tampering|Until lifted' if m[7]=='suspended' else 'Offensive message|7 days' if m[7]=='muted' else '')) for m in MEM],ensure_ascii=False)+'''</script>
'''
open(os.path.join(P,'AdminMembers.dc.html'),'w',encoding='utf-8').write(ashell('members','TagTheTop admin: members',MEM_BODY,1100))

# ---------- home page settings
HSL=[('Launch week','Every throne\nis empty','Set the first record in any game and your name and message go on top.','Pick a game','#games','var(--sun)'),
('New games','3 new games,\n0 champions','Sudoku, Memory Match and Pinball just arrived. The first record takes the top.','Play the new games','#games','var(--mint)'),
('Share your rank','Say it\nfrom the top','Take a rank, write your message, and send the card to your friends.','See the Hall of Fame','HallOfFame.dc.html','var(--pink)')]
SM='height: 38px; font-size: 13px'
def hslide(i,tag,hd,tx,btn,href,bg):
    return '''          <div class="t-acard" data-slide="%d" style="gap: 12px">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
              <h3 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">Slide %d</h3>
              <label class="t-check" style="font-size: 13px"><input type="checkbox" data-f="on" checked><span>Show this slide</span></label>
            </div>
            <div style="display: flex; align-items: center; gap: 16px">
              <span data-simg aria-hidden="true" style="flex-shrink: 0; width: 256px; height: 80px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: %s; background-size: cover; background-position: center"></span>
              <div style="display: flex; flex-direction: column; gap: 8px">
                <span class="t-hint2">2560×800. Keep the middle 1200 clear on the left for the words and on the right for Live records. Without an image the slide keeps its plain color.</span>
                <span style="display: flex; align-items: center; gap: 14px"><label class="t-btn t-btn-paper t-smallbtn"><input class="t-pr" type="file" accept="image/png,image/jpeg,image/webp" data-sfile>Upload image</label><button type="button" class="t-textbtn" data-sclear hidden style="font-size: 13px">Remove image</button></span>
                <span class="t-err" data-serr role="alert"></span>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 12px">
              <label class="t-field" style="font-size: 13px">Label<input class="t-input" data-f="tag" value="%s" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Heading, up to 2 lines<textarea class="t-input" data-f="head" rows="2" style="height: auto; padding: 8px 14px; font-size: 13px; line-height: 1.4; resize: none">%s</textarea></label>
            </div>
            <label class="t-field" style="font-size: 13px">Text<input class="t-input" data-f="text" value="%s" style="%s"></label>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 150px 150px; gap: 12px">
              <label class="t-field" style="font-size: 13px">Button<input class="t-input" data-f="btn" value="%s" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Button goes to<input class="t-input" data-f="href" value="%s" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Show from<input class="t-input" type="date" data-f="from" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Until<input class="t-input" type="date" data-f="until" style="%s"></label>
            </div>
          </div>
'''%(i,i,bg,tag,SM,hd,tx,SM,btn,SM,href.replace('HallOfFame.dc.html','hall-of-fame.html'),SM,SM,SM)
STEP='width: 36px; height: 36px; padding: 0; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); font: inherit; font-size: 18px; font-weight: 700; color: var(--ink); cursor: pointer'
def hslide1(i,tag,hd,tx,btn,href,bg):
    return """            <div data-slide="%d" style="display: flex; flex-direction: column; gap: 12px; padding-top: 16px; border-top: 1px solid var(--line)">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
              <h3 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">Slide %d</h3>
              <button type="button" data-sdel aria-label="Delete slide %d" style="height: 34px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); font: inherit; font-size: 13px; font-weight: 700; color: var(--ink); cursor: pointer"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 3h4M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>Delete</button>
            </div>
            <div style="display: flex; align-items: center; gap: 16px">
              <span data-simg aria-hidden="true" style="flex-shrink: 0; width: 256px; height: 80px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: %s; background-size: cover; background-position: center"></span>
              <div style="display: flex; flex-direction: column; gap: 8px">
                <span class="t-hint2">2560×800. Keep the middle 1200 clear on the left for the words and on the right for Live records. Without an image the slide keeps its plain color.</span>
                <span style="display: flex; align-items: center; gap: 14px"><label class="t-btn t-btn-paper t-smallbtn"><input class="t-pr" type="file" accept="image/png,image/jpeg,image/webp" data-sfile>Upload image</label><button type="button" class="t-textbtn" data-sclear hidden style="font-size: 13px">Remove image</button></span>
                <span class="t-err" data-serr role="alert"></span>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 12px">
              <label class="t-field" style="font-size: 13px">Label<input class="t-input" data-f="tag" value="%s" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Heading, up to 2 lines<textarea class="t-input" data-f="head" rows="2" style="height: auto; padding: 8px 14px; font-size: 13px; line-height: 1.4; resize: none">%s</textarea></label>
            </div>
            <label class="t-field" style="font-size: 13px">Text<input class="t-input" data-f="text" value="%s" style="%s"></label>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px">
              <label class="t-field" style="font-size: 13px">Button<input class="t-input" data-f="btn" value="%s" style="%s"></label>
              <label class="t-field" style="font-size: 13px">Button goes to<input class="t-input" data-f="href" value="%s" style="%s"></label>
            </div>
            </div>
"""%(i,i,i,bg,tag,SM,hd,tx,SM,btn,SM,href.replace('HallOfFame.dc.html','hall-of-fame.html'),SM)
def hslides(items):
    return """          <div class="t-acard" data-slides style="gap: 16px">
            <div style="display: flex; align-items: center; gap: 14px">
              <span id="hs-count" style="font-size: 13px; font-weight: 700">Number of slides</span>
              <span role="group" aria-labelledby="hs-count" style="display: flex; align-items: center; gap: 8px">
                <button type="button" data-sminus aria-label="Remove the last slide" style="%s">−</button>
                <output data-scount aria-live="polite" style="min-width: 28px; text-align: center; font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums">%d</output>
                <button type="button" data-splus aria-label="Add a slide" style="%s">+</button>
              </span>
              <label style="margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700">Change slide every<input class="t-input" type="number" min="0" max="60" value="6" data-h="auto" style="width: 72px; height: 38px; font-size: 13px">seconds, 0 to stop</label>
            </div>
%s          </div>
"""%(STEP,len(items),STEP,''.join(hslide1(k+1,*x) for k,x in enumerate(items)))
def hbanner(key,name):
    return '''          <div class="t-acard" data-banner="%s" style="gap: 12px">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
              <h3 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">%s <span style="font-family: var(--font-ui); font-size: 13px; font-weight: 600; color: var(--muted)">300×250</span></h3>
              <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700">Shows<select class="t-input" data-f="type" style="%s"><option value="network">Ad network</option><option value="image">My own banner</option><option value="off">Nothing</option></select></label>
            </div>
            <div data-b-network><label class="t-field" style="font-size: 13px">Ad code from the network<textarea class="t-input" data-f="code" rows="2" placeholder="Paste the code the ad network gave you" style="height: auto; padding: 8px 14px; font-family: var(--font-mono); font-size: 12px; line-height: 1.4; resize: vertical"></textarea></label></div>
            <div data-b-image hidden style="display: flex; align-items: flex-start; gap: 16px">
              <span data-bimg aria-hidden="true" style="flex-shrink: 0; width: 120px; height: 100px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: %s; background-size: cover; background-position: center"></span>
              <div style="flex-grow: 1; display: grid; grid-template-columns: minmax(0, 1fr) 150px 150px; gap: 12px; align-items: end">
                <label class="t-field" style="font-size: 13px">Opens this address<input class="t-input" data-f="href" placeholder="https://…" style="%s"></label>
                <label class="t-field" style="font-size: 13px">Show from<input class="t-input" type="date" data-f="from" style="%s"></label>
                <label class="t-field" style="font-size: 13px">Until<input class="t-input" type="date" data-f="until" style="%s"></label>
                <span style="grid-column: 1 / -1; display: flex; align-items: center; gap: 14px"><label class="t-btn t-btn-paper t-smallbtn"><input class="t-pr" type="file" accept="image/png,image/jpeg,image/webp" data-bfile>Upload banner</label><span class="t-err" data-berr role="alert"></span></span>
              </div>
            </div>
          </div>
'''%(key,name,SM,STRIPE,SM,SM,SM)
HOME_BODY='''        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Home page</h1>
          <p style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">The images at the top, how the game list is laid out, and the banners.</p>
        </div>
        <div data-hform style="display: flex; flex-direction: column; gap: 32px">
        <section style="display: flex; flex-direction: column; gap: 20px">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: -6px">
            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top images</h2>
          </div>
'''+hslides(HSL)+'''        </section>
        <section style="display: flex; flex-direction: column; gap: 20px">
          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Game list</h2>
          <div class="t-acard" style="gap: 12px">
            <div style="display: grid; grid-template-columns: 220px 280px minmax(0, 1fr); gap: 16px; align-items: end">
              <label class="t-field" style="font-size: 13px">Games on the first screen<select class="t-input" data-h="perPage" style="'''+SM+'''"><option>12</option><option selected>18</option><option>24</option><option>30</option></select></label>
              <label class="t-field" style="font-size: 13px">Order<select class="t-input" data-h="sort" style="'''+SM+'''"><option value="listed">As listed in All games</option><option value="newest">Newest first</option><option value="played">Most played first</option></select></label>
              <p class="t-hint2" style="padding-bottom: 10px">3 thumbnails per row, at a fixed 219×123. The rest open with Show more games.</p>
            </div>
          </div>
        </section>
        <section style="display: flex; flex-direction: column; gap: 20px">
          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Banners</h2>
'''+hbanner('home','Home page')+hbanner('game','Game pages')+hbanner('hof','Hall of Fame')+'''        </section>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px">
          <button type="button" class="t-btn t-btn-ink" data-hsave>Save</button>
          <button type="button" class="t-textbtn" data-hreset style="font-size: 13px">Back to the defaults</button>
          <span data-hstatus role="status" style="font-size: 13px; font-weight: 700"></span>
        </div>
        </div>
'''
open(os.path.join(P,'AdminHome.dc.html'),'w',encoding='utf-8').write(ashell('home','TagTheTop admin: home page',HOME_BODY,2400))
# ---------- settings: record rules and sharing
NUM='width: 96px; height: 38px; font-size: 13px; text-align: right'
TRASH='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 3h4M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>'
ICONBTN='width: 34px; height: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); color: var(--ink); cursor: pointer'
def setrow(label,hint,control,last=False):
    return '''            <div style="display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 56px; padding: 8px 0;%s">
              <span style="min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 14px; font-weight: 700">%s</span><span class="t-hint2">%s</span></span>
              <span style="flex-shrink: 0; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600">%s</span>
            </div>
'''%('' if last else ' border-bottom: 1px solid var(--line)',label,hint,control)
def gamerow(title,sec,limit,last=False):
    return '''            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 150px 190px; align-items: center; gap: 16px; min-height: 52px;%s font-size: 13px">
              <span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>
              <span style="display: flex; align-items: center; gap: 8px"><input class="t-input" type="number" min="0" value="%s" aria-label="Shortest round for %s, in seconds" style="width: 80px; height: 36px; font-size: 13px; text-align: right">sec</span>
              <span>%s</span>
            </div>
'''%('' if last else ' border-bottom: 1px solid var(--line);',title,sec,title,
     ('<input class="t-input" value="%s" aria-label="Review limit for %s" style="width: 100%%; height: 36px; font-size: 13px; text-align: right">'%(limit,title)) if limit else ('<input class="t-input" placeholder="Not set" aria-label="Review limit for %s" style="width: 100%%; height: 36px; font-size: 13px; text-align: right; border-color: var(--pink)">'%title))
def placerow(name,on,note,extra='',last=False):
    return '''            <div style="display: grid; grid-template-columns: 150px 90px minmax(0, 1fr); align-items: center; gap: 16px; min-height: 52px;%s font-size: 13px">
              <span style="font-weight: 700">%s</span>
              <label class="t-check" style="align-items: center"><input type="checkbox"%s><span>Show</span></label>
              <span style="display: flex; align-items: center; gap: 10px; min-width: 0; color: var(--muted)">%s%s</span>
            </div>
'''%('' if last else ' border-bottom: 1px solid var(--line);',name,' checked' if on else '',note,extra)
def firstsel(pick):
    return '<select class="t-input" aria-label="First choice" style="width: 170px; height: 38px; font-size: 13px">'+''.join('<option%s>%s</option>'%(' selected' if x==pick else '',x) for x in ['WhatsApp','X','Facebook','Telegram','LINE','KakaoTalk'])+'</select>'
def countryrow(codes,pick,last=False):
    return '''            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 170px 34px; align-items: center; gap: 12px; min-height: 52px;%s">
              <input class="t-input" value="%s" aria-label="Country codes" style="height: 38px; font-size: 13px; letter-spacing: 0.04em">
              %s
              <button type="button" aria-label="Delete this rule" style="%s">%s</button>
            </div>
'''%('' if last else ' border-bottom: 1px solid var(--line);',codes,firstsel(pick),ICONBTN,TRASH)
H2=lambda t: '          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">%s</h2>\n'%t
H3=lambda t,note='': '            <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px"><h3 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">%s</h3><span class="t-hint2">%s</span></div>\n'%(t,note)
SETTINGS_BODY='''        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Settings</h1>
          <p style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">Rules for records and how sharing works. They apply to the whole site.</p>
        </div>
        <section style="display: flex; flex-direction: column; gap: 20px">
'''+H2('Records and fair play')+'''          <div class="t-acard" style="gap: 6px">
'''+H3('Limits')+setrow('Scores a member can register in an hour','More than this is refused until the hour passes.','<input class="t-input" type="number" min="1" max="500" value="30" aria-label="Scores per hour" style="'+NUM+'">an hour')+setrow('Game starts from one connection in a minute','Stops a script from starting rounds over and over.','<input class="t-input" type="number" min="1" max="500" value="30" aria-label="Game starts per minute" style="'+NUM+'">a minute')+setrow('Shortest round that counts, for new games','A score that arrives sooner is refused. Each game can have its own below.','<input class="t-input" type="number" min="0" max="600" value="3" aria-label="Shortest round in seconds" style="'+NUM+'">sec',True)+'''          </div>
          <div class="t-acard" style="gap: 6px">
'''+H3('Per game','A score beyond the review limit waits for you in Records')+'''            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 150px 190px; align-items: center; gap: 16px; height: 32px; margin-top: 6px; padding: 0 0 0; border-bottom: 1px solid var(--line); font-size: 12px; font-weight: 700; color: var(--muted)"><span>Game</span><span>Shortest round</span><span>Review limit</span></div>
'''+gamerow('2048','3','')+gamerow('Brick Breaker','3','300,000')+gamerow('Block Stack','5','250,000')+gamerow('Minesweeper','10','999',True)+'''            <p class="t-hint2" style="margin: 6px 0 0">1 game has no review limit. Until it has one, any score goes straight on its board.</p>
          </div>
          <div class="t-acard" style="gap: 12px">
'''+H3('Message filter')+'''            <label class="t-check" style="align-items: center; font-size: 14px; font-weight: 700"><input type="checkbox" checked><span>Check messages and initials against the lists below</span></label>
            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 16px">
              <label class="t-field" style="font-size: 13px">Blocked words, one per line<textarea class="t-input" rows="5" style="height: auto; padding: 8px 14px; font-size: 13px; line-height: 1.5; resize: vertical">badword
anotherword
스팸</textarea></label>
              <label class="t-field" style="font-size: 13px">Blocked initials, one per line<textarea class="t-input" rows="5" style="height: auto; padding: 8px 14px; font-size: 13px; line-height: 1.5; letter-spacing: 0.08em; resize: vertical">XXX
ADM</textarea></label>
            </div>
            <p class="t-hint2" style="margin: 0">A record with a blocked word is registered without its message. Blocked initials are refused at sign-up and in Account. Capital and small letters count as the same.</p>
          </div>
        </section>
        <section style="display: flex; flex-direction: column; gap: 20px; margin-top: 12px">
'''+H2('Sharing')+'''          <div class="t-acard" style="gap: 6px">
'''+H3('Places to share','Shown in the Share to list')+placerow('X','1','Opens the post window with the text and the link')+placerow('Facebook','1','Opens the share window with the link')+placerow('WhatsApp','1','Opens the send window')+placerow('LINE','1','Opens the send window')+placerow('Telegram','1','Opens the send window')+placerow('KakaoTalk','','JavaScript key','<input class="t-input" placeholder="Paste the key from Kakao Developers" aria-label="Kakao JavaScript key" style="flex: 1 1 0; min-width: 0; height: 36px; font-size: 13px">')+placerow('Instagram','1','Saves the picture and copies the text')+placerow('TikTok','1','Saves the picture and copies the text',last=True)+'''          </div>
          <div class="t-acard" style="gap: 6px">
'''+H3('First choice by country','Every place stays in the list; this only sets the one on top')+setrow('Everywhere else','Used when no rule below matches.',firstsel('WhatsApp'))+'''            <div style="display: grid; grid-template-columns: minmax(0, 1fr) 170px 34px; align-items: center; gap: 12px; height: 32px; border-bottom: 1px solid var(--line); font-size: 12px; font-weight: 700; color: var(--muted)"><span>Countries, two-letter codes with commas</span><span>First choice</span><span></span></div>
'''+countryrow('KR','KakaoTalk')+countryrow('JP, TW, TH','LINE')+countryrow('RU, UA, BY, KZ, UZ, IR','Telegram')+countryrow('US, CA','X',True)+'''            <div style="display: flex; align-items: center; gap: 14px; margin-top: 8px"><button type="button" class="t-btn t-btn-paper t-smallbtn">Add a rule</button><span class="t-hint2">A place that is not shown falls back to the next one in the list.</span></div>
          </div>
          <div class="t-acard" style="gap: 12px">
'''+H3('Words','{game} {rank} {score} {initials} are filled in')+'''            <label class="t-field" style="font-size: 13px">Card message when a record has none<input class="t-input" value="Beat this if you can" maxlength="20" style="'''+SM+'''"></label>
            <label class="t-field" style="font-size: 13px">Share text for #1<input class="t-input" value="👑 #1 in {game}, {score}. Beat this if you can." style="'''+SM+'''"></label>
            <label class="t-field" style="font-size: 13px">Share text for other ranks<input class="t-input" value="#{rank} in {game}, {score}. Beat this if you can." style="'''+SM+'''"></label>
            <p class="t-hint2" style="margin: 0">The record link is added after the text.</p>
          </div>
        </section>
        <div style="position: sticky; bottom: 0; z-index: 3; margin: 0 -8px; padding: 14px 8px; background: var(--page); display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px">
          <button type="button" class="t-btn t-btn-ink">Save</button>
          <button type="button" class="t-textbtn" style="font-size: 13px">Back to the defaults</button>
          <span role="status" style="font-size: 13px; font-weight: 700"></span>
        </div>
'''
open(os.path.join(P,'AdminSettings.dc.html'),'w',encoding='utf-8').write(ashell('settings','TagTheTop admin: settings',SETTINGS_BODY,2700))
print('admin written')
