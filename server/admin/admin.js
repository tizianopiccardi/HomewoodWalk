import {heatmap} from './heat.js'
const $=id=>document.getElementById(id)
const utf8=new TextEncoder()
const hex=buffer=>Array.from(new Uint8Array(buffer),n=>n.toString(16).padStart(2,'0')).join('')
const num=n=>n.toLocaleString('en-US')
const time=(ms,format={hour:'numeric',minute:'2-digit'})=>new Date(ms).toLocaleString('en-US',{...format,timeZone:'America/New_York'})
const day={month:'short',day:'numeric'}
const stamp={...day,hour:'numeric',minute:'2-digit'}
let keys,range='1h',pending=false,timer,stats,hover,page=0
async function unlock(password,salt){
 const api=crypto.subtle
 const material=await api.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveBits'])
 const bits=await api.deriveBits({name:'PBKDF2',salt:utf8.encode(salt),iterations:600000,hash:'SHA-256'},material,512)
 const auth=await api.importKey('raw',bits.slice(0,32),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const read=await api.importKey('raw',bits.slice(32),'AES-GCM',false,['decrypt'])
 return {auth,read}
}
async function request(password,period,page,command=''){
 const challenge=await fetch('/admin/challenge',{cache:'no-store'})
 if(!challenge.ok)throw Error(challenge.status)
 const {nonce,salt}=await challenge.json()
 const session=keys||await unlock(password,salt)
 const additionalData=utf8.encode(nonce+':'+period+':'+page+(command?':'+command:''))
 const proof=hex(await crypto.subtle.sign('HMAC',session.auth,additionalData))
 const response=await fetch('/admin/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nonce,proof,range:period,page,command})})
 if(!response.ok)throw Error(response.status)
 const {iv,data}=await response.json()
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(iv.match(/../g),v=>parseInt(v,16)),additionalData},session.read,bytes)
 keys=session
 return JSON.parse(new TextDecoder().decode(clear))
}
const actions={dances:'Dances started',cheers:'Cheers',confetti:'Confetti throws',fireworks:'Fireworks',jumps:'Jumps'}
for(const [key,label] of Object.entries(actions)){
 const row=document.createElement('div'),count=document.createElement('b'),meter=document.createElement('meter')
 count.id=key;meter.setAttribute('aria-label',label)
 row.append(label,count,meter);$('bars').append(row)
}
function render(){
 const {online,dancing,total,step,now,since}=stats
 $('online').textContent=num(online)
 $('dancing').textContent=num(dancing)+' dancing'
 for(const key of ['sessions','peak'])$(key).textContent=num(total[key])
 const minutes=Math.floor(total.visitorMs/60000)
 $('duration').textContent=minutes>=60?num(Math.floor(minutes/60))+'h '+minutes%60+'m':minutes?minutes+'m':Math.floor(total.visitorMs/1000)+'s'
 const max=Math.max(1,...Object.keys(actions).map(k=>total[k]))
 for(const key of Object.keys(actions)){
  $(key).textContent=num(total[key])
  const meter=$(key).nextElementSibling
  meter.max=max;meter.value=total[key]
 }
 $('since').textContent='Counting since '+time(since,stamp)+' ET'
 $('update').textContent='Updated '+time(now,{hour:'numeric',minute:'2-digit',second:'2-digit'})+' ET'
 $('resolution').textContent='Peak players per '+(step===1?'minute':step===30?'30 minutes':'2 hours')+' · Eastern time'
 if(hover>=stats.series.length)clearHover()
 plot()
 heatmap(stats.heat)
 if(stats.inbox)renderInbox(stats.inbox)
}
function plot(){
 if(!stats)return
 const canvas=$('chart'),w=canvas.clientWidth,h=canvas.clientHeight
 if(!w)return
 const scale=Math.min(devicePixelRatio,2)
 canvas.width=w*scale;canvas.height=h*scale
 const c=canvas.getContext('2d')
 c.scale(scale,scale)
 const {series,total,step,since}=stats,n=series.length
 const x=i=>25+(w-38)*i/n,tick=Math.max(1,Math.ceil(total.peak/4)),base=h-28
 const y=v=>base-(base-12)*v/(tick*4)
 canvas.setAttribute('aria-label','Peak concurrent players '+total.peak+'. Current players '+stats.online+'.')
 c.font='12px system-ui';c.fillStyle='#576e7e'
 for(let i=0;i<=4;i++){
  const v=y(i*tick)
  c.fillText(i*tick,0,v+4)
  c.fillStyle='#dfe7ed';c.fillRect(x(0),v,x(n)-x(0),1);c.fillStyle='#576e7e'
 }
 const labels=w>435?5:3
 for(let j=0;j<labels;j++){
  const i=Math.round((n-1)*j/(labels-1))
  c.textAlign=j===0?'left':j===labels-1?'right':'center'
  c.fillText(j===labels-1?'Now':step>60?time(series[i][0],day):time(series[i][0]),x(i),h-4)
 }
 const start=Math.max(0,series.findIndex(([at])=>at+step*60000>since))
 const area=c.createLinearGradient(0,0,0,base)
 area.addColorStop(0,'#4badd67a');area.addColorStop(1,'#4badd610')
 c.beginPath()
 for(let i=start;i<n;i++){
  c.lineTo(x(i),y(series[i][1]));c.lineTo(x(i+1),y(series[i][1]))
 }
 c.lineJoin='round';c.strokeStyle='#1e779d';c.lineWidth=2.5;c.stroke()
 c.lineTo(x(n),base);c.lineTo(x(start),base);c.fillStyle=area;c.fill()
 const i=hover??n-1
 if(hover!==undefined){
  c.fillStyle='#44668580';c.fillRect(x(i+.5),10,1,base-10)
  const [at,peak,sessions]=series[i]
  const tip=$('tip')
  tip.textContent=time(at,stamp)+(i<start?' · No data':' · Peak '+peak+' · Sessions '+sessions)
  tip.hidden=false
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)-tip.offsetWidth/2))+'px'
 }
 if(i>=start){
  c.beginPath();c.arc(x(hover===undefined?n:i+.5),y(series[i][1]),5,0,7)
  c.fillStyle='#1e779d';c.fill();c.strokeStyle='white';c.lineWidth=1.5;c.stroke()
 }
}
function clearHover(){hover=undefined;$('tip').hidden=true}
$('chart').onpointermove=e=>{
 const n=stats.series.length
 const i=Math.max(0,Math.min(n-1,Math.floor((e.offsetX-25)/(e.target.clientWidth-38)*n)))
 if(i!==hover){hover=i;plot()}
}
$('chart').onpointerleave=()=>{clearHover();plot()}
new ResizeObserver(plot).observe($('chart'))
async function refresh(password){
 if(pending)return
 clearTimeout(timer)
 pending=true
 const period=range,index=page
 try{
  const result=await request(password,period,index)
  if(period!==range||index!==page)return
  document.body.classList.remove('locked')
  $('gate').hidden=true
  document.querySelector('main').hidden=$('controls').hidden=false
  $('status').textContent='Live';$('status').className=''
  stats=result;render()
 }catch(e){
  if(!keys){
   $('error').textContent=e.message==='401'?'Incorrect password. Try again.':e.message==='429'?'Too many attempts. Try again in a minute.':'Could not connect. Please try again.'
   $('password').focus()
  }else if(e.message==='401')location.reload()
  else{$('status').textContent='Retrying';$('status').className='error'}
 }finally{
  pending=false;$('submit').disabled=false
  if(keys&&!document.hidden)timer=setTimeout(refresh,period===range&&index===page?5000:0)
 }
}
$('login').onsubmit=e=>{
 e.preventDefault()
 if(pending)return
 const password=$('password').value
 $('password').value='';$('submit').disabled=true;$('error').textContent=''
 refresh(password)
}
$('exit').onclick=()=>location.reload()
$('period').onclick=e=>{
 if(!e.target.dataset.period)return
 range=e.target.dataset.period
 for(const b of $('period').children)b.setAttribute('aria-pressed',String(b===e.target))
 clearHover();refresh()
}
document.addEventListener('visibilitychange',()=>{if(keys){if(document.hidden)clearTimeout(timer);else refresh()}})
window.onpageshow=e=>{if(e.persisted)location.reload()}
let displayed
function renderInbox({count,items}){
 if(displayed===page+':'+count)return
 displayed=page+':'+count
 $('mailCount').textContent=count?(page*10+1)+'–'+(page*10+items.length)+' of '+count+' · All time':'No messages yet'
 $('messages').replaceChildren()
 for(const {at,email,message} of items){
  const article=document.createElement('article'),meta=document.createElement('div'),text=document.createElement('p')
  meta.textContent=time(at,stamp)+' ET'
  if(email){
   const link=document.createElement('a')
   link.href='mailto:'+encodeURIComponent(email).replace('%40','@')
   link.textContent=email;meta.append(' · ',link)
  }
  text.textContent=message;article.append(meta,text);$('messages').append(article)
 }
 $('pager').hidden=count<=10
 $('newer').disabled=!page;$('older').disabled=(page+1)*10>=count
}
$('newer').onclick=()=>{if(page>0)page--;refresh()}
$('older').onclick=()=>{if((page+1)*10<stats.inbox.count)page++;refresh()}

