import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import sirv from 'sirv'
import {passport} from './passport.mjs'
import {attachRoom} from './room.mjs'
import {admin,adminConfig} from './admin.mjs'
import {activity} from './activity.mjs'
import {feedback} from './feedback.mjs'

const dist=fileURLToPath(new URL('../dist/',import.meta.url))
if(!existsSync(dist+'index.html'))throw Error('Build the tour first with npm run build')
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||4198)
const app=sirv(dist,{dev:process.env.HOMEWOOD_REBUILD==='1',etag:true,brotli:true,gzip:true,setHeaders(res,path){
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control',path.endsWith('.html')?'no-cache':'public, max-age=0, must-revalidate')
}})
const dir=process.env.STATE_DIRECTORY||process.env.HOMEWOOD_STATS_DIR
const stats=activity(dir),config=adminConfig(),inbox=config&&feedback(dir)
const walk=passport(dir,process.env.HOMEWOOD_ORIGIN||(process.env.CREDENTIALS_DIRECTORY?'https://homewoodwalk.com':'http://'+host+':'+port))
const dashboard=admin(stats,config,inbox,walk)
const server=createServer((req,res)=>{
 if(req.url==='/api/passport')return walk.handle(req,res)
 if(req.url==='/api/online'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({online:stats.online}))
 }else if(req.url==='/api/feedback'&&inbox){
  inbox.handle(req,res).catch(()=>res.writeHead(500).end())
 }else if(/^\/admin(?:[/?]|$)/.test(req.url)){
  dashboard(req,res).catch(()=>{if(!res.headersSent)res.writeHead(500);res.end()})
 }else app(req,res)
})
const shutdown=attachRoom(server,stats,walk)
server.listen(port,host,()=>console.log('Homewood listening on http://'+host+':'+port))
const close=()=>{stats.close();shutdown();server.close(()=>walk.close())}
process.once('SIGTERM',close)
process.once('SIGINT',close)
