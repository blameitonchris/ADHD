;(()=>{
 const wait=()=>new Promise(resolve=>setTimeout(resolve,200))
 const click=async label=>{
 const root=document.querySelector('.tour')??document
 const button=[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===label)
 if(!button)throw Error(label)
 button.click();await wait()
 }
 ;(async()=>{
 await click('Show Me Around');await click('Complete Guided Tour')
 for(let i=1;i<=66;i++){
 const target=document.querySelector('.tourTarget')
 const box=document.querySelector('.coach').getBoundingClientRect()
 const ring=document.querySelector('.tourRing').getBoundingClientRect()
 if(i===1) console.log('layout',JSON.stringify([document.hasFocus(),document.activeElement?.tagName,innerHeight,box.toJSON(),ring.toJSON()]))
 if(!target||!ring.width||box.top<0||box.bottom>innerHeight+1||!(ring.bottom<=box.top||ring.top>=box.bottom)||document.activeElement!==document.querySelector('.coach h3'))throw Error('step '+i)
 if(i===1||i===16||i===24||i===66)console.log('Spotlight',i,target.dataset.guide)
 await click(i===66?'Finish':'Next')
 }
 if(!document.body.innerText.includes('Complete Guided Tour complete'))throw Error('completion')
 console.log('PASS 66 steps with visible ring, separate card and heading focus',innerWidth,innerHeight)
 })().catch(e=>console.error('FAIL',e.message))
 return 'started'
})()
