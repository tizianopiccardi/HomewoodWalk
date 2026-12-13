import {createHmac,randomInt,timingSafeEqual} from 'node:crypto'
import nodemailer from 'nodemailer'
import {check,id} from './passport-db.mjs'

// The site only submits outbound mail to the loopback MTA. In particular,
// neither message headers nor arbitrary body content come from visitors.
export function localDelivery(){
 if(process.env.HOMEWOOD_MAIL!=='1')return
 const smtp=nodemailer.createTransport({host:'127.0.0.1',port:25,ignoreTLS:true,
  connectionTimeout:2500,greetingTimeout:2500,socketTimeout:5000})
 return async(to,code,mode)=>{
  const purpose={register:'create a passport',login:'sign in',delete:'permanently delete your passport'}[mode]
  await smtp.sendMail({from:'Homewood Walk <noreply@mail.homewoodwalk.com>',to:{address:to,name:''},
   subject:'Your Homewood Walk verification code',
   text:'Use '+code+' to '+purpose+' in the browser where you requested it.\n\nThis code expires in ten minutes. Do not share it. If you did not request this, ignore this email.'})
 }
}

export function mailCodes(store,deliver,throttle){
 if(!deliver)return
 const {run,one}=store
 run('INSERT OR IGNORE INTO secrets VALUES(?,?)','mail',id()+id())
 const secret=one("SELECT value FROM secrets WHERE name='mail'").value
 const digest=value=>createHmac('sha256',secret).update(value).digest('hex')
 const pending=new Map()
 return async function mail(key,ip,{action,mode,email,code}){
  const now=Date.now()
  if(action==='sendCode'){
   const address=typeof email==='string'?email.trim().toLowerCase():''
   check(address.length<=254&&/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(address)&&
    address.indexOf('@')<=64,'Enter a valid email address.')
   const recipient=digest(address)
   throttle('send'+key,1)
   throttle('recipient'+recipient,4,3600000)
   throttle('smtp'+ip,10,3600000)
   throttle('outgoing',120,3600000)
   for(const [k,v] of pending)if(v.until<=now)pending.delete(k)
   const pin=String(randomInt(100000000)).padStart(8,'0')
   const item={recipient,mode,token:digest(key+pin),tries:5,until:now+600000}
   pending.set(key,item)
   try{await deliver(address,pin,mode)}
   catch{if(pending.get(key)===item)pending.delete(key);check(false,'Mail is temporarily unavailable. Try again later.',503)}
   return
  }
  const item=pending.get(key)
  check(item&&item.mode===mode&&item.until>now,'Request a new code in this browser.',403)
  if(--item.tries===0)pending.delete(key)
  check(typeof code==='string'&&/^\d{8}$/.test(code)&&timingSafeEqual(Buffer.from(item.token),Buffer.from(digest(key+code))),
   'That code did not match. Check your email.',403)
  pending.delete(key)
  return item.recipient
 }
}
