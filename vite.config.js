import {campusRoom} from './server/vite-room.mjs'
import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'

const local=path=>fileURLToPath(new URL(path,import.meta.url))
const library=local('./node_modules/@dgreenheck/ez-tree/src/lib')

// EZ Tree's distribution eagerly loads twenty embedded material maps. Homewood
// supplies its own bark and uses just two of the leaf sprays. Compile the same
// generator from its installed source, with a minimal texture adapter.
export default defineConfig({
 resolve:{alias:{
  '@dgreenheck/ez-tree':library+'/tree.js',
  '@tree-leaves':library+'/assets/leaves'
 }},
 optimizeDeps:{exclude:['@dgreenheck/ez-tree']},
 plugins:[campusRoom(),{
  name:'homewood-leaf-maps',
  enforce:'pre',
  resolveId(id,importer){
   if(id==='./textures'&&importer===library+'/tree.js')return local('./src/leaf-maps.js')
  }
 }]
})
