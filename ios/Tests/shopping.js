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
await delay(500)
return 'PASS '+phase+' seven items'
