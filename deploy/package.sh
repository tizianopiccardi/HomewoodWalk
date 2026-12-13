#!/bin/sh
# Produce a portable release. No credentials, editor assets, or reference data.
set -eu
cd "$(dirname "$0")/.."
dest=${1:?Pass a new directory for the release}
mkdir "$dest"
mkdir "$dest/server" "$dest/src" "$dest/public" "$dest/public/data"
if find dist -iname 'jay-blue*' -print -quit | grep -q .; then
 echo 'Build from a clean public checkout. Local music must stay out of the package.' >&2
 exit 1
fi
cp -R dist "$dest/"
cp server/index.mjs server/room.mjs server/admin.mjs server/activity.mjs "$dest/server/"
cp server/social.mjs server/feedback.mjs server/pass*.mjs server/exploration.mjs server/journal.mjs "$dest/server/"
cp -R server/admin "$dest/server/"
cp src/places.js src/hackerman.js src/geo.js src/protocol.js "$dest/src/"
cp public/data/border.json public/data/campus.json "$dest/public/data/"
node --input-type=module - "$dest" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]
const lock=JSON.parse(readFileSync('package-lock.json'))
const root=lock.packages['']
root.dependencies={nodemailer:root.dependencies.nodemailer,sirv:root.dependencies.sirv,ws:root.dependencies.ws,'@simplewebauthn/server':root.dependencies['@simplewebauthn/server']}
delete root.devDependencies
const needed={'':root}
function keep(deps,parents=['']){
 for(const name of Object.keys(deps)){
  // Follow Node's nearest dependency first, including nested versions.
  const path=parents.map(prefix=>prefix+'node_modules/'+name).find(p=>lock.packages[p])
  if(!path)throw Error('Missing dependency in lock file: '+name)
  if(needed[path])continue
  const pkg=needed[path]=lock.packages[path]
  keep(pkg.dependencies||{},[path+'/',...parents.filter(p=>path.startsWith(p))])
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
