import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
for(const [width,height,top,bottom] of [[320,568,20,0],[390,844,47,34],[844,390,0,21]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true})
 const hit=name=>p.getByRole('button',{name,exact:true}).click()
 await p.route('**/*.css',async route=>{
 const response=await route.fetch()
 await route.fulfill({response,body:(await response.text()).replace(/env\(safe-area-inset-(\w+)[^)]*\)/g,(_,side)=>({top,bottom}[side]||0)+'px')})
 })
 await p.goto("http://127.0.0.1:3000/")
 await hit('Settings')
 await p.getByRole('switch',{name:'Larger text'}).click()
 await hit('Show Me Around')
 await p.getByRole('button',{name:/Shopping trips and errands/}).click()
 for(let i=1;i<=11;i++){
 await p.locator('.tour h3:focus').waitFor()
 const check=await p.evaluate(([top,bottom])=>{
 const rect=s=>document.querySelector(s).getBoundingClientRect()
 const box=rect('.coach'),action=rect('.coachActions .primary'),ring=rect('.tourRing')
 return {ok:box.top>=top-1&&box.bottom<=innerHeight-bottom+1&&action.bottom<=innerHeight-bottom+1&&action.top>=top&&getComputedStyle(document.querySelector('.coach')).animationName==='none',ring:ring.width>0,body:rect('.coachBody').height}
 },[top,bottom])
 if(!check.ok||!check.ring||check.body<40)console.log(width,i,check)
 assert(check.ok)
 await p.locator('.coachActions .primary').press('Enter')
 }
 await p.getByText('Shopping trips and errands complete').waitFor()
 console.log('PASS',width,height,'safe area',top,bottom,'shopping keyboard navigation')
 await p.close()
}
}finally{await browser.close()}
