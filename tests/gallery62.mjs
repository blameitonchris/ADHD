import {chromium} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'
const steps={
 today:'Today · Quick actions',
 planner:'Planner · Add task',
 'new-trip':'Shopping · New shopping trip',
 list:'Shopping · Add an item at Walmart',
 save:'Shopping · Save outing',
 checks:'Shopping · Check off Paper towels',
 focus:'Focus · Quick focus',
 project:'Projects · Start a project',
 backups:'Settings · Protect your information',
 timeline:'Today · Read your day',
 navigation:'Main navigation · Show Me Around',
 invitation:'Welcome · Optional invitation',
 hub:'Find your direction · Tour choices',
 chapters:'Choose an individual chapter',
 directory:'What’s New · Feature directory',
 resume:'Continue My Tour · Saved place',
 complete:'Complete Guided Tour · Finish'
}
const pages=Object.entries(steps).map(([id,title],index)=>`<section>
<header>ADHD &nbsp; / &nbsp; ALL DAYS HAVE DIRECTION &nbsp; &nbsp; · &nbsp; &nbsp; 6.2 <span>${index<10?'SPOTLIGHT':'DISCOVERY'} &nbsp; / &nbsp; ${index+1} OF 17</span></header>
<h1>${title}</h1><div>${[[320,568,'Light · Larger text'],[375,812,'Dark'],[390,844,'Light'],[430,932,'Dark · Larger text']].map(([w,h,theme])=>`<article><b>${w} × ${h}</b> &nbsp; ${theme}<a href="screens/${w}-${id}.png"><img src="screens/${w}-${id}.png"></a></article>`).join('')}</div>
<footer>Desktop Chromium · Phone-sized viewports · Synthetic test data<span>Your day. Your path. Your pace.</span></footer></section>`).join('')
const html=`<!DOCTYPE html><meta charset="utf-8"><title>ADHD · Phone review</title><style>
@page{size:1200px 840px;margin:0}body{margin:0;background:#f7f6ed;color:#10392e;font:15px Arial}section{padding:30px 40px;box-sizing:border-box;break-after:page}header{font:bold 13px Arial;letter-spacing:2px;color:#75571b}span{float:right}h1{font:36px Georgia;margin:14px 0 22px}div{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}article{text-align:center}img{display:block;width:100%;height:577px;object-fit:contain;object-position:top;margin:12px 0}footer{border-top:1px solid #c9cabc;padding-top:10px;font-size:13px}@media screen and (max-width:800px){div{grid-template-columns:1fr}span{float:none;display:block}}</style>${pages}`
writeFileSync('evidence62/gallery.html',html)
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage()
await p.setContent(html.replace(/src="(screens[^"]+)"/g,(_,file)=>'src="data:image/png;base64,'+readFileSync('evidence62/'+file).toString('base64')+'"'))
if(!await p.evaluate(()=>[...document.images].every(x=>x.naturalWidth>0)))throw Error('image missing')
await p.pdf({path:'evidence62/Spotlight.pdf',printBackground:true,preferCSSPageSize:true})
}finally{await b.close()}
