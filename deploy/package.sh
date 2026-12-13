#!/bin/sh
# Produce a portable release. No credentials, editor assets, or reference data.
set -eu
cd "$(dirname "$0")/.."
dest=${1:?Pass a new directory for the release}
mkdir "$dest"
mkdir "$dest/server" "$dest/src" "$dest/public" "$dest/public/data"
cp -R dist "$dest/"
cp server/index.mjs server/room.mjs server/admin.mjs server/activity.mjs "$dest/server/"
cp server/social.mjs server/feedback.mjs "$dest/server/"
cp -R server/admin "$dest/server/"
cp src/geo.js src/protocol.js "$dest/src/"
cp public/data/border.json "$dest/public/data/"
node --input-type=module - "$dest" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]
const lock=JSON.parse(readFileSync('package-lock.json'))
const root=lock.packages['']
root.dependencies={sirv:root.dependencies.sirv,ws:root.dependencies.ws}
delete root.devDependencies
const needed={'':root}
function keep(deps){
 for(const name of Object.keys(deps)){
  const path='node_modules/'+name
  if(needed[path])continue
  const pkg=needed[path]=lock.packages[path]
  if(!pkg)throw Error('Missing dependency in lock file: '+name)
  keep(pkg.dependencies||{})
 }
}
keep(root.dependencies)
const manifest={...root,type:'module',private:true,scripts:{start:'node server/index.mjs'}}
writeFileSync(dir+'/package.json',JSON.stringify(manifest))
writeFileSync(dir+'/package-lock.json',JSON.stringify({...lock,packages:needed}))
JS
cd "$dest"
npm ci --ignore-scripts --omit=dev --no-audit --no-fund --prefer-offline
# The small server dependencies are pure JavaScript. Keep compression off the VM.
find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.html' \) -exec gzip -n -9 -k {} +
COPYFILE_DISABLE=1 tar --no-xattrs --exclude='.DS_Store' -czf ../homewood.tar.gz dist server src public node_modules package.json package-lock.json
