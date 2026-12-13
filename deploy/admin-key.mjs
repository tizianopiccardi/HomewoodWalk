// Read from a private stdin, without a password on the command line.
import {readFileSync,writeFileSync} from 'node:fs'
import {randomBytes,pbkdf2Sync} from 'node:crypto'
const password=readFileSync(0,'utf8').replace(/\r?\n$/,'')
if(!password)throw Error('Empty password')
const salt=randomBytes(24).toString('hex')
const key=pbkdf2Sync(password,salt,600000,64,'sha256').toString('hex')
writeFileSync(process.argv[2],JSON.stringify({salt,key}),{flag:'wx',mode:0o600})
