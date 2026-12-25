import {chromium} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'
const steps={
 '00-invitation':'Today · Invitation',
 '01-directory':"What’s New · Find a feature",
 'stage-3':'Stage 3 · The Intelligent Companion',
 'stage-4':'Stage 4 · The Life Companion',
 'stage-5':'Stage 5 · The Personal Journey',
 '02-search':'Search results · Shopping',
 '03-details':'How it works · Smart Errand Bundling',
 '04-open':'Try it · Smart Errand Bundling',
 '05-guide':'Shopping guide · Four steps',
 'tour-1':'01  /  Today',
 'tour-2':'02  /  Planner',
 'tour-3':'03  /  Shopping trips',
 'tour-4':'04  /  Focus tools',
 'tour-5':'05  /  Projects and progress',
 'tour-6':'06  /  Making time for people',
 'tour-7':'07  /  Memories and reflection',
 'tour-8':'08  /  Settings and backups',
 'tour-end':'Finish · Return to Today'
}
const pages=Object.entries(steps).map(([id,title],index)=>`<section>
<header>ADHD &nbsp; / &nbsp; ALL DAYS HAVE DIRECTION &nbsp; &nbsp; · &nbsp; &nbsp; 6.1 <span>${index<9?'FEATURE DISCOVERY':'GUIDED TOUR'} &nbsp; / &nbsp; ${index+1} OF 18</span></header>
<h1>${title}</h1><div>${[[320,568,'Light · Larger text'],[375,812,'Dark'],[390,844,'Light'],[430,932,'Dark · Larger text']].map(([w,h,theme])=>`<article><b>${w} × ${h}</b> &nbsp; ${theme}<a href="screens/${w}-${id}.png"><img src="screens/${w}-${id}.png"></a></article>`).join('')}</div>
<footer>Desktop Chromium · Phone-sized viewports · Synthetic test data<span>Your day. Your path. Your pace.</span></footer></section>`).join('')
const html=`<!DOCTYPE html><meta charset="utf-8"><title>ADHD · Phone review</title><style>
@page{size:1200px 840px;margin:0}body{margin:0;background:#f7f6ed;color:#10392e;font:15px Arial}section{padding:30px 40px;box-sizing:border-box;break-after:page}header{font:bold 13px Arial;letter-spacing:2px;color:#75571b}span{float:right}h1{font:36px Georgia;margin:14px 0 22px}div{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}article{text-align:center}img{display:block;width:100%;height:577px;object-fit:contain;object-position:top;margin:12px 0}footer{border-top:1px solid #c9cabc;padding-top:10px;font-size:13px}@media screen and (max-width:800px){div{grid-template-columns:1fr}span{float:none;display:block}}</style>${pages}`
writeFileSync('evidence61/gallery.html',html)
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage()
await p.setContent(html.replace(/src="(screens[^"]+)"/g,(_,file)=>'src="data:image/png;base64,'+readFileSync('evidence61/'+file).toString('base64')+'"'))
if(!await p.evaluate(()=>[...document.images].every(x=>x.naturalWidth>0)))throw Error('image missing')
await p.pdf({path:'evidence61/Phone-review.pdf',printBackground:true,preferCSSPageSize:true})
}finally{await b.close()}
