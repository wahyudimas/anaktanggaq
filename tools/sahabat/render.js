// Render sprite 16 bingkai (256 px) untuk koleksi Sahabat Kiko.
// Pakai: salin tangga-pintar/vendor/three.module.min.js ke folder ini sebagai three.module.js,
// jalankan  python3 -m http.server 8125  di folder ini, lalu  node render.js [nama...]
const {chromium}=require('playwright');const fs=require('fs');
const SEMUA=['dino','kelinci','trex','bebek','unta','tricera','gajah','lebah','stego','sapi','semut','ptero','kuda','hudhud','kura','jerapah','ikanbesar'];
const pilih=process.argv.slice(2).length?process.argv.slice(2):SEMUA;
const keluar=process.env.KELUAR||'/tmp/sahabat';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
p.on('pageerror',e=>console.log('err',e.message));
await p.goto('http://localhost:8125/sahabat.html');await p.waitForFunction(()=>window.SIAP);
fs.mkdirSync(keluar,{recursive:true});
for(const n of pilih){const d=await p.evaluate(n=>buat(n,[]),n);fs.writeFileSync(keluar+'/'+n+'.webp',Buffer.from(d.url.split(',')[1],'base64'));console.log('ok',n);}
await b.close();})();
