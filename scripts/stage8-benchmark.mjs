import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:4196,strictPort:true}})
const browser=await chromium.launch({executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined})
try {
for(let n=0;n<3;n++){
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const start=performance.now()
 await p.goto('http://127.0.0.1:4196')
 await p.locator('.welcome').waitFor()
 const cold=performance.now()-start
 await p.evaluate(()=>navigator.serviceWorker.ready)
 const stats=await p.evaluate(()=>({js:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')&&!r.name.endsWith('sw.js')).reduce((s,r)=>s+r.decodedBodySize,0),heap:performance.memory?.usedJSHeapSize}))
 let t=performance.now()
 await p.getByRole('button',{name:'Planner',exact:true}).click()
 await p.locator('.planner').waitFor()
 const planner=performance.now()-t
 await p.context().setOffline(true)
 t=performance.now()
 await p.reload()
 await p.locator('.welcome').waitFor()
 console.log({cold,planner,offline:performance.now()-t,...stats})
 await p.close()
}
}finally{await browser.close();await server.close()}
