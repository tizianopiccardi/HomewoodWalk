import './passport.css'
import {finds} from './finds.js'
import {boards,boardView,boardSize,personalPins} from './places.js'

const $=id=>document.getElementById(id)
const el=(type,text,style)=>{
 const node=document.createElement(type)
 if(text!=null)node.textContent=text
 if(style)node.className=style
 return node
}
const when=at=>new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'})
const label={note:'Read note',card:'Open postcard',jay:'Collect Golden Jay stamp',board:'Read campus board'}
const pages=['Today','Journal','Stamps','Profile']
export function passportUI(){
 const touch=matchMedia('(pointer:coarse)').matches
 const panel=$('passport'),leaf=$('leaf'),error=$('bookError'),inspect=$('inspect'),button=$('passportBtn')
 let profile,session,send,pins,near,release,toastTimer,joined=false,book,opened,lastActivity=Date.now(),idle=false
 const guide=$('jayGuide')
 let busy=false,held=false,tab=0,travel
 async function call(action,fields={}){
  const res=await fetch('/api/passport',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,session,...fields}),signal:AbortSignal.timeout(8500)})
  const result=await res.json()
  if(!res.ok)throw Error(result.error)
  return result
 }
 function signal(kind,value,item){if(profile?.consent)send?.({type:'signal',kind,value,item})}
 function toast(text){
  const box=$('stampToast')
  box.textContent=text;box.hidden=false
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,3800)
 }
 function logRead(){
  if(opened)signal('reading_seconds',Math.round((Date.now()-opened.at)/1000),opened.id)
  opened=null
 }
 function reset(){
  logRead()
  leaf.replaceChildren()
  error.hidden=true
  panel.scrollTop=0
  $('sections').hidden=!joined
  $('sections').replaceChildren(...pages.map((name,i)=>btn(name,()=>page(i),tab===i?'selected':'')))
 }
 function show(){
  if(panel.open)return
  release?.()
  panel.showModal()
 }
 async function perform(fn){
  if(busy)return
  busy=true;error.hidden=true
  try{await fn()}catch(e){
   if(!panel.open)return toast('Unable to connect. Please try again.')
   error.hidden=false;error.textContent=e.message||'Try again.'
   panel.scrollTop=0
  }finally{busy=false}
 }
 function btn(name,fn,style=''){
  const b=el('button',name,style)
  b.type='button';b.onclick=()=>perform(fn)
  return b
 }
 const row=(...nodes)=>{const r=el('div',null,'bookRow');r.append(...nodes);return r}
 const heading=t=>el('h3',t)
 const note=t=>el('p',t)
 const sub=t=>el('small',t)
 const hero=(...nodes)=>{const v=el('div',null,'folio');v.append(...nodes);return v}
 function finish(text){
  panel.close();toast(text)
 }
 function editor(title,placeholder,submit,fn){
  const area=el('textarea')
  area.maxLength=140;area.rows=3;area.placeholder=placeholder
  area.setAttribute('aria-label',placeholder)
  leaf.append(heading(title),area,note('Public · 140 characters. Keep personal information private.'),
   btn(submit,async()=>{if(!area.value.trim())return area.focus();await fn(area.value)},'ink'))
 }
 function create(kind){
  reset()
  const card=kind==='card'
  leaf.append(sub('At your feet'),note(card?'Ask a question or start a story. Each visitor can add a line and carry it to the next stop.':'A note lasts 48 hours. Hearts keep it here for up to a week. You can have three active notes.'))
  editor(card?'Start a postcard':'Leave a campus note',card?'What would you ask the next visitor?':'A thought for the next person…',card?'Place postcard':'Pin note',async text=>{
   await call(kind,{text});finish(card?'Your postcard is waiting for its first traveler.':'Note pinned. Find replies in your journal.')
  })
 }
 async function openBoard(board){
  const {notes}=await call('board',{board:board.id})
  reset()
  opened={id:board.id,at:Date.now()}
  leaf.append(sub('Campus board · '+board.wall),heading(board.title))
  const full=notes.filter(n=>n.mine).length>=personalPins
  if(full)leaf.append(note('You have two notes here. Open one to remove it before posting another.'))
  else leaf.append(btn('Pin a sticky note',()=>{
   reset()
   leaf.append(btn('← '+board.title+' board',()=>openBoard(board),'quiet'))
   editor('Pin to '+board.title,'Leave a message for campus…','Pin to board',async text=>{
    await call('pin',{board:board.id,text})
    await openBoard(board)
   })
  },'ink'))
  leaf.append(note(`This board keeps the latest ${boardSize} notes. Each visitor can pin two. Older notes move to the journal.`))
  const grid=el('div',null,'noticeBoard')
  if(!notes.length)grid.append(el('div','Be the first to leave a note here.','emptyBoard'))
  for(const n of notes){
   const sticky=btn('',()=>openItem(n.id,board),'sticky')
   sticky.append(el('span',n.body),sub((n.mine?'You':n.author)+' · '+when(n.at)))
   grid.append(sticky)
  }
  leaf.append(grid,btn('Refresh board',()=>openBoard(board),'quiet'))
 }
 async function openItem(item,board){
  const o=await call('open',{item})
  reset()
  opened={id:item,at:Date.now()}
  const card=o.kind==='card',live=o.expires===null||o.expires>Date.now()
  const site=boards.find(b=>b.id===o.board)
  if(board)leaf.append(btn('← '+board.title+' board',()=>openBoard(board),'quiet'))
  const paper=el('article',null,card?'letter bluePaper':'letter')
  const state=!live?'Archived':site?'Pinned':'Until '+when(o.expires)
  paper.append(sub((card?'Traveling postcard':site?site.title+' board':'Campus note')+' · '+when(o.at)),el('blockquote',o.body),note('From '+o.author+' · '+state))
  leaf.append(paper)
  const act=async(action,fields={})=>{
   await call(action,{item,...fields})
   return openItem(item,board)
  }
  function tools(e){
   const entry=e?.id
   const tool=(name,action)=>btn(name,async()=>{
    if(!confirm(name+'?'))return
    await call(action,{item,entry})
    if(board)return openBoard(board)
    finish(action==='remove'?'Removed.':'Posts from this author are now hidden.')
   },'quiet')
   if(e?e.mine:o.mine)return tool('Remove','remove')
   return row(tool('Report & hide','report'),tool('Block author','block'))
  }
  if(!card&&live)leaf.append(row(btn((o.liked?'♥ ':'♡ ')+o.hearts,()=>act('heart')),btn(o.saved?'Unsave':'Save to journal',()=>act('save'))))
  if(card&&live){
   if(o.carrying){
    editor('Pass it forward','Add a line at your next stop','Deliver here',async text=>{
     await call('drop',{item,text});held=false;finish('Delivered. Follow its journey in your journal.')
    })
    leaf.append(btn('Return to last stop',async()=>{await call('return',{item});held=false;finish('Postcard returned.')},'quiet'))
   }else if(!o.held)leaf.append(btn('Carry this postcard',async()=>{
    await call('pickup',{item});held=true
    panel.close();toast('Travel 15 m, then '+(touch?'tap Deliver postcard':'press E to deliver')+'. You have 15 minutes.')
   },'ink'))
   else leaf.append(note('On the move with another visitor.'))
  }
  if(!o.system)leaf.append(tools())
  if(card){
   const legs=o.entries.filter(e=>e.place)
   leaf.append(heading(legs.length+' stops'))
   if(legs.length)leaf.append(routeMap(legs))
  }
  for(const e of o.entries){
   const reply=el('article',null,'response')
   reply.append(sub([e.author,e.place,when(e.at)].filter(Boolean).join(' · ')),note(e.body),tools(e))
   leaf.append(reply)
  }
  if(!card&&live&&o.entries.length<50)editor('Leave a reply','Write your reply','Reply',text=>act('reply',{text}))
 }
 function routeMap(legs){
  const map=el('canvas')
  map.width=880;map.height=360
  const ctx=map.getContext('2d')
  const list=legs.map(e=>[e.x,e.z])
  const xs=list.map(p=>p[0]),zs=list.map(p=>p[1])
  const x=(Math.max(...xs)+Math.min(...xs))/2,z=(Math.max(...zs)+Math.min(...zs))/2
  const scale=Math.min(770/Math.max(1,Math.max(...xs)-Math.min(...xs)),280/Math.max(1,Math.max(...zs)-Math.min(...zs)))
  ctx.fillStyle='#193747';ctx.fillRect(0,0,880,360)
  ctx.lineWidth=4;ctx.strokeStyle='#f8cc7a';ctx.fillStyle='#fff5e1'
  ctx.beginPath()
  for(const [u,v] of list)ctx.lineTo(440+(u-x)*scale,180+(v-z)*scale)
  ctx.stroke()
  for(const [u,v] of list){ctx.beginPath();ctx.arc(440+(u-x)*scale,180+(v-z)*scale,9,0,Math.PI*2);ctx.fill()}
  return map
 }
 async function jay(){
  const {title,rank}=await call('claim')
  reset()
  leaf.append(hero(sub('Stamp collected'),el('div','✦','sun'),heading('Golden Jay · '+title),note('You were explorer #'+rank+' today. A new hiding place opens at midnight in Baltimore.')),
   btn('Back to the walk',()=>panel.close(),'ink'))
  if(!profile.registered){
   signal('prompt_shown')
   leaf.append(btn('Keep your stamps with an account',()=>auth('register')))
  }
 }
 function today(){
  const found=book.badges.find(b=>b.badge==='jay-'+book.day)
  const clue=hero(sub('Daily mystery · '+book.day),heading(found?'Found · '+found.title:'Find the '+book.edition+' Jay'),
   note(found?'Come back after midnight in Baltimore for the next clue.':book.clue))
  if(!found){
   clue.append(note('Look for a golden bird on a blue pedestal. Follow the arrows nearby, then '+(touch?'tap the prompt':'press E')+' to collect today’s stamp.'))
   if(book.hint)clue.append(note('Look near '+book.hint+'.'))
   else{
    const hint=btn('Reveal a hint',async()=>{
     const answer=await call('hint')
     hint.replaceWith(note('Look near '+answer.hint+'.'))
    })
    clue.append(hint)
   }
   if(book.hint)signal('hint_shown')
  }
  leaf.append(clue)
  const count=book.mail.filter(m=>!m.opened).length
  if(count)leaf.append(btn(count+' new journal updates →',()=>page(1),'ink'))
  if(book.carrying)leaf.append(btn('Deliver your postcard',()=>openItem(book.carrying.id),'ink'))
  leaf.append(heading('Leave something here'),note('Pin a thought to this spot or send a story across campus. Look for yellow notes and blue envelopes as you walk.'),
   row(btn('Leave a note',()=>create('note'),'ink'),btn('Start a postcard',()=>create('card'))))
  const links=el('div',null,'boardLinks')
  for(const b of boards){
   const visit=btn(b.title+' →',()=>{
    panel.close()
    travel(...boardView(b))
   })
   visit.setAttribute('aria-label',b.title+' →')
   visit.append(sub(b.wall))
   links.append(visit)
  }
  leaf.append(heading('Campus boards'),note('Visit a board to read and pin sticky notes. They stay until the board fills up.'),links)
 }
 function journal(){
  leaf.append(heading('Your journal'))
  if(!book.mail.length&&!book.history.length)leaf.append(note('Save a note, reply to someone or carry a postcard. Your shared stories will appear here.'),btn('Write a note',()=>create('note'),'ink'))
  if(book.mail.length)leaf.append(btn('Mark updates read',async()=>{await call('readMail');await page(1)},'quiet'))
  for(const m of book.mail.slice(0,8))leaf.append(btn((m.opened?'':'● ')+m.body+' · '+when(m.at),()=>openItem(m.item),'list'))
  if(book.history.length)leaf.append(sub('Saved & shared'))
  for(const h of book.history)leaf.append(btn((h.expires!==null&&h.expires<=Date.now()?'Archived':h.board?'Pinned':h.kind==='card'?'Postcard':'Note')+' · '+h.body,()=>openItem(h.id),'list'))
 }
 function album(){
  const ids=new Set(book.badges.map(b=>b.badge))
  const count=book.buildings.filter(b=>ids.has(b.id)).length
  leaf.append(heading(count+' of '+book.buildings.length+' buildings'),note('Walk close to each building to collect its stamp. Join a flash mob or help a postcard travel for special editions.'))
  const grid=el('div',null,'stampGrid')
  for(const b of book.badges){
   const stamp=el('div',null,'seal')
   stamp.append(el('b',b.badge.startsWith('jay-')?'✦':'⌂'),el('strong',b.title),sub(when(b.at)))
   grid.append(stamp)
  }
  leaf.append(grid)
  const list=el('details')
  list.append(el('summary','Still to explore'),note(book.buildings.filter(b=>!ids.has(b.id)).map(b=>b.title).join(' · ')))
  leaf.append(list)
 }
 async function auth(mode){
  show();reset()
  const enrolling=mode==='register'
  leaf.append(heading(enrolling?'Keep your passport':'Sign in'),
   note(enrolling?'Keep your guest name, notes and stamps. Choose a sign-in method you can access when you return.':'Use the same method you chose when you registered.'))
  const merge=el('input');merge.type='checkbox'
  if(!enrolling&&!profile.registered){
   const l=el('label')
   l.append(merge,' Merge this guest’s stamps, notes and postcards into my account.')
   leaf.append(l,note('Signing in replaces this guest session. Unmerged guest progress cannot be recovered here.'))
  }
  const done=byEmail=>{
   if(!enrolling){location.reload();return}
   profile.registered=true
   profile.byEmail=byEmail
   $('enroll').hidden=true
   $('signIn').textContent='Account'
   finish('Passport saved. Sign in with your '+(byEmail?'email':'passkey')+' when you return.')
  }
  if(profile.mailEnabled){
   leaf.append(btn('Use email',()=>{
    reset()
    const email=el('input')
    email.type='email';email.autocomplete='email';email.required=true
    email.placeholder='Email address';email.setAttribute('aria-label','Email address')
    leaf.append(heading(enrolling?'Register by email':'Sign in by email'),email,
     note('We use your email for one-time codes. Your address stays private. Delivery may take a few minutes.'),
     btn('Send code',async()=>{
      if(!email.reportValidity())return
      await call('sendCode',{mode,email:email.value})
      reset()
      const code=el('input')
      code.type='text';code.inputMode='numeric';code.maxLength=8;code.autocomplete='one-time-code'
      code.placeholder='8-digit code';code.setAttribute('aria-label',code.placeholder)
      leaf.append(heading('Check your inbox'),note('Enter the code sent to '+email.value+'. It expires in 10 minutes. Check spam if it has not arrived.'),code,
       btn(enrolling?'Create account':'Sign in',async()=>{
        await call('verifyCode',{mode,code:code.value.trim(),merge:merge.checked,name:$('playerName').value})
        done(true)
       },'ink'),btn('Start over',()=>auth(mode),'quiet'))
      code.focus()
     },'ink'),btn('Back',()=>auth(mode),'quiet'))
    email.focus()
   }))
  }
  if(!isSecureContext||!window.PublicKeyCredential||location.hostname==='127.0.0.1'){
   leaf.append(note('Passkeys need a supported browser on HTTPS or localhost. You can still walk as a guest.'));return
  }
  const optionsJSON=await call('challenge',{mode,name:$('playerName').value})
  const api=await import('@simplewebauthn/browser')
  leaf.append(btn(enrolling?'Create passkey':'Use passkey',async()=>{
   let answer
   try{answer=await (enrolling?api.startRegistration:api.startAuthentication)({optionsJSON})}
   catch{throw Error('Passkey canceled or unavailable. Try again on a device with screen lock enabled.')}
   await call('verify',{mode,answer,merge:merge.checked})
   done(false)
  },'ink'))
 }
 function account(){
  leaf.append(heading(profile.name||$('playerName').value),note(profile.registered?(profile.byEmail?'Registered · Email sign-in':'Registered · Passkey sign-in'):'Guest · Saved in this browser'))
  if(!profile.registered)leaf.append(row(btn('Create account',()=>auth('register'),'ink'),btn('Sign in',()=>auth('login'))))
  if(profile.registered)leaf.append(btn('Sign out',async()=>{await call('logout');location.reload()}))
 }
 async function page(i){
  tab=i;show();reset()
  if(i===3)return account()
  leaf.append(el('p','Opening your passport…','opening'))
  book=await call('book')
  held=!!book.carrying
  leaf.replaceChildren()
  ;[today,journal,album][i]()
 }
 function read(interact=false){
  if(!profile||panel.open)return
  perform(async()=>{
   show();reset()
   if(interact&&near){
    if(near.kind==='jay')return jay()
    if(near.kind==='board')return openBoard(boards.find(b=>b.id===near.id))
    return openItem(near.id)
   }
   if(interact&&held){
    const state=await call('book')
    held=!!state.carrying
    if(held)return openItem(state.carrying.id)
   }
   return page(0)
  })
 }
 const start=call('start').then(u=>{
  profile=u
  button.hidden=$('accountLinks').hidden=false
  if(u.name&&!joined&&document.activeElement!==$('playerName'))$('playerName').value=u.name
  if(u.registered){$('signIn').textContent='Account';$('enroll').hidden=true}
 }).catch(()=>{})
 button.onclick=()=>read()
 inspect.onclick=()=>read(true)
 $('shutBook').onclick=()=>panel.close()
 panel.addEventListener('close',logRead)
 $('signIn').onclick=()=>perform(()=>profile?.registered?page(3):auth('login'))
 $('enroll').onclick=()=>perform(()=>auth('register'))
 for(const [key,id] of [['selfie_saved','savePhoto'],['muted','sound'],['chat_muted','hear'],['chat_muted','hearGlobal'],['invite_dismissed','hideMob']]){
  $(id).addEventListener('click',()=>signal(key))
 }
 $('lighting').addEventListener('change',()=>signal('light_changed',$('lighting').selectedIndex))
 new MutationObserver(()=>{if(!$('mob').hidden)signal('invite_seen')}).observe($('mob'),{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',()=>signal(document.hidden?'tab_hidden':'tab_visible'))
 for(const kind of ['pointerdown','keydown','touchmove'])document.addEventListener(kind,()=>{
  lastActivity=Date.now();if(idle){idle=false;signal('idle_ended')}
 },{passive:true})
 setInterval(()=>{if(!idle&&Date.now()-lastActivity>60000){idle=true;signal('idle_started')}},10000)
 return {
  get open(){return panel.open},signal,read,
  async join(name){
   joined=true
   try{await start;if(profile)profile=await call('settings',{name})}catch{toast('Offline · Progress unavailable')}
  },
  attach(scene,surface,camera,stop,changed,walk){release=stop;travel=walk;pins=finds(scene,surface,camera,signal,changed)},
  disconnect(){session=send=null;near=null;inspect.hidden=guide.hidden=true;pins?.reset([])},
  receive(msg,broadcast){
   if(msg.session){
    session=msg.session;send=broadcast
    signal(matchMedia('(pointer:coarse)').matches?'mobile':'desktop')
    call('summary').then(b=>{
     held=b.held
     const count=b.count
     if(count)toast(count+' new updates in your passport')
    }).catch(()=>{})
   }
   if(msg.worldReset){
    held=false;near=null;inspect.hidden=true
    if(opened)panel.close()
    toast('Campus posts refreshed. Previous posts are archived.')
   }
   if(msg.items)pins.reset(msg.items)
   if(msg.stamp)toast('Stamp collected · '+msg.stamp.title)
  },
  sample(x,z,t){
   if(!session)return
   const update=pins.sample(x,z,t)
   if(!update)return
   near=update.nearest
   if(guide.textContent!==update.guide)guide.textContent=update.guide
   if(guide.hidden===!!update.guide)guide.hidden=!update.guide
   if(inspect.dataset.kind!==(near?.kind||''))inspect.dataset.kind=near?.kind||''
   const title=near?label[near.kind]:held?'Deliver postcard':''
   const caption=touch?title:title+'  ·  E'
   if(inspect.textContent!==caption)inspect.textContent=caption
   if(inspect.hidden===!!title)inspect.hidden=!title
  }
 }
}
