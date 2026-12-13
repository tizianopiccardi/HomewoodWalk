// Supply the exact same adjusted centerlines/widths to the offline inlay
// calculation as to the terrain, planting masks and walk minimap.
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'
import {readFileSync} from 'node:fs'
const data={paths:JSON.parse(readFileSync(0,'utf8')),benches:[],beds:[],shrubs:[]}
approach(data);entryPaths(data)
for(const path of data.paths)if(path.length===4)path.push(null)
process.stdout.write(JSON.stringify(data.paths))
