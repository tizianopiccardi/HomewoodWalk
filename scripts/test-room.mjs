import {createServer} from 'node:http'
import {once} from 'node:events'
import sirv from 'sirv'
import {attachRoom} from '../server/room.mjs'
import {activity} from '../server/activity.mjs'

// Isolate synthetic traffic from visitors already exploring campus.
export async function testRoom(){
 const stats=activity()
 const app=sirv('dist',{etag:true,brotli:true,gzip:true})
 const server=createServer((req,res)=>req.url==='/api/online'?
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({online:stats.online})):app(req,res))
 const stop=attachRoom(server,stats)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return {url:'http://127.0.0.1:'+server.address().port,
  close(){stats.close();stop();server.close()}}
}
