import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { Animator, AvatarModifierArea, AvatarModifierType, Engine, engine, Entity, GltfContainer, InputAction, MainCamera, Material, MeshCollider, MeshRenderer, pointerEventsSystem, Transform, VirtualCamera } from '@dcl/sdk/ecs'
import { movePlayerTo, triggerSceneEmote } from '~system/RestrictedActions'
import heightDataRaw from '../assets/heightmap-data-Coldshard Vale.json'
import heightDataRawEverspring from '../assets/heightmap-data-Everspring.json'
import { ReactEcsRenderer } from '@dcl/sdk/react-ecs'
import { HeightUI } from './ui'
import { launchMobs, MobSystem } from './mobSystem'
import { spawnPlayerMage } from './playerGeneral'
import { DialogUI, pumpkinGoal, pumpkinKills, setDialog } from './everspring-dialog'

let heightData = heightDataRaw as number[][]
const MAP_SIZE = 256
const WIDTH = heightData[0].length
const HEIGHT = heightData.length

export let MAX_HEIGHT = 60
export let HEIGHT_OFFSET = 0

export const blockage = engine.addEntity()

export function setMaxHeight(maxHeight: number, heightOffset: number) {
  MAX_HEIGHT = maxHeight
  HEIGHT_OFFSET = heightOffset
  updateCubeHeights()
}

export function main() {
  // Load map
  loadMap('assets/Everspring.glb')

  //Position player
  movePlayerTo({ newRelativePosition: { x: 208, y: 20, z: 214 }, cameraTarget: { x: 30, y: 150, z: 53 } })

  // Welcome screen
  // Greet player, have a brief story

  launchMobs('assets/Everspring.glb')


  //prepareClassSelection()
  // Let user choose a class: warrior(melee aoe, high damage, low speed), mage (range aoe, medium damage, medium speed), ranger (range single target, low damage, fast attack)
  // Show 3D model preview of classes
  // Arrow buttons on the left and right
  // Choose button in the middle-lower screen

  //spawnHeightmapCubes()
  //loadOrc()
  //loadOrcPatrol()
  ReactEcsRenderer.setUiRenderer(DialogUI)
}

// FALL OF THE FROST

export function getTerrainHeight(x: number, z: number) {
  const u = Math.min(Math.max(x / MAP_SIZE, 0), 1)
  const v = Math.min(Math.max(z / MAP_SIZE, 0), 1)
  const ix = Math.floor(u * (WIDTH - 1))
  const iz = Math.floor(v * (HEIGHT - 1))

  let new_ix = ix
  let new_iz = iz
  
  // Rotate 90° clockwise:
  //const new_ix = iz
  //const new_iz = (WIDTH - 1) - ix

  //Flip X
  new_ix = (WIDTH - 1) - ix;
  new_iz = iz

  //Flip Z
  //const new_ix = ix;
  //const new_iz = (HEIGHT - 1) - iz

  // Rotate 90° counter-clockwise:
  //const new_ix = (HEIGHT - 1) - iz
  //const new_iz = ix

  return heightData[new_iz][new_ix] * MAX_HEIGHT
}

export let everspring: Entity
export let elder: Entity

