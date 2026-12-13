import {Vector3} from 'three'
import {chatCooldown,chatRadius,cleanChat} from './protocol.js'

const $=id=>document.getElementById(id)
const show=(id,value)=>{
 const el=$(id)
 if(el.hidden===!!value)el.hidden=!value
 if(value&&el.textContent!==value)el.textContent=value
}
const seconds=ms=>Math.max(0,Math.ceil(ms/1000))
const nearbyMs=8000,globalMs=12000

export function socialHud(release,sites){
 const chat=$('chat'),field=$('say'),messages=[],point=new Vector3()
 const log=$('globalLog'),echo=$('localEcho')
 const drafts={chat:'',globalChat:''}
 let channel='chat',ownMessage
 let mob,battle,photo,ignored,hitUntil=0,nextChat=0,send,connected=false,epoch=0
 const enabled=()=>(channel==='globalChat'?$('hearGlobal'):$('hear')).checked
 function selectChannel(type){
  drafts[channel]=field.value
  channel=type
  field.value=drafts[channel]
  const global=channel==='globalChat'
  $('nearbyTab').setAttribute('aria-pressed',String(!global))
  $('globalTab').setAttribute('aria-pressed',String(global))
  $('recent').hidden=global
  if(!global)$('recent').scrollTop=$('recent').scrollHeight
  field.placeholder=global?'Message everyone on campus…':'Message nearby players…'
  $('chatState').textContent=!enabled()?'Chat is muted. Enable it on the campus map.':
   global?'Everyone on campus · Fades after 12 seconds':'Within 18 m · Disappears after 8 seconds'
  field.focus()
 }
 function close(){
  if(chat.hidden)return
  field.blur();chat.hidden=true;$('talk').setAttribute('aria-expanded','false')
 }
 function toggle(type='chat'){
  if(!chat.hidden)return close()
  release()
  chat.hidden=false;$('talk').setAttribute('aria-expanded','true')
  selectChannel(type)
 }
 $('talk').onclick=()=>toggle()
 $('nearbyTab').onclick=()=>selectChannel('chat')
 $('globalTab').onclick=()=>selectChannel('globalChat')
 $('chatClose').onclick=close
 chat.onsubmit=e=>{
  e.preventDefault()
  const text=cleanChat(field.value),now=performance.now()
  if(!text)return close()
  if(!enabled()||!connected||now<nextChat){
   $('chatState').textContent=!connected?'Waiting for the connection…':!enabled()?'Enable this chat on the campus map.':'Wait a moment before sending again.'
   field.focus();return
  }
  nextChat=now+chatCooldown
  send({type:channel,text})
  field.value='';close()
 }
 function forget(i){
  const [m]=messages.splice(i,1)
  if(m===ownMessage){
   ownMessage=undefined
   echo.hidden=true;echo.textContent=''
  }
  m.node.remove();m.row.remove()
 }
 function clear(){while(messages.length)forget(0)}
 $('hear').onchange=clear
 $('hearGlobal').onchange=()=>log.replaceChildren()
 function receiveGlobal(text,who,mine){
  if(!$('hearGlobal').checked||document.hidden)return
  const row=document.createElement('p'),name=document.createElement('bdi')
  if(mine)row.className='mine'
  name.textContent=who
  row.append(name,document.createTextNode('  '+text))
  if(log.childElementCount>=5)log.firstElementChild.remove()
  log.append(row)
  row.animate([{opacity:1},{opacity:0}],{delay:globalMs-3000,duration:3000,fill:'forwards'})
  setTimeout(()=>row.remove(),globalMs)
 }
 function receive(text,who,peer){
  if(!$('hear').checked||document.hidden)return
  const row=document.createElement('p'),b=document.createElement('b')
  b.textContent=who
  row.append(b,document.createTextNode(text));$('recent').append(row)
  if(!chat.hidden&&channel==='chat')$('recent').scrollTop=$('recent').scrollHeight
  const node=document.createElement('div')
  node.hidden=true;node.textContent=text;node.dataset.speaker=who
  if(!peer)node.className='mine'
  $('bubbles').append(node)
  // Retain a small, expiring local transcript. Only the newest bubble
  // follows each visitor so a burst of messages can't stack offscreen.
  for(const m of messages)if(m.peer===peer)m.node.remove()
  const item={node,row,peer}
  // The server echoes accepted nearby messages. Share the speaker
  // bubble's lifetime so an older timeout can't clear a newer message.
  if(!peer){ownMessage=item;show('localEcho',text)}
  messages.push(item)
  if(messages.length>12)forget(messages[0]===ownMessage?1:0)
  setTimeout(()=>{const i=messages.indexOf(item);if(i>=0)forget(i)},nearbyMs)
 }
 function bubbles(camera,pose,local){
  for(let i=messages.length-1;i>=0;i--){
   const {peer,node}=messages[i]
   if(!node.isConnected)continue
   const p=peer?.p
   if(p&&Math.hypot(p.x-pose.x,p.z-pose.z,p.y-pose.y)>chatRadius){forget(i);continue}
   // Follow the animated head (including a local dancer in orbit view).
   // First-person and off-camera speech stays in the nearby transcript.
   const actor=peer?peer.actor:local
   if(!actor?.root.visible){node.hidden=true;continue}
   actor.rig.head.localToWorld(point.set(0,.31,-.02)).project(camera)
   if(Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1){
    node.hidden=true;continue
   }
   actor.label.visible=false
   node.hidden=false
   node.style.setProperty('--x',Math.round((1+point.x)*innerWidth/2)+'px')
   node.style.setProperty('--y',Math.round((1-point.y)*innerHeight/2-10)+'px')
  }
 }
 function event(msg,id,peers){
  const mine=msg.id===id,peer=peers.get(msg.id),who=mine?'You':peer?.name
  if(msg.type==='mob')mob=msg
  if(msg.type==='chat'&&who)receive(msg.text,who,peer)
  if(msg.type==='globalChat'&&who)receiveGlobal(msg.text,who,mine)
  if(msg.type==='photo'&&!mine&&who)photo={name:who,at:msg.at}
  if(msg.type==='battle')battle=msg
  if(msg.type==='confetti'&&msg.target&&(mine||msg.target===id)){
   hitUntil=performance.now()+1600
   show('hit',mine?'You tagged '+(peers.get(msg.target)?.name||'a visitor'):(who||'Someone')+' tagged you · C to toss back')
  }
 }
 $('hideMob').onclick=()=>{ignored=mob?.at;$('mob').hidden=true}
 function active(now=performance.now()){
  if(!mob||now-epoch<mob.at||now-epoch>=mob.until)return
  const site=sites()?.[mob.site]
  if(site)return site
 }
 function tick(now,joined){
  const time=now-epoch,site=active(now)
  const invite=!!site&&ignored!==mob.at
  if($('mob').hidden===invite)$('mob').hidden=!invite
  if(invite){
   show('mobTime',seconds(mob.until-time)+'s')
   $('mob').classList.toggle('compact',joined||time-mob.at>7000)
   show('mobSite',site.title)
   show('mobJoin',joined?'Leave':'Join')
   const title=(joined?'Leave':'Join')+' flash mob at '+site.title+' (J)'
   if($('attend').title!==title)$('attend').title=title
  }
  if(battle){
   const {hits,leader,high,tie,until,final}=battle
   if(time>until+5000){battle=null;show('battle','')}
   else{
    const result=tie?'Tie':(leader||'')+(final?' wins':' leads')
    show('battle','Confetti · '+(final?'Final':seconds(until-time)+'s')+' · You '+hits+' · '+result+' '+high)
   }
  }
  if(hitUntil&&now>hitUntil){show('hit','');hitUntil=0}
  if(photo){
   const left=seconds(photo.at-time)
   show('poseNotice',left?photo.name+' is taking a selfie in '+left+' · V to cheer':'')
   if(!left)photo=null
  }
 }
 return {
  toggle,close,bubbles,event,active,tick,
  get typing(){return !chat.hidden},
  connect(msg,start,broadcast){connected=true;epoch=start;mob=msg.mob;send=broadcast;ignored=null},
  reset(){
   connected=false;clear();log.replaceChildren();mob=battle=photo=null
   for(const id of ['mob','battle','poseNotice','hit'])$(id).hidden=true
  },
  get current(){return mob?.at},
  forgetPeer(peer){for(let i=messages.length-1;i>=0;i--)if(messages[i].peer===peer)forget(i)}
 }
}
