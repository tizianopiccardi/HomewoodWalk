// Running bond by Decker and transverse headers beside the marble bands.
// Reuse the 4K paver scan. Its seamless repeat contains seven chevrons
// across and 22 courses vertically. Rotate a different scanned brick into
// each cell, preserving the tangent frame of the corresponding normal map.
export const pavers=`
    vec2 axis=vColor.xy;
    mat2 frame=mat2(axis,vec2(-axis.y,axis.x));
    vec2 grid=coord*frame;
    bool running=kind>8.5;
    vec2 phase=grid/(running?vec2(.211,.103):vec2(.104,.211));
    vec2 gx=dFdx(phase),gy=dFdy(phase);
    vec2 deriv=max(abs(gx)+abs(gy),vec2(.0005));
    if(running)phase.x+=.5*mod(floor(phase.y),2.);
    vec2 cell=floor(phase);
    if(!running)cell.y=0.;
    float dye=textureLod(tex9,(cell+.5)/256.,0.).r;
    float fired=textureLod(tex9,(cell.yx+vec2(17.5,81.5))/256.,0.).r;
    vec2 pick=floor(vec2(dye,fired)*vec2(7.,22.))/vec2(7.,22.);
    mat2 brickToUV=mat2(23.65,-23.65,11.8,11.8)/530.;
    vec2 tile=fract(phase)-.5;
    if(!running){
      // A header has continuous grain across its width, with joints only
      // along the direction of the border.
      tile=vec2(abs(fract(phase.y*.817)*2.-1.)*.76-.38,tile.x);
      gx=gx.yx;gy=gy.yx;
    }
    vec2 sampleUV=pick+vec2(43.5,-12.3)/530.+brickToUV*tile;
    vec3 sand=textureGrad(tex1,sampleUV,brickToUV*gx,brickToUV*gy).rgb;
    vec2 relief=textureGrad(tex6,sampleUV,brickToUV*gx,brickToUV*gy).xy*2.-1.;
    float resolve=1.-smoothstep(.33,1.29,max(deriv.x,deriv.y));
    vec3 firedClay=mix(vec3(.189,.092,.08),vec3(.305,.114,.087),dye);
    firedClay=mix(firedClay,vec3(.147,.103,.089),smoothstep(.76,.918,fired));
    float pores=clamp(dot(sand,vec3(2.3,5.8,1.5)),.17,1.85);
    // At a grazing angle, individual joints converge into long courses.
    // Keep variation along the direction the eye can still resolve.
    float line=textureLod(tex9,vec2(.25,(phase.y+.5)/256.),0.).r;
    float ridges=(line-.5)*(1.-smoothstep(.19,.87,deriv.y));
    vec3 farClay=vec3(.217,.100,.084)*(1.+.28*ridges);
    vec3 color=mix(farClay,firedClay*(.289+.742*pores),resolve);
    float dust=texture2D(tex9,coord/209.).r;
    float mottling=texture2D(tex10,coord*.59).r;
    diffuseColor.rgb=color*(.697+.63*mottling+.24*dust);
    vec2 direction=.7071*vec2(relief.x-relief.y,relief.x+relief.y);
    surfaceN.xy=frame*(running?direction:direction.yx)*.88*resolve;
    surfaceRoughness=.79+.11*dust-.094*resolve*pores;
`
