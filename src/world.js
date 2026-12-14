import {terrainTiles} from './terrain-tiles.js'
import {terrainMesh} from './terrain-mesh.js'
import {entranceSlabs} from './entrance-sites.js'
import {brodySlab} from './service-courts.js'
import {muddCut} from './science-court.js'
import {northCuts} from './north-walk.js'
import {campusTerrain,gilmanSlabs} from './terraces.js'
import {stairCut} from './breezeway.js'
import {tunnelCuts} from './tunnel.js'
import {convexCut,combineCuts} from './garage.js'
import {courtPaving} from './approaches.js'
import {entryPaving} from './hall-model.js'
import {foundationPlants,drifts} from './groundplants.js'
import {groundCover} from './ground-cover.js'
import {garden} from './garden.js'
import { landscape,grove } from './landscape.js';
import * as THREE from 'three';


import { jitter, paint } from './geometry.js';
import { createBuildings } from './buildings.js';
import { buildGroundSurfaces } from './ground-surfaces.js';
import { groundAxes } from './terrain-drape.js';
import { buildGarages, garageCut } from './garage.js';

export function buildWorld(scene, data, grid, instances, border) {
  const terrain = campusTerrain(grid,data);
  const {y:surface} = terrain;
  const axes = groundAxes(terrain,data.bounds);
  const ramp=garageCut(data.garageRamp),cut=combineCuts([...entranceSlabs.map(convexCut),convexCut(brodySlab),...data.steps.spans.map(f=>f.cut),ramp,stairCut,muddCut,...tunnelCuts,...northCuts,...gilmanSlabs.map(convexCut)]);
  const groundGeo = new THREE.BufferGeometry();
  const {coords,indices}=terrainMesh(terrain,axes,cut)
  groundGeo.setAttribute('position', new THREE.Float32BufferAttribute(coords,3));
  groundGeo.setIndex(indices);
  groundGeo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(groundGeo,new THREE.MeshLambertMaterial({color:'#9eac79'}));
  groundMesh.receiveShadow = true;

  const groundFeatures = buildGroundSurfaces(data,terrain,axes,cut,instances);
  entryPaving(groundFeatures)
  courtPaving(groundFeatures)
  

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(18000,18000), new THREE.MeshLambertMaterial({color:'#aab982'}));
  backdrop.rotation.x = -Math.PI/2;
  backdrop.position.y = -25;
  scene.add(backdrop);

  const pickables = createBuildings(data,terrain,scene,groundFeatures,instances.multiDraw);
  scene.add(...groundFeatures.meshes);
  for(const mesh of groundFeatures.meshes)if(!mesh.isBatchedMesh)instances.groundTile(mesh)
  const garages = buildGarages(data,surface,ramp);
  scene.add(...garages);
  pickables.push(...garages);
  const cover=groundCover(data,groundFeatures.meshes)
  const plants=foundationPlants(data)
  const updateDrifts=drifts(scene,plants,surface)
  landscape(groundMesh,groundFeatures,cover,border)
  terrainTiles(scene,groundMesh,instances)
  grove(scene,data,surface,instances)
  const beds=garden(scene,data,surface,instances),updateTrees=updateDrifts
  return {updateTrees,updateBeds:beds,surface,pickables,groundFeatures,cover};
}

