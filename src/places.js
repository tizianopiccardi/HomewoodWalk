import {hallPoint} from './hackerman.js'
// Wall centres and the outward normal of each facade. Keyser is the blank
// brick return beside the westernmost column, quadPoint(-9.01, -16.85).
// The case stands 9 cm proud of the wall. Approach it from the courtyard.
export const boards=[
 ['keyser-01','Keyser Quad','Breezeway',59.0855,109.9415,.049-Math.PI,.86],
 ['beach-02','The Beach','Milton S. Eisenhower Library',165.704,77.231,1.6198,.51],
 ['wyman-03','Wyman Quad','Barton Hall',50.282,262.062,1.6303,.57],
 ['freshman-04','Freshman Quad','AMR II',202.472,-164.384,.0509]
].map(([id,title,wall,x,z,yaw,scale=.65])=>({id,title,wall,x:x+.09*Math.sin(yaw),z:z+.09*Math.cos(yaw),yaw,scale}))
export function boardView({x,z,yaw,scale}){
 const distance=Math.max(3.1,4.6*scale)
 return [x+distance*Math.sin(yaw),z+distance*Math.cos(yaw),yaw,-.055]
}
export const inFront=(b,x,z)=>(x-b.x)*Math.sin(b.yaw)+(z-b.z)*Math.cos(b.yaw)>0
export const boardSize=12,personalPins=2
export const places=[
 ['Keyser Quad',45,72,1.52],['Gilman Hall',22.4,72.61,1.52,.419],['The Beach',228,77,1.44],
 ['Homewood Museum',213.01,15.77,.647,.1],['Bloomberg Student Center',175.29,222.78,-1.13,.095],
 ['Wyman Quad',77,247,3.1],['Shriver Hall',77.55,297,3.092,.193],
 ['Decker Quad',-29.42,364,3.192],['Mason Hall',-26,380,3.189,.171],
 ['Hodson Hall',-66,226,1.65],['Freshman Quad',169,-135,.3],
 ['Homewood Field',56,-400,1.45],['San Martin Center',-235,-64,.45],
 ['Hackerman Hall',...hallPoint(-21.5,1.69),-1.472,.154],
 ['Clark Hall',-53.9,319.93,1.81,.194],['Garland Hall',-32,293,.15,.167],
 ['Levering Hall',-10,169,1.52,.218],
 ['Breezeway',70.23,137.44,.071,.28],['Gilman Tunnel',.36,130.39,.05188,.042],
 ['East Gate',277.89,85.88,2.281,.081],['San Martin Footbridge',-212.95,82.18,-2.724,-.096],
 ['Mudd Hall',58.54,-86.82,.049,.14],['North Breezeway',64.75,40.72,.049,.06],
 ['Reclining Figure',63.2,-36,-1.14,-.14],['Mergenthaler Hall',30.6,45.6,.049,.25],
 ['Remsen Hall',93,41,.049,.22],['Ames Hall',32,97,3.19,.21],['Krieger Hall',89,95,3.19,.19],
 ['Milton S. Eisenhower Library',113,69,-1.52,.15],['Brody Learning Commons',151,107,3.07,.1],
 ['Malone Hall',10,365,-1.98,.19],['Maryland Hall',78,212.51,-1.52,.205],
 ['Latrobe Hall',63.5,205,1.72,.14],['Babb Field',136,-272,.12,.03],
 ['Decker Garden',-93,14,.76,.013],['Dunning Hall',62,-67,-1.52,.17],
 ['Macaulay Hall',53,-59,1.52,.18],['Bloomberg Physics',-118,-233,1.52,.2],
 ['Olin Hall',-179,188,1.12,.18],['O’Connor Recreation Center',42.7,-287.34,2.50,.15],
 ['SNF Agora Institute',-145,449,.72,.195],
 ['Hopkins Café',136.42,-177.44,.005,.065],
 ['Jay',24.695,75.493,1.62,-.137]
]
