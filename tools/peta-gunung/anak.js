const {chromium}=require('playwright');const fs=require('fs');
const DAFTAR=[
 ['a1',{kulit:'#F2C29B',baju:'#3F8CF5',celana:'#2B3A67',rambut:'#2A1B12',peci:'#1B1B1B'},'lompat',0.3],
 ['a2',{kulit:'#E8B48C',baju:'#FF6FA8',celana:'#FF6FA8',jilbab:'#FFFFFF'},'lambai',-0.3],
 ['a3',{kulit:'#D9A07A',baju:'#FFC233',celana:'#5A4632',rambut:'#1E140E',peci:'#FFFFFF'},'sorak',0.2],
 ['a4',{kulit:'#F2C29B',baju:'#2FB57C',celana:'#2FB57C',jilbab:'#7A6BF2'},'lompat',-0.4],
 ['a5',{kulit:'#E3A982',baju:'#FF5A5F',celana:'#2B3A67',rambut:'#2A1B12'},'jalan',0.9],
 ['a6',{kulit:'#EDB892',baju:'#22B8CF',celana:'#22B8CF',jilbab:'#FFC233'},'sorak',0],
];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
p.on('pageerror',e=>console.log('err',e.message));
await p.goto('http://localhost:8124/anak.html');await p.waitForFunction(()=>window.SIAP);
fs.mkdirSync('/tmp/three/anak',{recursive:true});
for(const [n,o,t,r] of DAFTAR){const d=await p.evaluate(([o,t,r])=>buat(o,t,r),[o,t,r]);fs.writeFileSync('/tmp/three/anak/'+n+'.webp',Buffer.from(d.split(',')[1],'base64'));console.log(n,t);}
await b.close();})();
