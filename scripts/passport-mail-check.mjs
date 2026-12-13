// In-process transport and disposable database. Never contacts a mail server.
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import sirv from 'sirv'
import {passport} from '../server/passport.mjs'

const site=sirv('dist'),messages=[],errors=[]
const server=createServer((req,res)=>req.url==='/api/passport'?walk.handle(req,res):site(req,res))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://localhost:'+server.address().port
const walk=passport(null,origin,async(to,code)=>messages.push({to,code}))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(6500)
 page.on('pageerror',err=>errors.push(err.message))
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const verify=async action=>{
  await click('Use email')
  await page.fill('#leaf input[type=email]','demo@example.net')
  await click('Send code')
  await page.waitForSelector('[autocomplete=one-time-code]')
  await page.fill('[autocomplete=one-time-code]',messages.at(-1).code)
  await page.locator('#leaf').getByRole('button',{name:action,exact:true}).click()
 }
 await page.goto(origin)
 await page.waitForSelector('#enroll')
 await page.fill('#playerName','Maple')
 await page.click('#enroll')
 await verify('Create account')
 await click('Account')
 await click('Sign out')
 await page.click('#signIn')
 await verify('Sign in')
 await page.waitForSelector('#signIn:text("Account")')
 assert.equal(await page.inputValue('#playerName'),'Maple')
 await click('Account')
 assert.deepEqual(await page.locator('#leaf button').allTextContents(),['Sign out'])
 assert.doesNotMatch(await page.innerText('#leaf'),/privacy|research|my data/i)
 assert.equal(walk.store.one('SELECT consent FROM people WHERE registered=1').consent,0)
 await click('Sign out')
 await page.waitForSelector('#enroll')
 assert.equal(walk.store.one('SELECT count(*) n FROM addresses').n,1)
 assert.equal(messages.length,2)
 assert.deepEqual(errors,[])
 console.log('Mobile registration, sign-in, account controls and sign-out passed.')
}finally{await browser.close();server.close();walk.close()}
