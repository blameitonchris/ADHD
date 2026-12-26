// Loaded only in the simulator CI bundle on a fresh install.
const delay = ms => new Promise(resolve => setTimeout(resolve,ms))
const all = s => [...document.querySelectorAll(s)]
async function until(fn,label) {
  for(let i=0;i<80;i++){
    const value=fn()
    if(value)return value
    await delay(100)
  }
  throw Error('Missing '+label)
}
async function press(name) {
  const b=await until(()=>all('button').filter(x=>x.getClientRects().length&&!x.disabled&&x.innerText.trim()===name).at(-1),name)
  b.click()
  await delay(180)
}
async function fill(field,value,n=-1) {
  const el=await until(()=>all('dialog [data-guide="'+field+'"] input').at(n),field)
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value)
  el.dispatchEvent(new Event('input',{bubbles:true}))
  await delay(100)
}
const stores=[['Walmart','Dog food','Paper towels','Laundry detergent'],['Big Y','Milk','Eggs','Bread','Vegetables']]
await press('Planner')
await press('Smart Errand Bundling')
if(phase==='create'){
  if(document.querySelector('[data-guide="reopen"]'))throw Error('Expected empty install')
  await press('New shopping trip')
  await fill('Outing name','Shopping Trip')
  for(const [store,...names] of stores){
    await press('Add destination')
    await fill('Destination',store)
    for(const item of names) {
      await press('Add item')
      await fill('Shopping item',item)
    }
  }
  await press('Save outing')
} else {
  const saved=await until(()=>document.querySelector('[data-guide="reopen"]'),'saved outing')
  saved.click()
}
async function verify(edited) {
  await until(()=>all('.routeList article').length===2,'two stops')
  for(const [store,...names] of stores){
    const card=all('.routeList article').find(x=>x.innerText.includes(store))
    for(let name of names){
      if(edited)name=name.replace('Milk','Whole milk').replace('Dog food','Dry food')
      const row=[...card.querySelectorAll('label')].find(x=>x.innerText.trim()===name)
      if(!row||row.querySelector('input').checked!==(edited&&['Eggs','Paper towels'].includes(name)))throw Error('Unexpected item '+name)
    }
  }
}
await verify(phase==='verify')
if(phase==='edit'){
  for(const item of ['Eggs','Paper towels']){
    all('.routeList label').find(x=>x.innerText.trim()===item).querySelector('input').click()
    await delay(350)
  }
  await press('Edit shopping lists')
  await fill('Shopping item','Dry food',0)
  await fill('Shopping item','Whole milk',3)
  await press('Save outing')
  await verify(true)
}
// Inspect only synthetic data on the disposable simulator. All edits go through actual controls.
for(let i=0;i<4 && document.querySelector('dialog[open]');i++){
  document.querySelector('dialog[open] [aria-label="Close"]').click()
  await delay(250)
}
async function snapshot(){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('all-days-have-direction')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  try {
    return await new Promise((resolve,reject)=>{
      const req=db.transaction('local').objectStore('local').get('snapshot')
      req.onsuccess=()=>resolve(req.result.data)
      req.onerror=()=>reject(req.error)
    })
  } finally {db.close()}
}
async function saved(check,label){
  for(let i=0;i<50;i++){
    if(check(await snapshot()))return
    await delay(150)
  }
  throw Error('Missing committed '+label)
}
const plans=d=>d.series.some(s=>s.task.title==='Pick up books'&&!s.task.fixed)
  &&d.series.some(s=>s.task.title==='Library appointment'&&s.task.fixed&&s.task.time==='09:00')
if(phase==='create'){
  for(const title of ['Pick up books','Library appointment']){
    await press('Planner')
    await press('Add task')
    await fill('task',title)
    if(title==='Library appointment')await press('Fixed')
    await press('Add to plan')
    await until(()=>!document.querySelector('dialog[open]'),'task approval')
  }
}
await saved(plans,'plans')
if(phase==='edit'){
  await press('Focus')
  await press('Quick focus')
  await press('Study')
  await press('Start focus')
  await saved(d=>d.timer?.title==='Study'&&d.timer.running!=null,'timer')
  await press('Pause')
  await saved(d=>d.timer?.running===null,'paused timer')
}
if(phase==='verify'){
  await saved(d=>d.timer?.title==='Study'&&d.timer.running===null,'restored timer')
  await press('Focus')
  await press('Resume')
  await saved(d=>d.timer?.running!=null,'resumed timer')
}
return 'PASS '+phase+' seven items, plans and focus checks'
