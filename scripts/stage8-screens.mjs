import {chromium} from '@playwright/test'
import {existsSync,mkdirSync} from 'node:fs'
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:4197,strictPort:true}})
const browser=await chromium.launch({executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined})
try{
const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true})
p.setDefaultTimeout(5000)
const hit=name=>p.getByRole('button',{name,exact:true}).click()
mkdirSync('docs/stage8',{recursive:true})
const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(240);await p.screenshot({path:'docs/stage8/'+name+'.png'})}
await p.goto('http://127.0.0.1:4197')
await hit('Settings')
await hit('Dark')
await hit('Today')
await hit('Edit My Favorites')
await shot('favorites')
await hit('Close')
await p.evaluate(()=>localStorage.setItem('direction.lastActive',String(Date.now()-4*86400000)))
await p.reload()
await p.getByText('Welcome back',{exact:true}).waitFor()
await shot('return')
await hit('Continue my normal day')
await hit('Planner')
await hit('Smart Errand Bundling')
await hit('New shopping trip')
await p.getByLabel('Outing name').fill('Saturday groceries')
await hit('Add destination')
await p.getByLabel('Destination',{exact:true}).last().fill('Walmart')
for(const name of ['Dog food','Paper towels','Laundry detergent']){
 await hit('Add item')
 await p.getByLabel('Shopping item').last().fill(name)
}
await hit('Save outing')
await p.getByRole('checkbox',{name:'Paper towels'}).check()
await p.locator('.shoppingProgress').evaluate(el=>el.scrollIntoView({block:'start'}))
await shot('shopping')
}finally{await browser.close();await server.close()}
