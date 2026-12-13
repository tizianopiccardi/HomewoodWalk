import {createECDH,createDecipheriv,createHash} from 'node:crypto'
import {readFileSync,writeFileSync,appendFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'

// Store the same sealed envelopes the browser sends. A separate private key
// in the service's state directory survives dashboard password changes.
export function feedback(dir){
 const key=createECDH('prime256v1'),limits=new Map(),messages=[]
 const file=dir&&join(dir,'feedback.jsonl'),secret=dir&&join(dir,'inbox.key')
 if(secret&&existsSync(secret))key.setPrivateKey(readFileSync(secret))
 else{
  key.generateKeys()
  if(secret)writeFileSync(secret,key.getPrivateKey(),{flag:'wx',mode:0o600})
 }
 function open({pub,iv,data,at}){
  const bytes=Buffer.from(data,'base64')
  const shared=key.computeSecret(Buffer.from(pub,'base64'))
  const decipher=createDecipheriv('aes-256-gcm',createHash('sha256').update(shared).digest(),Buffer.from(iv,'base64'))
  decipher.setAuthTag(bytes.subarray(-16))
  const {message,email}=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(0,-16)),decipher.final()]))
  if(typeof message!=='string'||!message.trim()||message.length>1500||typeof email!=='string'||email.length>254||
   (email&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)))throw Error('Invalid message')
  return {message:message.trim(),email,at}
 }
 if(file&&existsSync(file)){
  for(const line of readFileSync(file,'utf8').split('\n'))if(line){
   try{messages.push(open(JSON.parse(line)))}catch{console.error('Unable to read a saved message')}
  }
 }
 async function handle(req,res){
  const send=(status,body)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'}).end(JSON.stringify(body))
  if(req.method==='GET')return send(200,{pub:key.getPublicKey('base64')})
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send(400)
  const now=Date.now(),ip=process.env.CREDENTIALS_DIRECTORY?req.headers['x-homewood-client']||'proxy':req.socket.remoteAddress
  for(const [id,b] of limits)if(now>=b.until)limits.delete(id)
  if(limits.size>=4096&&!limits.has(ip))return send(429)
  const rate=limits.get(ip)||{until:now+60000,count:0}
  limits.set(ip,rate)
  if(++rate.count>5||messages.length>=10000)return send(429)
  try{
   let body=''
   for await(const part of req){body+=part;if(body.length>9500)return send(413)}
   const {pub,iv,data}=JSON.parse(body)
   if(![pub,iv,data].every(s=>typeof s==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(s)))return send(400)
   if(Buffer.byteLength(pub,'base64')!==65||Buffer.byteLength(iv,'base64')!==12||
      Buffer.byteLength(data,'base64')<=16)return send(400)
   const envelope={pub,iv,data,at:now}
   const message=open(envelope)
   if(file)appendFileSync(file,JSON.stringify(envelope)+'\n',{mode:0o600})
   messages.push(message)
   send(201,{saved:true})
  }catch(e){send(e.code?.startsWith('E')&&!e.code.startsWith('ERR_')?503:400)}
 }
 function page(index){
  const end=Math.max(0,messages.length-index*10)
  return {count:messages.length,items:messages.slice(Math.max(0,end-10),end).reverse()}
 }
 return {handle,page}
}