const line=(target,text,tag='p')=>{
 const el=document.createElement(tag)
 el.textContent=text;target.append(el);return el
}
let working=false
async function study(command){
 if(working||!keys)return
 working=true
 const progress=$('progress')
 progress.textContent='Loading…'
 try{
  if(command==='export'){
   const chunks=[]
   let cursor=0,limit=0
   do{
    const {events,end}=await request(null,'7d',0,'export/'+cursor+'/'+limit)
    if(!events.length)break
    chunks.push(events.map(e=>JSON.stringify(e)+'\n').join(''))
    cursor=events.at(-1).seq;limit=end
    progress.textContent='Exporting through event '+cursor
   }while(cursor<limit)
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob(chunks,{type:'application/x-ndjson'}))
   link.download='homewood-events-'+new Date().toISOString().slice(0,10)+'.jsonl'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
   progress.textContent='Export ready. Keep the file private and delete it when analysis is complete.'
   return
  }
  const data=await request(null,'7d',0,command)
  const review=$('review'),analysis=$('analysis')
  review.replaceChildren();analysis.replaceChildren()
  line(review,'Open reports · '+data.flags.length+(data.flags.length===30?' shown':''),'h3')
  for(const flag of data.flags){
   const article=line(review,'','article')
   line(article,flag.kind+' · '+time(flag.at,stamp)+' ET · '+flag.reports+' reported')
   line(article,flag.body,'blockquote')
   for(const [verb,label] of [['hide','Hide content'],['resolve','Dismiss report']]){
    line(article,label,'button').onclick=()=>{
     if(confirm(label+'?'))study(verb+'/'+flag.item+'/'+flag.entry)
    }
   }
  }
  progress.textContent=(data.truncated?'Latest ':'')+num(data.total)+' events'+(data.since?' since '+time(data.since,stamp)+' ET':'')
  line(analysis,num(data.people)+' participants · '+num(data.sessions)+' sessions · '+num(data.pairs)+' pairs met','h3')
  line(analysis,'Returns after first observed activity, for complete UTC days in this sample')
  line(analysis,data.returns.map(({n,returned,eligible})=>'Day '+n+' · '+(eligible?returned+' of '+eligible:'No eligible visits')).join('     /     '))
  const list=line(analysis,'','ul')
  for(const [key,value] of data.counts)line(list,key.replaceAll('_',' ')+' · '+num(value),'li')
 }catch{progress.textContent='Request failed. Reload or sign in again.'}
 finally{working=false}
}
$('study').onclick=()=>study('report')
$('export').onclick=()=>study('export')

