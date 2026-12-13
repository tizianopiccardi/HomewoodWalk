const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
async function seal(message,email){
 const api=crypto.subtle
 const {pub}=await (await fetch('/api/feedback',{cache:'no-store'})).json()
 const params={name:'ECDH',namedCurve:'P-256'}
 const recipient=await api.importKey('raw',Uint8Array.from(atob(pub),c=>c.charCodeAt(0)),params,false,[])
 const pair=await api.generateKey(params,true,['deriveBits'])
 const shared=await api.deriveBits({name:'ECDH',public:recipient},pair.privateKey,256)
 const key=await api.importKey('raw',await api.digest('SHA-256',shared),'AES-GCM',false,['encrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await api.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify({message,email})))
 return JSON.stringify({iv:b64(iv),data:b64(data),pub:b64(await api.exportKey('raw',pair.publicKey))})
}
export function setupInfo(release){
 const $=id=>document.getElementById(id)
 const box=$('feedback'),form=$('note'),status=$('sent'),message=$('message')
 $('info').onclick=()=>{
  release()
  status.textContent=''
  box.showModal()
 }
 $('dismiss').onclick=()=>box.close()
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!message.value.trim()){message.focus();return}
  if(!crypto.subtle){status.textContent='Open the HTTPS site to send feedback.';return}
  $('send').disabled=true;status.textContent='Sending…'
  try{
   const body=await seal(message.value.trim(),$('reply').value.trim())
   const res=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body})
   if(res.status===429){status.textContent='Please wait a minute and try again.';return}
   if(!res.ok)throw Error()
   form.reset();status.textContent='Thank you! Your message was sent.'
  }catch{status.textContent='Could not send. Please retry or use the email above.'}
  finally{$('send').disabled=false}
 }
}
export function visitorCount(){
 const badge=document.getElementById('online'),text=document.getElementById('onlineCount')
 const nav=badge.parentElement
 // Keep the same live status in the active dialog, including the map.
 const sync=()=>{
  const modal=document.querySelector('dialog[open]')
  if(modal)modal.querySelector('.counter').append(badge)
  else if(badge.parentElement!==nav)nav.prepend(badge)
 }
 for(const d of document.querySelectorAll('dialog'))new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']})
 const choosing=()=>document.body.classList.contains('choosing')
 async function poll(){
  if(!choosing())return
  try{
   const {online}=await (await fetch('/api/online',{cache:'no-store'})).json()
   if(choosing()){text.textContent=online+' online';badge.dataset.live='true'}
  }catch{if(choosing())text.textContent='Offline'}
  if(choosing())setTimeout(poll,6500)
 }
 poll()
}
