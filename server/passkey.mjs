import {generateRegistrationOptions,generateAuthenticationOptions,
 verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import {hash,id,day,check} from './passport-db.mjs'
import {cleanName} from '../src/protocol.js'
import {personalPins} from '../src/places.js'

export function identity(store,origin,onChange,mail){
 const {one,run,transaction}=store
 const pending=new Map()
 const rpID=new URL(origin).hostname
 const secure=origin.startsWith('https:')
 const cookie=secure?'__Host-homewood':'hwLocal'
 function digest(req){
  const token=req.headers.cookie?.split(/; */).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
  if(token&&/^[0-9a-f]{64}$/.test(token))return hash(token)
 }
 function read(key){
  return key&&one('SELECT people.* FROM tokens JOIN people ON people.id=tokens.owner WHERE digest=? AND expires>?',key,Date.now())
 }
 function issue(res,owner,replace){
  if(replace)run('DELETE FROM tokens WHERE digest=?',replace)
  const value=id()+id(),ttl=owner?90*day:0
  const digest=hash(value)
  if(owner)run('INSERT INTO tokens VALUES(?,?,?)',digest,owner,Date.now()+ttl)
  res.setHeader('Set-Cookie',cookie+'='+(owner?value:'')+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+ttl/1000+(secure?'; Secure':''))
  return digest
 }
 function guest(res){
  const owner=id(),now=Date.now()
  run("INSERT INTO people(id,name,joined,seen,subject,variant) VALUES(?,'',?,?,?,?)",owner,now,now,id(),
   process.env.HOMEWOOD_HINT_TRIAL==='1'?(parseInt(owner[0],16)%2?'early':'standard'):'standard')
  issue(res,owner)
  return one('SELECT * FROM people WHERE id=?',owner)
 }
 async function keys(user,key,res,{action,mode,answer,name,merge}){
  const enrolling=mode==='register',now=Date.now()
  check(['login','register','delete'].includes(mode))
  if(enrolling)check(!user.registered,'Already registered.')
  if(action==='challenge'){
   for(const [k,v] of pending)if(v.until<now)pending.delete(k)
   check(pending.size<1024,'Please wait a minute.',429)
   const label=cleanName(name)||user.name||'Explorer'
   const options=enrolling?await generateRegistrationOptions({rpName:'Homewood Walk',rpID,
    userID:Buffer.from(user.id,'hex'),userName:label+' · '+user.id.slice(0,5),
    authenticatorSelection:{residentKey:'required',userVerification:'required'},attestationType:'none'}):
    await generateAuthenticationOptions({rpID,userVerification:'required'})
   pending.set(key,{mode,label,challenge:options.challenge,until:now+120000})
   return options
  }
  const saved=pending.get(key)
  pending.delete(key)
  check(saved&&saved.mode===mode&&saved.until>now,'Please restart sign-in.')
  const options={response:answer,expectedOrigin:origin,expectedRPID:rpID,expectedChallenge:saved.challenge,requireUserVerification:true}
  let credential,existing
  try{
   if(enrolling){
    const result=await verifyRegistrationResponse(options)
    if(result.verified)credential=result.registrationInfo.credential
   }else{
    existing=one('SELECT * FROM keys WHERE cid=?',String(answer.id))
    if(existing){
     const result=await verifyAuthenticationResponse({...options,credential:{id:existing.cid,publicKey:existing.pub,counter:existing.counter}})
     if(result.verified)credential={counter:result.authenticationInfo.newCounter}
    }
   }
  }catch{}
  check(credential&&read(key)?.id===user.id,'Could not verify this passkey.',403)
  const target=existing?.owner||user.id
  if(mode==='delete')check(target===user.id,'Choose your own passkey.',403)
  return complete(user,key,res,mode,target,merge,()=>{
   if(enrolling){
    run('INSERT INTO keys VALUES(?,?,?,?)',credential.id,user.id,credential.publicKey,credential.counter)
    return saved.label
   }
   check(run('UPDATE keys SET counter=? WHERE cid=? AND counter=?',credential.counter,existing.cid,existing.counter).changes)
  })
 }
 async function email(user,key,res,ip,data){
  const {action,mode,merge,name}=data
  check(mail&&['login','register','delete'].includes(mode))
  check(mode==='delete'?user.registered:!user.registered)
  const digest=await mail(key,ip,data)
  if(action==='sendCode')return {sent:true}
  const existing=one('SELECT owner FROM addresses WHERE digest=?',digest)
  if(mode==='register')check(!existing,'That email already has a passport. Choose Sign in.')
  else check(existing&&(mode!=='delete'||existing.owner===user.id),'Use the email that you registered with.',403)
  return complete(user,key,res,mode,existing?.owner||user.id,merge,()=>{
   if(mode==='register'){
    run('INSERT INTO addresses VALUES(?,?)',digest,user.id)
    return cleanName(name)||user.name||'Explorer'
   }
  })
 }
 function complete(user,key,res,mode,target,merge,verify){
  const fresh=read(key)
  check(fresh?.id===user.id&&!!fresh.registered===(mode==='delete'),'Restart sign-in.')
  const newKey=transaction(()=>{
   const label=verify()
   if(mode==='register'){
    run('UPDATE people SET name=?,registered=1 WHERE id=?',label,user.id)
   }else if(merge===true&&mode==='login'){
    run('INSERT OR IGNORE INTO stamps SELECT ?,badge,title,at FROM stamps WHERE owner=?',target,user.id)
    run('UPDATE objects SET carrier=NULL,held=NULL WHERE carrier=?',user.id)
    run('UPDATE objects SET author=? WHERE author=?',target,user.id)
    // Both identities may have pinned on the same wall. Archive any excess
    // in the combined journal, keeping the most recent notes on display.
    run(`UPDATE objects SET expires=? WHERE id IN (
     SELECT id FROM (SELECT o.id,row_number() OVER (PARTITION BY p.board ORDER BY o.at DESC,o.rowid DESC) slot
      FROM objects o JOIN pins p ON p.item=o.id WHERE o.author=? AND o.hidden=0 AND o.expires IS NULL)
     WHERE slot>?)`,Date.now(),target,personalPins)
    run('UPDATE OR IGNORE entries SET author=? WHERE author=?',target,user.id)
    run('DELETE FROM entries WHERE author=?',user.id)
    run('UPDATE mail SET owner=? WHERE owner=?',target,user.id)
    run('INSERT OR IGNORE INTO blocks SELECT ?,other FROM blocks WHERE owner=? AND other!=?',target,user.id,target)
    run('INSERT OR IGNORE INTO blocks SELECT owner,? FROM blocks WHERE other=? AND owner!=?',target,user.id,target)
    run('DELETE FROM people WHERE id=?',user.id)
   }
   return issue(res,mode==='delete'?null:target,key)
  })
  onChange(fresh,key,mode,target,newKey)
  return {ok:true}
 }
 return {read,digest,issue,guest,keys,email}
}
