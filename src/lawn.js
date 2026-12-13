import * as T from 'three'
import {jitter} from './geometry.js'

export function variation(){
 const noise=new T.DataTexture(Uint8Array.from({length:256*256},(_,i)=>255*jitter(i,31)),256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 return noise
}

// Broad, irregular pigmentation stays fixed in metres as the camera moves.
// Two angled grain samples avoid lining up the repeat with the mower passes.
export const lawnShader=`
    float tended=cover.g;
    vec2 grain=uvGround*.55;
    vec2 crossGrain=mat2(.6,-.8,.8,.6)*grain*.771;
    float drift=texture2D(tex9,coord/1940.).r-.5;
    float patchiness=texture2D(tex9,coord/411.).r-.5;
    float specks=texture2D(tex9,coord/65.).r-.5;
    float scatter=clamp(.23+drift*.29+patchiness*.16,.045,.51);
    vec3 grass=mix(texture2D(tex0,grain).rgb,texture2D(tex0,crossGrain).rgb,scatter);
    vec2 slope=texture2D(tex5,grain).xy*2.-1.;
    float lane=sin(uvGround.x*1.84+.05*sin(uvGround.y*.24)+.08*drift);
    float nap=smoothstep(-.33,.33,lane)-.5;
    float worn=clamp(1.13-cover.r,0.,1.);
    vec3 tint=mix(vec3(.99,.94,1.21),vec3(.57,1.07,1.57),tended);
    tint+=vec3(.18,.028,.01)*(worn+drift*.61+patchiness*.53);
    float grainNoise=texture2D(tex9,coord/20.).r-.5;
    float growth=1.+.24*drift+.23*patchiness+.225*specks+.155*grainNoise+.069*nap*tended;
    vec3 live=grass*tint*growth;
    surfaceN.xy=slope*.68;
    surfaceN.x+=.045*nap*tended;
    // Mix albedo AND normal detail through a broken fringe instead of
    // drawing the mulch as a flat decal on top of the lawn.
    float bed=mix(cover.b,localCover.r,detailRange);
    float edge=4.*bed*(1.-bed);
    float coverNoise=.77*specks+.52*grainNoise+.24*(grass.g-.18);
    float chips=smoothstep(.035,.966,bed+edge*coverNoise);
    float dry=clamp(.43*edge+1.65*localCover.g*detailRange,0.,1.);
    float straw=smoothstep(.085,.81,dry*(1.+.84*specks)+.23*grainNoise);
    float duff=texture2D(tex11,crossGrain*.73).r;
    vec3 thatch=vec3(.165,.106,.048)*(duff*4.+.45);
    live=mix(live,thatch,straw*.85);
    if(chips>0.){
     vec2 bark=uvGround*.71;
     vec3 earth=texture2D(tex11,bark).rgb*vec3(1.16,1.18,1.32);
     earth*=.965+.31*patchiness+.27*specks;
     live=mix(live,earth, chips);
     surfaceN.xy=mix(surfaceN.xy,(texture2D(tex12,bark).xy*2.-1.)*.78,chips);
    }
    diffuseColor.rgb=live;
`
