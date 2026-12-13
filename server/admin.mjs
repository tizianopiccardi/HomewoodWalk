import {report} from './passport-report.mjs'
import {readFileSync} from 'node:fs'
import {createHmac,randomBytes,timingSafeEqual,createCipheriv} from 'node:crypto'
import {join} from 'node:path'

export function adminConfig(){
 const path=process.env.HOMEWOOD_ADMIN_FILE||
   (process.env.CREDENTIALS_DIRECTORY&&join(process.env.CREDENTIALS_DIRECTORY,'admin'))
 if(!path)return null
 return JSON.parse(readFileSync(path,'utf8'))
}
export function admin(activity,config,inbox,walk){
 const files=new Map([['','text/html'],['admin.css','text/css'],['admin.js','text/javascript'],['gilman.jpg','image/jpeg']].map(([key,type])=>
  [key,[type,readFileSync(new URL('./admin/'+(key||'index.html'),import.meta.url))]]))
 const challenges=new Map(),failures=new Map()
 // Only public geometry is used for the base layer. Time data always
 // travels through the authenticated stats response.
 if(config){
  const read=name=>JSON.parse(readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)))
  const {buildings,paths}=read('campus')
  const plan={border:read('border'),buildings:buildings.map(([p])=>p),
   paths:[...paths,...read('walkways').extra].map(([p])=>p)}
  files.set('plan.json',['application/json',JSON.stringify(plan)])
  files.set('heat.js',['text/javascript',readFileSync(new URL('./admin/heat.js',import.meta.url))])
 }
 const key=config&&Buffer.from(config.key,'hex')
 if(config&&key.length!==64)throw Error('Invalid admin configuration')
 return async function handle(req,res){
  const url=new URL(req.url,'http://localhost')
  const name=url.pathname.replace(/^\/admin\/?/,'')
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'")
  function send(code,body){
   res.writeHead(code,{'Content-Type':'application/json'})
   res.end(body?JSON.stringify(body):undefined)
  }
  if(!config)return send(404)
  if(files.has(name)&&req.method==='GET'){
   const [type,body]=files.get(name)
   res.writeHead(200,{'Content-Type':type});return res.end(body)
  }
  const ip=req.socket.remoteAddress==='127.0.0.1'&&process.env.CREDENTIALS_DIRECTORY?
   req.headers['x-homewood-client']||'proxy':req.socket.remoteAddress
  const now=Date.now()
  for(const [id,{until}] of challenges){if(until>now)break;challenges.delete(id)}
  for(const [id,{until}] of failures)if(until<=now)failures.delete(id)
  if(failures.get(ip)?.count>=10)return send(429)
  if(name==='challenge'&&req.method==='GET'){
   if(challenges.size>=1024)return send(429)
   const nonce=randomBytes(24).toString('hex')
   challenges.set(nonce,{ip,until:now+30000})
   return send(200,{nonce,salt:config.salt})
  }
  if(name!=='stats'||req.method!=='POST')return send(404)
  if(req.headers['content-type']!=='application/json')return send(415)
  let message
  try{
   let body=''
   for await(const part of req){
    body+=part
    if(body.length>512)return send(413)
   }
   message=JSON.parse(body)
  }catch{return send(400)}
  const {nonce,proof,range,page=0,command=''}=message||{}
  if(typeof command!=='string'||command.length>96||command&&!walk)return send(400)
  if(!Number.isSafeInteger(page)||page<0||page>1000)return send(400)
  if(!['1h','24h','7d'].includes(range)||typeof nonce!=='string'||typeof proof!=='string')return send(400)
  const challenge=challenges.get(nonce)
  challenges.delete(nonce)
  if(!challenge||challenge.ip!==ip||challenge.until<=Date.now())return send(401)
  const aad=nonce+':'+range+':'+page+(command?':'+command:'')
  const expected=createHmac('sha256',key.subarray(0,32)).update(aad).digest()
  if(!/^[0-9a-f]{64}$/.test(proof)||!timingSafeEqual(expected,Buffer.from(proof,'hex'))){
   if(failures.size>=4096&&!failures.has(ip))return send(429)
   const entry=failures.get(ip)||{count:0,until:now+60000}
   entry.count++;failures.set(ip,entry)
   return send(401)
  }
  failures.delete(ip)
  // The password and reusable keys stay off the network. Bind each encrypted
  // response to its one-use challenge and selected chart range.
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',key.subarray(32),iv)
  cipher.setAAD(Buffer.from(aad))
  const result=command?report(walk,command):{...activity.summary(range),inbox:inbox?.page(page)}
  if(!result)return send(400)
  const bytes=Buffer.concat([cipher.update(JSON.stringify(result)),cipher.final(),cipher.getAuthTag()])
  return send(200,{iv:iv.toString('hex'),data:bytes.toString('base64')})
 }
}
