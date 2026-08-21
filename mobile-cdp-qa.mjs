import fs from 'node:fs';
const targets = await fetch('http://127.0.0.1:9223/json').then(r=>r.json());
const target = targets.find(t=>t.type==='page');
if (!target) throw new Error('No Chrome page target');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
let id=0; const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(new Error(JSON.stringify(m.error))):resolve(m.result)}};
function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))})}
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true,screenWidth:390,screenHeight:844});
await send('Page.navigate',{url:'https://synthara-ai.vercel.app/'});
await new Promise(r=>setTimeout(r,2500));
const metrics=await send('Runtime.evaluate',{expression:`JSON.stringify({innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,bodyScrollWidth:document.body.scrollWidth,card:(()=>{const r=document.querySelector('.hero-agent-card').getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}})(),buttons:(()=>{const r=document.querySelector('.hero-actions').getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}})()})`,returnByValue:true});
const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
fs.writeFileSync('/Users/numbers/synthara-ai-site/agent-card-mobile-cdp-qa.png',Buffer.from(shot.data,'base64'));
console.log(metrics.result.value);
ws.close();
