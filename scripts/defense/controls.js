const projection=$('#projection'),scale=$('#scale'),help=$('#help'),toc=$('#toc'),demo=$('#demo')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const shortNames=materials.map(m=>m.title)
const total=30,folio=i=>i<=total?String(i).padStart(2,'0'):String.fromCharCode(i-total-1+65)
const pageFromUrl=()=>{const h=location.hash.substring(1);return /^\d+$/.test(h)&&+h>0&&+h<=stages.length?+h:1}
let active=0,idleTimer=0,paused=false,skipTransitions=false,returnFromAnnex=total
const fast=()=>paused||reduce.matches||skipTransitions
const fresh=e=>{if(!e||fast())return;e.classList.remove('fresh');void e.offsetTop;e.classList.add('fresh')}
const rewrite=(e,v)=>{if(e.textContent!==v){e.textContent=v;fresh(e)}}
const updateAttr=(s,k,v)=>$$(s).forEach(e=>e.setAttribute(k,String(e.dataset[s.match(/data-(\w+)/)?.[1]]===String(v))))
const buttons={menu:'List',motion:'Pause',help:'Keyboard',screen:'CornersOut',prev:'CaretLeft',next:'CaretRight'}
for(const el of $$('#toolbar button,#nav button'))el.innerHTML=ic(buttons[el.dataset.act])
$$('.modalhead button').forEach(b=>b.innerHTML=ic('X'))
$('#returnDemo').insertAdjacentHTML('afterbegin',ic('ArrowLeft'))
$('#resetDemo').innerHTML=ic('ArrowCounterClockwise')
stages.forEach((e,i)=>{
 e.dataset.folio=folio(i+1)+(i<total?' / '+total:'')
 e.querySelectorAll('.rise').forEach((v,j)=>v.style.setProperty('--order',j))
})
function wake(idle=3450){
 document.body.classList.remove('viewer-idle')
 clearTimeout(idleTimer);idleTimer=setTimeout(()=>document.body.classList.add('viewer-idle'),idle)
}
function resize(){
 const s=Math.min(projection.clientWidth/1440,projection.clientHeight/810)
 document.documentElement.style.setProperty('--scale',Math.max(0.01,s))
}
const chapters=[['Problema y arquitectura',1,10],['Aplicación y aprendizaje',11,20],['Evaluación y cierre',21,30],['Anexos',31,38]]
$('.index').innerHTML=chapters.map(([k,a,b])=>`<div><h3>${k}</h3>${Array.from({length:b-a+1},(_,j)=>`<button data-to="${j+a}"><span>${folio(j+a)}</span>${shortNames[j+a-1]}</button>`).join('')}</div>`).join('')
function openToc(){
 for(const b of $$('#toc [data-to]')){b.classList.toggle('active',Number(b.dataset.to)===active);if(+b.dataset.to===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 toc.showModal()
 toc.querySelector('.active')?.focus()
}
function display(to,fromURL=false){
 if(!Number.isInteger(to)||to<1||to>stages.length)return
 if(toc.open)toc.close()
 if(help.open)help.close()
 if(demo.open)demo.close()
 if(active===to)return
 const prev=stages[active-1],s=stages[to-1],change=to>active?1:-1
 if(active&&active<=total&&to>total)returnFromAnnex=active
 for(const el of stages){if(el!==prev){el.classList.remove('leaving','active','entering');el.getAnimations().forEach(a=>a.cancel())}}
 const dark=s.classList.contains('ink')
 const k=active; active=to
 if(prev){
  if(prev.contains(document.activeElement))document.activeElement.blur()
  prev.setAttribute('inert','');prev.setAttribute('aria-hidden','true')
  prev.getAnimations().forEach(a=>a.cancel())
  prev.classList.remove('active','entering')
  if(!fast())prev.classList.add('leaving')
 }
 document.body.dataset.theme=dark?'ink':s.classList.contains('paper')?'paper':'white'
 s.removeAttribute('inert');s.setAttribute('aria-hidden','false');s.classList.add('active')
 if(!fast()){
  s.classList.add('entering')
  if(prev){const cross=prev.classList.contains('ink')!==dark
   const transition=s.animate(cross?[
    {opacity:.15,clipPath:change>0?'circle(1% at 89% 94%)':'circle(1% at 12% 94%)'},
    {opacity:1,clipPath:change>0?'circle(152% at 89% 94%)':'circle(152% at 12% 94%)'}
   ]:[{opacity:0,transform:'translateX('+(change*13)+'px)'},{opacity:1,transform:'translateX(0)'}],
   {duration:cross?575:340,easing:cross?'cubic-bezier(.55,.02,.16,1)':'ease-out'})
   transition.onfinish=()=>{if(k!==active)prev.classList.remove('leaving')}
  }
 }
 $('#folio').innerHTML=to<=total?`<span>${folio(to)}</span><em>/ ${total}</em>`:`<span>${folio(to)}</span><em>/ H</em>`
 $('#deckprogress').style.transform='scaleX('+Math.min(1,to/total)+')'
 const left=$('#nav [data-act="prev"]'),right=$('#nav [data-act="next"]')
 left.disabled=to===1
 right.disabled=to===stages.length
 right.innerHTML=ic(to===total?'Rows':'CaretRight')
 right.setAttribute('aria-label',to===total?'Abrir preguntas y anexos':'Siguiente')
 right.title=to===total?'Preguntas y anexos (M)':'Siguiente (→)'
 document.title='Umbra · '+shortNames[to-1]+' · '+folio(to)+(briefMode?' · Guion breve':'')
 if(!fromURL){try{history.replaceState(null,'','#'+to)}catch{location.hash=String(to)}}
 wake(k?2500:4600);skyPaint()
}
const briefStages=[1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 16, 17, 18, 23, 24, 25, 27, 28, 30]
const briefMode=new URLSearchParams(location.search).get('ritmo')==='breve'
if(briefMode){
 document.getElementById('ritmo').href='?ritmo=completo#1'
 document.getElementById('ritmo').textContent='Usar guion completo'
 document.getElementById('modoactual').textContent='Guion breve de 26 minutos y medio. Las flechas recorren 21 pantallas. El índice conserva todos los temas y anexos.'
}
function progress(d){
 if(active===total&&d>0)return openToc()
 if(active===total+1&&d<0)return display(returnFromAnnex)
 if(briefMode&&active<=total){
  const next=d>0?briefStages.find(n=>n>active):[...briefStages].reverse().find(n=>n<active)
  if(next)return display(next)
  if(active===1&&d<0)return
 }
 display(active+d)
}
function motion(){
 const b=$('#nav [data-act="motion"]')
 document.body.classList.toggle('motion-off',paused||reduce.matches)
 b.disabled=reduce.matches;b.innerHTML=ic(fast()?'Play':'Pause')
 const label=reduce.matches?'Movimiento reducido':paused?'Reanudar movimiento':'Pausar movimiento'
 b.setAttribute('aria-label',label);b.title=label+' (P)'
 if(fast()){stages.forEach(s=>{s.classList.remove('entering','leaving');s.getAnimations().forEach(a=>a.cancel())})}
 skyPaint()
}
function toggleFull(){
 if(document.fullscreenElement||document.webkitFullscreenElement){
  const off=document.exitFullscreen||document.webkitExitFullscreen;if(off)Promise.resolve(off.call(document)).catch(()=>{})
 }else{
  const el=document.documentElement,on=el.requestFullscreen||el.webkitRequestFullscreen
  if(on)Promise.resolve(on.call(el)).catch(()=>{showScreenHint()})
  else showScreenHint()
 }
}
function showScreenHint(){const b=$('[data-act=screen]');b.title='Usá pantalla completa del navegador (F11)';if(!help.open)help.showModal()}
function fullState(){
 const yes=!!(document.fullscreenElement||document.webkitFullscreenElement)
 const el=$('#nav [data-act=screen]');el.innerHTML=ic(yes?'CornersIn':'CornersOut')
 el.setAttribute('aria-label',yes?'Salir de pantalla completa':'Pantalla completa');resize()
}
function importDemo(){
 const old=demo.querySelector('iframe')
 if(old){const u=old.src;old.remove();if(u.startsWith('blob:'))URL.revokeObjectURL(u)}
 const frame=document.createElement('iframe')
 frame.title='Ejemplo de Umbra con el perfil de Ana'
 frame.referrerPolicy='no-referrer'
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads allow-modals')
 const source=JSON.parse($('#sample').textContent)
 frame.srcdoc=source
 frame.addEventListener('load',()=>{try{
  const child=frame.contentWindow
  child.document.addEventListener('click',ev=>{
    const link=ev.target.closest('a[href^="#"]')
    if(!link||ev.defaultPrevented||ev.metaKey||ev.ctrlKey||ev.shiftKey||link.hash==='#main-content')return
    ev.preventDefault()
    child.location.hash=link.hash
  })
  frame.contentWindow.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!frame.contentDocument.querySelector('dialog[open],[aria-modal=true]'))demo.close()
  })}catch{}})
 $('#demoShell').append(frame)
}
function openSample(){if(!demo.querySelector('iframe'))importDemo();if(!demo.open)demo.showModal();$('#returnDemo').focus({preventScroll:true})}
demo.addEventListener('close',()=>{wake()})
$('#resetDemo').onclick=importDemo
function operate(action){
 if(action==='next')progress(1)
 if(action==='prev')progress(-1)
 if(action==='menu')openToc()
 if(action==='screen')toggleFull()
 if(action==='motion'&&!reduce.matches){paused=!paused;motion()}
 if(action==='help')help.showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(document.body.classList.contains('blackout')){document.body.classList.remove('blackout');return} if(!b){if(e.target instanceof HTMLDialogElement&&e.target!==demo)e.target.close();return}
 if(e.detail>0)b.blur()
 wake()
 if(b.dataset.act)operate(b.dataset.act)
 else if(b.hasAttribute('data-close'))b.closest('dialog').close()
 else if(b.dataset.to)display(Number(b.dataset.to))
 else if(b.hasAttribute('data-demo'))openSample()
})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.target.matches('input[type=range]')){
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  if(e.key==='Escape'){e.target.blur();e.preventDefault();return}
 }else if(e.target.matches('input,select,textarea,[contenteditable=true]'))return
 const key=e.key.toLowerCase()
 if(demo.open)return
 if(toc.open||help.open){
  if((toc.open&&key==='m')||(help.open&&key==='?')){e.preventDefault();(toc.open?toc:help).close()}
  return
 }
 if(document.body.classList.contains('blackout')){document.body.classList.remove('blackout');e.preventDefault();return}
 if([' ','enter'].includes(key)&&e.target.closest('button,a'))return
 if(e.repeat&&['m','d','p','f','?'].includes(key))return
 if(['arrowright','pagedown',' ','enter'].includes(key))progress(1)
 else if(['arrowleft','pageup'].includes(key))progress(-1)
 else if(key==='home')display(1)
 else if(key==='end')display(total)
 else if(key==='m')operate('menu')
 else if(key==='f')operate('screen')
 else if(key==='d')openSample()
 else if(key==='p')operate('motion')
 else if(key==='?'||key==='h')operate('help')
 else if(key==='escape'&&active>total)display(returnFromAnnex)
 else if(key==='escape')openToc()
 else if(key==='b')document.body.classList.toggle('blackout')
 else if(/^[1-6]$/.test(key)){
  const buttons=stages[active-1].querySelectorAll('[data-item],[data-document]')
  buttons[Number(key)-1]?.click()
 }else return
 e.preventDefault()
})
let finger=null
projection.addEventListener('touchstart',e=>{
 if(e.touches.length!==1||e.target.closest('a,button,input,select,dialog')){finger=null;return}
 finger=[e.touches[0].clientX,e.touches[0].clientY]
},{passive:true})
projection.addEventListener('touchend',e=>{
 if(!finger)return
 const dx=e.changedTouches[0].clientX-finger[0],dy=e.changedTouches[0].clientY-finger[1]
 finger=null;if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy))progress(dx<0?1:-1)
},{passive:true})
window.addEventListener('hashchange',()=>display(pageFromUrl(),true))
window.addEventListener('resize',resize)
window.addEventListener('fullscreenchange',fullState);document.addEventListener('webkitfullscreenchange',fullState)
reduce.addEventListener?.('change',motion)
if('ResizeObserver'in window)new ResizeObserver(resize).observe(projection)