export function loadMap(mapFileName: string) {
  
  if(mapFileName.includes("Everspring")) {
    let terrain: Entity | null = null
    // Create a new entity for the terrain
    terrain = engine.addEntity()
    GltfContainer.create(terrain, { src: mapFileName })
    // Set position, rotation, and scale (adjust as needed)
    Transform.create(terrain, { position: Vector3.create(0, 0, 0) , scale: Vector3.create(1, 1, 1) })
    everspring = terrain

    //Place elderly
    const elderly = engine.addEntity()

    heightData = heightDataRawEverspring as number[][]

    //Place elderly
    Transform.create(elderly, {
      position: Vector3.create(148, 12, 156),
      rotation: Quaternion.fromEulerDegrees(0, 80, 0),
      scale: Vector3.create(1, 1, 1)
    })
    GltfContainer.create(elderly, { src: 'assets/villager-1.glb' })

    elder = elderly
    // --- Click handler ---
    pointerEventsSystem.onPointerDown(
      {
        entity: elderly,
        opts: { button: InputAction.IA_POINTER, hoverText: 'Talk' }
      },
      () => {
        if (pumpkinKills >= pumpkinGoal) {
          setDialog(5)
        }
        else {
          setDialog(1)
        }
      }
    )

    //Block house entrance
    Transform.create(blockage, {
      position: Vector3.create(144, 12, 162),
      rotation: Quaternion.fromEulerDegrees(0, 80, 0),
      scale: Vector3.create(8, 8, 1)
    })
    MeshCollider.setBox(blockage)
    
  }

  if(mapFileName.includes("Coldshard Vale")) {
    heightData = heightDataRaw as number[][]

    if(everspring != null && elder != null) {
      engine.removeEntity(everspring)
      engine.removeEntity(elder)
    }
    let terrain: Entity | null = null
    // Create a new entity for the terrain
    terrain = engine.addEntity()
    GltfContainer.create(terrain, { src: mapFileName })
    // Set position, rotation, and scale (adjust as needed)
    Transform.create(terrain, { position: Vector3.create(0, 0, 0) , scale: Vector3.create(1, 1, 1) })

    
    launchMobs('assets/Coldshard-vale.glb')
    spawnPlayerMage()


    



    movePlayerTo({ newRelativePosition: { x: 126, y: 20, z: 180 }, cameraTarget: { x: 143, y: 40, z: 166 } })
  }
}

function prepareClassSelection() {
  // create virtual camera
	const myCustomCamera = engine.addEntity()
	Transform.create(myCustomCamera, {
	    position: Vector3.create(208, 37.5, 77), // height and distance
      rotation: Quaternion.fromEulerDegrees(30, -58, 0) // tilt down & angle sideways
	})
	VirtualCamera.create(myCustomCamera, {})

  // set main camera to virtual camera
	MainCamera.createOrReplace(engine.CameraEntity, {
		virtualCameraEntity: myCustomCamera,
	})

  
  
  
  // reset main camera to default camera
  //const mainCamera = MainCamera.getMutable(engine.CameraEntity)
  //if (mainCamera.virtualCameraEntity != undefined) {
  //  mainCamera.virtualCameraEntity = undefined
  //}
}


// Simple gradient function
function getColorForHeight(h: number): Color4 {
  const ratio = h / MAX_HEIGHT

  if (ratio < 0.3) {
    // lowlands → green
    return Color4.create(0.1, 0.6, 0.2, 1)
  } else if (ratio < 0.6) {
    // midlands → brown
    return Color4.create(0.5, 0.35, 0.2, 1)
  } else if (ratio < 0.85) {
    // highlands → gray
    return Color4.create(0.5, 0.5, 0.5, 1)
  } else {
    // peaks → white (snow)
    return Color4.create(1, 1, 1, 1)
  }
}

export let CUBE_DENSITY = 2
export let CUBE_SIZE = 0.5
let terrainEntities: Entity[] = []

export function spawnHeightmapCubes() {
  terrainEntities = [] // reset list

  for (let x = 0; x < MAP_SIZE; x += CUBE_DENSITY) {
    for (let z = 0; z < MAP_SIZE; z += CUBE_DENSITY) {
      const y = getTerrainHeight(x, z) + HEIGHT_OFFSET

      const cube = engine.addEntity()
      terrainEntities.push(cube)

      Transform.create(cube, {
        position: Vector3.create(x, y, z),
        scale: Vector3.create(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE)
      })

      // ✅ Corrected: add mesh, then apply PBR material with color
      MeshRenderer.setBox(cube)
      Material.setPbrMaterial(cube, {
        albedoColor: getColorForHeight(y)
      })
      //MeshCollider.setBox(cube)
    }
  }
}

export function updateCubeHeights() {
  for (const e of terrainEntities) {
    const t = Transform.getMutable(e)
    const x = t.position.x
    const z = t.position.z
    const newY = getTerrainHeight(x, z) + HEIGHT_OFFSET
    t.position.y = newY
  }
}