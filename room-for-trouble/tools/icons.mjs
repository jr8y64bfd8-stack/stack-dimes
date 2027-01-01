// Run from room-for-trouble with the same Playwright installation as the page tests.
// Exports stay outside the game. The 1024px masters are opaque, with square corners.
import {chromium} from 'playwright';
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const out=process.argv[2];
if (!out) throw Error('Supply an output folder, e.g. node tools/icons.mjs /tmp/icons');
const browser=await chromium.launch({executablePath:process.env.CHROME});
try {
  const p=await browser.newPage();
  await p.setContent('<!doctype html><body style="margin:0"></body>');
  await p.addScriptTag({path:resolve('conductor.js')});
  for(const theme of await p.evaluate(()=>Object.keys(stationArt.colors))) {
    const dir=resolve(out,theme);
    mkdirSync(dir,{recursive:true});
    const svg=await p.evaluate(name=>stationArt.icon(name),theme);
    writeFileSync(resolve(dir,theme+'.svg'),svg);
    await p.evaluate(svg=>document.body.innerHTML=svg,svg);
    // Home Screen, Spotlight, notifications and settings. Both phone and tablet.
    const images=[],sizes=new Set([512,192,64,32,16]);
    for(const [idiom,points,scales] of [
      ['iphone',[20,29,40,60],[2,3]],
      ['ipad',[20,29,40,76],[1,2]],
      ['ipad',[83.5],[2]],
      ['ios-marketing',[1024],[1]],
    ]) for(const pt of points) for(const scale of scales) {
      sizes.add(pt*scale);
      images.push({idiom,size:pt+'x'+pt,scale:scale+'x',filename:theme+'-'+pt*scale+'.png'});
    }
    for(const size of sizes) {
      await p.setViewportSize({width:size,height:size});
      await p.evaluate(px=>{
        const svg=document.querySelector('svg');
        svg.setAttribute('width',px);
        svg.setAttribute('height',px);
      },size);
      await p.screenshot({path:resolve(dir,theme+'-'+size+'.png')});
    }
    const catalog=resolve(dir,theme+'.appiconset');
    mkdirSync(catalog,{recursive:true});
    for(const filename of new Set(images.map(img=>img.filename))) {
      copyFileSync(resolve(dir,filename),resolve(catalog,filename));
    }
    writeFileSync(resolve(catalog,'Contents.json'),JSON.stringify({images,info:{author:'xcode',version:1}},null,2)+'\n');
  }
} finally {await browser.close()}