function score(){
 const parts=raw.map((v,i)=>i>=3?6-v:v),sum=parts.reduce((s,v)=>s+v,0)
 const [n,phrase]=items[sel],changed=raw.some((v,i)=>v!==baseRaw[i])
 $$('[data-item]').forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===sel))
  rewrite(b.querySelector('strong'),String(parts[i]))
  b.setAttribute('aria-label','Frase '+items[i][0]+'. Aporta '+parts[i]+' puntos.')
 })
 $$('[data-rate]').forEach((b,i)=>b.setAttribute('aria-pressed',String(raw[sel]===i+1)))
 rewrite($('#phrase'),'«'+phrase+'»')
 rewrite($('#kind'),sel>=3?'Frase inversa':'Frase directa')
 rewrite($('#picked'),raw[sel]+'. '+choices[raw[sel]-1])
 rewrite($('#operation'),(sel>=3?'6 − '+raw[sel]+' = ': 'Aporta ')+parts[sel]+(parts[sel]===1?' punto':' puntos'))
 rewrite($('#out'),dec(sum/6))
 $('#addition').textContent=parts.join(' + ')+' = '+sum
 $('#division').textContent=sum+' dividido por 6'
 $('#scale-note').textContent=changed?'Simulación local. Restablecé el ejemplo para volver a las respuestas de Ana.':'Caso de Ana. Se puede comprobar esta cuenta en la app y en la página 26 del trabajo.'
}
$$('[data-rate]').forEach(b=>b.onclick=()=>{raw[sel]=Number(b.dataset.rate);score()})
$$('[data-item]').forEach(b=>b.onclick=()=>{sel=Number(b.dataset.item);score()})
$('#resetScale').onclick=()=>{raw=baseRaw.slice();sel=4;score()}
function distance(){
 const n=Number($('#pred').value)
 $('#pred-num').textContent=String(n)
 $('#dist-num').textContent=String(Math.abs(n-60))
 $('.range-line').style.setProperty('--left',Math.min(60,n)/100)
 $('.range-line').style.setProperty('--gap',Math.abs(n-60)/100)
 $('#flip').innerHTML=ic('ArrowCounterClockwise')+' Probar con '+(n>60?'50':'70')
}
$('#pred').oninput=distance
$('#pred').addEventListener('pointerup',e=>e.currentTarget.blur())
$('#pred').addEventListener('change',e=>{if(!e.target.matches(':focus-visible'))e.target.blur()})
$('#flip').onclick=()=>{$('#pred').value=+$('#pred').value>60?50:70;distance();fresh($('#pred-num'))}
let raf=0,painted=0,ink=null,ctx,field=[],dust=[]
function skyPaint(){
 const canvas=stages[active-1]?.querySelector('canvas.sky')
 cancelAnimationFrame(raf);raf=0
 if(!canvas){ink=null;return}
 if(ink!==canvas){
  ink=canvas;ctx=ink.getContext('2d');dust=[]
  const rnd=(n)=>{const k=Math.sin(n*275.1+178.93)*43758.543;return k-Math.floor(k)}
  field=Array.from({length:active===15?54:33},(_,i)=>({x:active===15?rnd(i+2)*1420:545+rnd(i+2)*665,y:active===15?rnd(i+121)*481:40+rnd(i+3)*410,r:.47+1.02*rnd(i+169),n:2+rnd(i+9)*4,a:rnd(i+619)*6}))
 }
 if(fast()){ctx.clearRect(0,0,1440,810);return}
 function draw(now){
  if(document.hidden||demo.open||help.open||toc.open||fast()||!ink){raf=0;return}
  if(now-painted>40){
   painted=now;ctx.clearRect(0,0,1440,810)
   for(const {x,y,r,n,a} of field){
    const phase=.5+.5*Math.sin(now*.001*n*.34+a),posX=x+Math.sin(a+now*.0002)*5
    const posY=y+Math.cos(a+now*.0003)*6
    ctx.beginPath();ctx.fillStyle='rgba(248,248,242,'+(.08+phase*.62)+')'
    ctx.arc(posX,posY,r*(.56+.44*phase),0,Math.PI*2);ctx.fill()
    if(phase>.8&&r>1.2){
     ctx.strokeStyle='rgba(255,255,248,'+(phase-.8)*2.6+')';ctx.lineWidth=.85
     ctx.beginPath();ctx.moveTo(posX-3,posY);ctx.lineTo(posX+3,posY);ctx.moveTo(posX,posY-5);ctx.lineTo(posX,posY+5);ctx.stroke()
    }
   }
   dust=dust.filter(t=>now-t.when<820)
   for(const t of dust){const q=(now-t.when)/820;ctx.fillStyle='rgba(244,244,240,'+(.65*(1-q))+')';ctx.beginPath();ctx.arc(t.x+t.dx*q,t.y-q*17,Math.max(.15,1-q),0,2*Math.PI);ctx.fill()}
  }
  raf=requestAnimationFrame(draw)
 }
 raf=requestAnimationFrame(draw)
}
let lastPoint=0
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return
 if(e.timeStamp-lastPoint<40)return
 lastPoint=e.timeStamp;wake()
 if(!ink||fast()||e.target.closest('button,dialog,a'))return
 const r=scale.getBoundingClientRect(),x=(e.clientX-r.left)*1440/r.width,y=(e.clientY-r.top)*810/r.height
 if(x<540||y>577||x>1370)return
 dust.push({x,y,when:performance.now(),dx:Math.random()*16-8})
})
document.addEventListener('visibilitychange',skyPaint)
for(const el of [toc,help,demo])el.addEventListener('close',skyPaint)
window.addEventListener('beforeprint',()=>{if(toc.open)toc.close();if(help.open)help.close();if(demo.open)demo.close()})
function selectText(index){
 const key=index<2?'carteles':'fachadas'
 const name=['primer','segundo','tercer','cuarto'][index]
 rewrite($('#vector-label'),'Vector del '+name+' texto')
 $$('[data-document]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.document)===index)))
 const words=['miro',key,'miro '+key]
 $$('.terms tbody tr').forEach((row,k)=>{
   const w=words[k],term=vecIndex(w)
   const docs=toy.x.filter(x=>x[term]>0).length
   const weight=toy.x[index][term]
   rewrite(row.querySelector('th'),w)
   rewrite(row.querySelector('td'),docs+' de '+example.documents.length)
   const bar=row.querySelector('.weight')
   bar.lastChild.textContent=dec(weight,3)
   bar.querySelector('i').style.setProperty('--v',weight)
   fresh(bar)
 })
 const info=index%2===0?'«'+(key==='carteles'?'Carteles':'Fachadas')+'» aparece en dos textos y recibe más peso que «miro», que se repite en los cuatro.'
   :'«'+(key==='carteles'?'Nuevos':'Altas')+'» aparece una sola vez. El mínimo de dos documentos la deja afuera y los pesos se mantienen.'
 rewrite($('#word-difference'),info)
}
$$('[data-document]').forEach(b=>b.onclick=()=>selectText(Number(b.dataset.document)))
const rr=$('#ridge-slide')
function recalculateRidge(){
 const x=Number(rr.value)/100
 $('#ridge-x').textContent=dec(x)
 $('#ridge-y').textContent=dec(ridge.intercept+x*ridge.coef)
 rr.setAttribute('aria-valuetext',dec(x))
}
rr.oninput=recalculateRidge
rr.addEventListener('pointerup',()=>rr.blur())
$('#ridge-reset').onclick=()=>{rr.value='75';recalculateRidge();fresh($('#ridge-y'))}


resize();score();distance();motion();display(pageFromUrl(),true)
document.fonts.ready.then(()=>{resize();document.body.dataset.ready='true'})
