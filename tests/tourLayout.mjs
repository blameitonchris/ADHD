import {chromium,expect} from '@playwright/test'
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({reducedMotion:'reduce'})
await p.goto('http://127.0.0.1:3000/')
const hit=name=>p.getByRole('button',{name,exact:true}).click()
await hit('Show Me Around')
await hit('Try the connected walkthrough')
for(let step=1;step<=5;step++){
await p.locator('.tourRing').waitFor()
for(const [width,height] of [[1024,437],[390,844],[320,568],[667,375],[844,390],[1366,900]]){
await p.setViewportSize({width,height})
await p.waitForTimeout(200)
const stats=await p.evaluate(()=>{
const [a,b,r,t]=['.tourPanel','.coach','.tourRing','.tourTarget'].map(k=>document.querySelector(k).getBoundingClientRect())
const body=document.querySelector('.coachBody')
return {separate:a.right<=b.left||a.bottom<=b.top,fit:b.bottom<=innerHeight&&b.right<=innerWidth,ring:Math.round(t.y-r.y),scroll:body.scrollHeight-body.clientHeight}
})
console.log(step,width,JSON.stringify(stats))
expect(stats).toMatchObject({separate:true,fit:true,ring:5})
if(width===1024||width===390||width===320)await p.screenshot({path:'Guide-'+width+'-'+step+'.png'})
}
await p.locator('.coachActions .primary').click()
}
}finally{await b.close()}
