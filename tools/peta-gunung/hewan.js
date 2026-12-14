const {chromium}=require('playwright');const fs=require('fs');
const K={
 a1:[{kulit:'#F2C29B',baju:'#3F8CF5',celana:'#2B3A67',rambut:'#2A1B12',peci:'#1B1B1B'},'lompat',0.3],
 a2:[{kulit:'#E8B48C',baju:'#FF6FA8',celana:'#FF6FA8',jilbab:'#FFFFFF'},'lambai',-0.3],
 a3:[{kulit:'#D9A07A',baju:'#FFC233',celana:'#5A4632',rambut:'#1E140E',peci:'#FFFFFF'},'sorak',0.2],
 a4:[{kulit:'#F2C29B',baju:'#2FB57C',celana:'#2FB57C',jilbab:'#7A6BF2'},'lompat',-0.4],
 a5:[{kulit:'#E3A982',baju:'#FF5A5F',celana:'#2B3A67',rambut:'#2A1B12'},'jalan',1.2],
 a6:[{kulit:'#EDB892',baju:'#22B8CF',celana:'#22B8CF',jilbab:'#FFC233'},'sorak',0],
};
const only=process.argv.slice(2);
const L=[...Object.entries(K).map(([n,a])=>[n,'anak',a]),...['ayunan','jungkat','dino','gajah','jerapah','kelinci','ikan','bebek'].map(n=>[n,n,[]])].filter(x=>!only.length||only.includes(x[0]));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
p.on('pageerror',e=>console.log('err',e.message));p.on('console',m=>{if(m.type()==='error')console.log('c',m.text())});
await p.goto('http://localhost:8124/hewan.html');await p.waitForFunction(()=>window.SIAP);
fs.mkdirSync('/tmp/three/sprite',{recursive:true});const ext={};
for(const [n,m,a] of L){const d=await p.evaluate(([m,a])=>buat(m,a),[m,a]);ext[n]=d.ext;fs.writeFileSync('/tmp/three/sprite/'+n+'.webp',Buffer.from(d.url.split(',')[1],'base64'));}
console.log(JSON.stringify(ext));await b.close();})();