const dialog=$('resetDialog'),word=$('resetWord'),confirmReset=$('confirmReset'),preview=$('previewReset')
let resetToken
preview.onclick=async()=>{
 if(!keys||preview.disabled)return
 preview.disabled=true
 $('resetStatus').textContent='Checking the world…'
 try{
  const {token,notes,pins,cards,held}=await request(null,'7d',0,'world-preview')
  resetToken=token
  $('resetCounts').textContent=`Loose notes · ${notes}   /   Board pins · ${pins}   /   Postcards · ${cards} (${held} being carried)`
  $('resetStatus').textContent=''
  word.value=''
  confirmReset.disabled=true
  dialog.showModal()
 }catch{$('resetStatus').textContent='Could not load the preview. Try again.'}
 finally{preview.disabled=false}
}
word.oninput=()=>{confirmReset.disabled=word.value!=='RESET'}
$('cancelReset').onclick=()=>dialog.close()
dialog.onclose=()=>{resetToken=null;word.value=''}
confirmReset.onclick=async()=>{
 if(!resetToken||word.value!=='RESET'||confirmReset.disabled)return
 const token=resetToken
 confirmReset.disabled=preview.disabled=true
 dialog.close()
 $('resetStatus').textContent='Resetting the world…'
 try{
  const result=await request(null,'7d',0,'world-reset/'+token)
  $('resetStatus').textContent=result.stale?'Preview expired or the world changed. Review the counts again.':
   `World reset. Archived ${result.archived} items and placed two fresh starter postcards.`
 }catch{$('resetStatus').textContent='Reset status unknown. Check the preview before trying again.'}
 finally{preview.disabled=false}
}
