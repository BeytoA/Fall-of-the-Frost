import { Animator, AvatarModifierArea, AvatarModifierType, engine, Entity, GltfContainer, InputAction, inputSystem, PointerEventType, Transform } from "@dcl/sdk/ecs"
import { Vector3 } from "@dcl/sdk/math"
import { fireProjectile } from "./mobSystem"

type PlayerClass = 'warrior' | 'ranger' | 'mage'

export class Player {
  name: string
  classType: PlayerClass
  maxHealth: number
  currentHealth: number
  strength: number
  range: number
  entityGame: Entity
  inventory: string[] = []
  //Combat
  lastFireTime: number
  FIRE_COOLDOWN : number // ms
  attackAnimUntil : number

  constructor(
    name: string,
    classType: PlayerClass,
    maxHealth: number,
    strength: number,
    range: number,
    spawnPos: Vector3,
    parentEntity: Entity,
    //Combat
    lastFireTime: number,
    FIRE_COOLDOWN : number, // ms
    attackAnimUntil : number
  ) {
    this.name = name
    this.classType = classType
    this.maxHealth = maxHealth
    this.currentHealth = maxHealth
    this.strength = strength
    this.range = range
    //Combat
    this.lastFireTime = lastFireTime
    this.FIRE_COOLDOWN = FIRE_COOLDOWN // ms
    this.attackAnimUntil = attackAnimUntil

    

    // PLAYER 3D MODEL
    // Create entity (no model attached yet)
    this.entityGame = engine.addEntity()
    Transform.create(this.entityGame, {
      parent: parentEntity,
      position: Vector3.Zero(),
      scale: Vector3.create(1, 1, 1)
    })
    GltfContainer.create(this.entityGame, { src: 'assets/mage-1.glb' })
  }

  takeDamage(amount: number) {
    this.currentHealth = Math.max(this.currentHealth - amount, 0)
    if (this.currentHealth <= 0) {
      this.die()
    }
  }

  heal(amount: number) {
    this.currentHealth = Math.min(this.currentHealth + amount, this.maxHealth)
  }

  die() {
    console.log(`${this.name} has died.`)
    // TODO: trigger respawn or game over
  }

  addItem(item: string) {
    this.inventory.push(item)
  }

  removeItem(item: string) {
    this.inventory = this.inventory.filter(i => i !== item)
  }

  playAnimation(clip: string) {
    const anim = Animator.getMutable(this.entityGame)
    for (const state of anim.states) {
      state.playing = state.clip === clip
    }
  }
}

let lastHit = 0
export function spawnPlayerMage() {
  // New player
  const newPlayer = new Player(
    "Player",
    "mage",
    100,
    10,
    2,
    Vector3.One(),
    engine.PlayerEntity,
    0,
    800, //ms
    0
  )

  Animator.create(newPlayer.entityGame, {
    states: [
      { clip: 'mage-1-idle', playing: true, loop: true },
      { clip: 'mage-1-walking', playing: false, loop: true },
      { clip: 'mage-1-running', playing: false, loop: true },
      { clip: 'mage-1-jump', playing: false, loop: false },
      { clip: 'mage-1-hit', playing: false, loop: false },
      { clip: 'mage-1-attack', playing: false, loop: false },
      { clip: 'mage-1-dying', playing: false, loop: false }
    ]
  })

  engine.addSystem(( ) => {

    if (inputSystem.isPressed(InputAction.IA_FORWARD)) {
      newPlayer.playAnimation('mage-1-running')
    } else if(inputSystem.isPressed(InputAction.IA_BACKWARD)) {
      newPlayer.playAnimation('mage-1-running')
    } else if(inputSystem.isPressed(InputAction.IA_LEFT)) {
      newPlayer.playAnimation('mage-1-running')
    } else if(inputSystem.isPressed(InputAction.IA_RIGHT)) {
      newPlayer.playAnimation('mage-1-running')
    } else {
      // System to manage animation reset
      const now = Date.now()
      if (now > newPlayer.attackAnimUntil) {
          newPlayer.playAnimation('mage-1-idle')
          newPlayer.attackAnimUntil =  0
      }
    }

    if (inputSystem.isTriggered(InputAction.IA_POINTER, PointerEventType.PET_DOWN)) {
      fireProjectile(newPlayer)
    }
  })
  // Create an invisible area that hides avatars
  const entity = engine.addEntity()
  const areaSize = Vector3.create(256, 40, 256)

  AvatarModifierArea.create(entity, {
    area: areaSize,
    modifiers: [AvatarModifierType.AMT_HIDE_AVATARS],
    excludeIds: []
  })

  Transform.create(entity, {
    position: Vector3.create(128, 20, 128),
      scale: areaSize
  })
}

