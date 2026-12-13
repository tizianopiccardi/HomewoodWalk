import {createServer} from 'node:http'
import {passport} from './passport.mjs'
import {attachRoom} from './room.mjs'

// Dev and preview share a loopback room. If npm start is already running,
// both forward to its room. Elect a new owner when the current one exits.
export function campusRoom(){
 const port=4198,host='127.0.0.1'
 const proxy={'/live':{target:'http://'+host+':'+port,ws:true,changeOrigin:false}}
 proxy['/api/']=proxy['/admin']='http://'+host+':'+port
 function connect({httpServer}){
  if(!httpServer)return
  let stop,retry,closed=false
  let online=0,walk
  const start=()=>walk??=passport(null,process.env.HOMEWOOD_ORIGIN||'http://127.0.0.1:'+httpServer.address().port)
  const service=createServer((req,res)=>{
   if(req.url==='/api/passport')return start().handle(req,res)
   if(req.url==='/api/online')res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({online}))
   else res.writeHead(404).end()
  })
  function bind(){if(!closed)service.listen(port,host)}
  service.on('error',err=>{
   if(err.code!=='EADDRINUSE')throw err
   if(!closed)retry=setTimeout(bind,5000).unref()
  })
  service.on('listening',()=>{stop=attachRoom(service,{locate(){},record(type){if(type==='sessions')online++;if(type==='leave')online--}}, {digest:req=>start().digest(req),join:(...args)=>start().join(...args),leave:p=>walk?.leave(p),action:(...args)=>walk?.action(...args),update:p=>walk?.update(p),signal:(p,d)=>walk?.signal(p,d)})})
  httpServer.once('close',()=>{
   closed=true;clearTimeout(retry);stop?.();service.close(()=>walk?.close())
  })
  bind()
 }
 return {name:'campus-room',config:()=>({server:{proxy},preview:{proxy}}),configureServer:connect,configurePreviewServer:connect}
}
