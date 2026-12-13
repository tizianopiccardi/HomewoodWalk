// Regenerate from the same master as the desktop stream. Each piece has
// the next 80 ms of audio as a tail for a sample-clock crossfade.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {pieceSeconds} from '../src/buffered-music.js'

const rate=44100,bytes=2*rate
const ffmpeg=(args,input)=>execFileSync('ffmpeg',['-v','error',...args],{input,maxBuffer:48*1024*1024})
const pcm=ffmpeg(['-i','references/audio/blue-original.mp3','-map','0:a:0','-ar',String(rate),'-ac','1','-f','s16le','-'])
if(Math.abs(pcm.length/bytes-386.670295)>.001)throw Error('Unexpected broadcast duration')
const dir='public/assets/jay-blue-v1'
mkdirSync(dir,{recursive:true})
const tail=Math.round(.08*bytes)
for(let i=0,at=0;at<pcm.length;i++,at+=pieceSeconds*bytes){
 const end=Math.min(at+pieceSeconds*bytes,pcm.length)
 const body=pcm.subarray(at,end)
 const overlap=end===pcm.length?pcm.subarray(0,tail):pcm.subarray(end,end+tail)
 ffmpeg(['-f','s16le','-ac','1','-ar',String(rate),'-i','-','-c:a','libmp3lame','-b:a','128k',
  '-map_metadata','-1','-y',dir+'/'+i+'.mp3'],Buffer.concat([body,overlap]))
}
