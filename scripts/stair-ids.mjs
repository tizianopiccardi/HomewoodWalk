const stairs={
 Breezeway:[193901067,193901074,966518373,966518376,966518382,992218078],
 Gilman:[895634661,895634667,895634671,991772979],'North Breezeway':[966733866,991772980],Shriver:[944676781,944676782],
 'Maryland Hall':[1038365904],Clark:[969935304],Garland:[1012592031],Levering:[323155521],Hackerman:[455591633,992710504]
}
export const customFlights=new Map(Object.entries(stairs).flatMap(([place,ids])=>ids.map(id=>['w'+id,place])))
