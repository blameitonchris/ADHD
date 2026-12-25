import {chromium} from '@playwright/test'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
const root='evidence61/screens'
mkdirSync(root,{recursive:true})
try{
for (const [width,height,theme,large] of [[390,844,'Light',false],[375,812,'Dark',false],[320,568,'Light',true],[430,932,'Dark',true]]){
const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
p.setDefaultTimeout(5500)
const hit=(name)=>p.getByRole('button',{name,exact:true}).click()
const shot=async(name)=>{
await p.evaluate(async()=>{await document.fonts.ready})
await p.screenshot({path:root+'/'+width+'-'+name+'.png',animations:'disabled'})
const fail=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('dialog[open]')].some(e=>e.scrollWidth>e.clientWidth+1))
if(fail)throw Error('overflow '+name)
}
await p.goto(process.env.REVIEW_URL || "http://127.0.0.1:3000/")
await hit('Settings');await hit(theme)
if(large)await p.getByRole('switch',{name:'Larger text'}).click()
await hit('Today')
await p.locator('.invitation').evaluate(el=>el.scrollIntoView({block:'center'}))
await shot('00-invitation');await hit("What's New");await shot('01-directory')
for(const stage of ['3','4','5']){
await p.getByRole('combobox',{name:'Stage',exact:true}).selectOption(stage)
await p.locator('.discovery').first().evaluate(el=>el.scrollIntoView({block:'start'}))
await shot('stage-'+stage)
}
await p.getByRole('combobox',{name:'Stage',exact:true}).selectOption('')
await p.getByRole('searchbox').fill('shopping')
await p.locator('dialog').evaluate(el=>el.scrollTop=0)
await shot('02-search')
await p.locator('.discovery summary').click()
await p.locator('.discovery').evaluate(el=>el.scrollIntoView({block:'center'}))
await shot('03-details');await hit('Try it');await shot('04-open')
await p.locator('.shoppingGuide summary').click();await shot('05-guide')
await p.reload();await hit('Show Me Around')
for(let i=1;i<=8;i++){
await p.locator('.tour h3:focus').waitFor()
await shot('tour-'+i)
console.log(width,i,await p.evaluate(()=>{const edge=document.querySelector('nav').getBoundingClientRect().top
const visible=s=>{const r=document.querySelector(s)?.getBoundingClientRect();return !!r&&r.top>=0&&r.bottom<=edge}
return [visible('.tour .actions'),visible('.tourAction'),visible('.tourTarget'),document.querySelector('.tourTarget')?.textContent]}))
await p.locator('.tour').getByRole('button',{name:i===8?'Finish':'Next',exact:true}).click()
}
await shot('tour-end')
await p.close()
}
}finally{await b.close()}
