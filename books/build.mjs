import {readFileSync as read,writeFileSync as write,readdirSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {render} from './book.mjs';

const root='_site',weeks={},iso=/^20\d\d-\d\d-\d\d$/;
const src='_data/weeks';
for(const file of readdirSync(src).filter(s=>s.endsWith('.json')).sort()){
 const data=JSON.parse(read(src+'/'+file,'utf8'));
 assert(iso.test(data.end)&&file===data.end+'.json'&&iso.test(data.start)&&iso.test(data.checked));
 assert.equal(Date.parse(data.end)-Date.parse(data.start),6*86400000);
 assert.equal(data.url,'https://agent-hub-community.github.io/newspaper/weeks/'+data.end+'/');
 assert(Number.isInteger(data.count)&&data.count>0);
 for(const track of ['cs','em']){
  const d=data[track]; assert(d.lead&&d.change&&d.watch?.text&&d.watch.title&&Array.isArray(d.items)&&d.items.length<=5);
  for(const item of d.items){
   for(const k of 'id title field level kit reason fact linktype week deep output limit prompt signal source'.split(' '))assert(typeof item[k]==='string'&&item[k].trim(),file+': '+k);
   for(const v of [item.r,item.p])assert(v.length===3&&v.every((n,j)=>Number.isInteger(n)&&n>=0&&n<=[2,2,1][j]));
   assert(item.links.length>=2 && item.links.every(([k,u])=>k&&new URL(u).protocol==='https:'));
   assert(item.source.startsWith(data.url));
  }
 }
 weeks[data.end]=data;
}
const issues=Object.values(weeks).reverse();
assert(issues.length);
mkdirSync(root,{recursive:true});
for(const file of ['index.html','favicon.svg'])copyFileSync(file,root+'/'+file);
write(root+'/archive.json',JSON.stringify(weeks));
for (const t of ['cs','em']){
 const folder=root+'/'+t;
 mkdirSync(folder,{recursive:true});
 const page=read(t+'/index.html','utf8');
 const {cs,em,...base}=issues[0];
 const json=JSON.stringify([{...base,track:t,...(t==='cs'?cs:em)}]).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 const html=page.replace(/(<script id="archive" type="application\/json">)[\s\S]*?(<\/script>)/,(_,start,end)=>start+json+end);
 assert(html.includes(json)&&html.includes('id="pdf"'));
 write(folder+'/index.html',html);
}
const binary=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(x=>existsSync(x));
assert(binary,'Install Chrome or specify CHROME_BIN');
const chrome=await chromium.launch({executablePath:binary,headless:true});
try{
 const ctx=await chrome.newContext({javaScriptEnabled:false,offline:true,viewport:{width:480,height:848}});
 const page=await ctx.newPage();
 await page.emulateMedia({media:'print'});
 for(const issue of issues){
  const dir=root+'/pdf/'+issue.end;
  mkdirSync(dir,{recursive:true});
  for(const t of ['cs','em']){
   await page.setContent(render(issue,t));
   const layout=await page.evaluate(async()=>{
    await document.fonts.ready;
    return Array.from(document.querySelectorAll('section'),el=>{
     const space=()=>el.getBoundingClientRect().bottom-el.lastElementChild.getBoundingClientRect().bottom;
     for(const cl of ['fit1','fit2','fit3']){
      if(space()>=20&&el.scrollWidth<=el.clientWidth)break;
      el.classList.add(cl);
     }
     if(space()<18||el.scrollWidth>el.clientWidth+1)throw new Error('Overflow at '+el.id+' ('+space()+')');
     return el.className;
    });
   });
   console.log(issue.end,t,layout.length,'pages',layout.filter(x=>x.includes('fit')));
   await page.pdf({path:dir+'/'+t+'.pdf',printBackground:true,preferCSSPageSize:true,outline:true,tagged:true});
  }
 }
}finally{await chrome.close()}
