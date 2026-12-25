import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try {
for (const [width,height,top,bottom] of [[390,844,47,34],[320,568,20,0]]) {
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 const hit=name=>p.getByRole('button',{name,exact:true}).click()
 await p.route('**/*.css',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace(/env\(safe-area-inset-(\w+)[^)]*\)/g,(_,side)=>({top,bottom}[side]||0)+'px')})
 })
 await p.goto(process.env.REVIEW_URL || "http://127.0.0.1:3000/")
 await hit('Settings')
 await p.getByRole('switch',{name:'Larger text'}).click()
 await hit('Replay Tour')
 for(let i=1;i<=8;i++){
  await p.locator('.tour h3:focus').waitFor()
  assert(await p.evaluate(top=>{
   const box=s=>document.querySelector(s).getBoundingClientRect()
   return parseInt(getComputedStyle(document.querySelector('header')).paddingTop)>=top&&box('.tourAction').top>=top&&box('.tour .actions').bottom<=box('nav').top&&document.documentElement.scrollWidth<=innerWidth
  },top),width+' step '+i)
  await p.locator('.tour').getByRole('button',{name:i===8?'Finish':'Next',exact:true}).click()
 }
 await hit('Settings');await hit("What's New")
 const search=p.getByRole('searchbox')
 await search.fill('shopping')
 await p.setViewportSize({width,height:height-245})
 await search.scrollIntoViewIfNeeded()
 const rect=await search.boundingBox()
 assert(rect.y>=top&&rect.y+rect.height<=height-245-bottom,JSON.stringify(rect))
 await hit('Try it')
 await hit('New shopping trip')
 await hit('Add destination')
 const field=p.getByLabel('Destination',{exact:true})
 await field.fill('Shop')
 await field.scrollIntoViewIfNeeded()
 const r=await field.boundingBox()
 assert(r.y>=top&&r.y+r.height<=height-245-bottom,JSON.stringify(r))
 console.log('PASS',width,height,'synthetic insets',top,bottom,'8 tour controls + search and destination with height reduced by 245')
 await p.close()
}
} finally {await browser.close()}
