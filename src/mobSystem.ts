// mobSystem.ts
import {
  engine,
  Entity,
  Transform,
  GltfContainer,
  Animator,
  Billboard,
  MeshRenderer,
  Material,
  TextShape,
  inputSystem,
  InputAction,
  AvatarModifierArea,
  AvatarModifierType,
  MainCamera,
  PointerEventType
} from '@dcl/sdk/ecs'
import { Color3, Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { getTerrainHeight } from '.'
import { movePlayerTo, triggerSceneEmote } from '~system/RestrictedActions'
import { Player } from './playerGeneral'
import { onPumpkinDefeated } from './everspring-dialog'

// Mob states
export type MobStatus = 'patrolling' | 'alert' | 'attack' | 'dead'

export type AnimationMap = {
  idle: string
  walk: string
  run: string
  attack: string
  die?: string
}

export class Mob {
  mobName: string
  strength: number
  range: number
  maxHealth: number
  currentHealth: number
  status: MobStatus
  entity: Entity
  deadTime: number | null
  speed: number
  speed_running: number
  scale: number

  // Patrol data
  spawnOrigin: Vector3
  patrolRadius: number
  nextActionTime: number
  targetPos: Vector3 | null
  targetPlayer: Entity | null

  //Health
  healthBarEntity: Entity
  healthFillEntity: Entity
  nameEntity: Entity

  animations: AnimationMap
  uiHeight: number

  //Attack
  lastAggressor: Entity | null = null
  lastDamagedTime: number = 0
  aggroDurationMs: number = 5000 // stay alert at least this long after being hit

  attackCooldownMs: number = 1000
  lastAttackTime: number = 0

  constructor(
    mobName: string,
    strength: number,
    range: number,
    maxHealth: number,
    spawnPos: Vector3,
    speed: number,
    speed_running: number,
    modelPath: string,
    animations: AnimationMap,
    scale: number = 1,
    patrolRadius: number = 6,
    uiHeight: number = 0
  ) {
    this.mobName = mobName
    this.strength = strength
    this.range = range
    this.maxHealth = maxHealth
    this.currentHealth = maxHealth
    this.status = 'patrolling'
    this.deadTime = null
    this.speed = speed
    this.speed_running = speed_running
    this.scale = scale

    this.spawnOrigin = spawnPos
    this.patrolRadius = patrolRadius
    this.nextActionTime = Date.now() + 1000 + Math.random() * 3000
    this.targetPos = null
    this.targetPlayer = null

    this.healthBarEntity = engine.addEntity()
    this.healthFillEntity = engine.addEntity()
    this.nameEntity = engine.addEntity()

    this.animations = animations
    this.uiHeight = uiHeight

    // Create entity
    this.entity = engine.addEntity()
    Transform.create(this.entity, {
      position: spawnPos,
      scale: Vector3.create(scale, scale, scale)
    })

    // Attach model
    GltfContainer.create(this.entity, { src: modelPath })

    // Attach animations
    Animator.create(this.entity, {
      states: Object.values(animations).map((clip) => ({
          clip,
          playing: clip.includes('idle'),
          loop: !(clip.includes('dy') || clip.includes('attack') || clip.includes('hit'))
      }))
    })

    //Health
    // Billboard root above mob
    this.healthBarEntity = engine.addEntity()
    Transform.create(this.healthBarEntity, {
      parent: this.entity,
      position: Vector3.create(0, this.uiHeight, 0) // adjust height above head
    })
    Billboard.create(this.healthBarEntity) // always face camera

    // Background bar (red)
    const bg = engine.addEntity()
    Transform.create(bg, {
      parent: this.healthBarEntity,
      position: Vector3.create(0, 0, 0),
      scale: Vector3.create(1.2, 0.15, 1)
    })
    MeshRenderer.setPlane(bg)
    Material.setPbrMaterial(bg, { albedoColor: Color4.Red() })

    // Foreground fill (green)
    this.healthFillEntity = engine.addEntity()
    Transform.create(this.healthFillEntity, {
      parent: this.healthBarEntity,
      position: Vector3.create(0, 0, -0.01), // left‑aligned
      scale: Vector3.create(1.2, 0.15, 1)
    })
    MeshRenderer.setPlane(this.healthFillEntity)
    Material.setPbrMaterial(this.healthFillEntity, { albedoColor: Color4.Green() })

    // Name label
    this.nameEntity = engine.addEntity()
    Transform.create(this.nameEntity, {
      parent: this.healthBarEntity,
      position: Vector3.create(0, 0.3, 0)
    })
    TextShape.create(this.nameEntity, {
      text: this.mobName,
      fontSize: 3,
      textColor: Color4.White(),
      outlineWidth: 0.05,
      outlineColor: Color4.Black()
    })
  }

  updateHealthBar() {
    const ratio = Math.max(this.currentHealth / this.maxHealth, 0)
    const fill = Transform.getMutable(this.healthFillEntity)
    fill.scale.x = 1.2 * ratio
    fill.position.x = -0.6 + (fill.scale.x / 2)

    // Color gradient: green → red
    //Material.setPbrMaterial(this.healthFillEntity, {
        //albedoColor: Color4.create(1 - ratio, ratio, 0, 1)
    //})
  }


  takeDamage(amount: number, aggressor?: Entity) {
    if (this.status === 'dead') return

    this.currentHealth = Math.max(this.currentHealth - amount, 0)
    this.updateHealthBar()

    // Record aggressor and timestamp
    this.lastDamagedTime = Date.now()
    if (aggressor) {
      this.lastAggressor = aggressor
    }

    if (this.currentHealth <= 0) {
      this.die()
      return
    }

    // Enter alert immediately and chase aggressor
    if (this.status !== 'alert') {
      this.status = 'alert'
      this.targetPlayer = this.lastAggressor ?? this.targetPlayer
      this.playAnimation('run')
    }
  }

  die() {
    this.status = 'dead'
    this.deadTime = Date.now()
    this.playAnimation('die')

    // Optionally hide health bar + name
    Transform.getMutable(this.healthBarEntity).scale = Vector3.Zero()
    Transform.getMutable(this.nameEntity).scale = Vector3.Zero()
    
    // Clear aggro
    this.lastAggressor = null

    // Update quest
    if(this.mobName.includes("Pumpkin")){
      onPumpkinDefeated()
    }
  }

  playAnimation(key: keyof AnimationMap) {
    const clipName = this.animations[key]
    if (!clipName) return
    const anim = Animator.getMutable(this.entity)
    for (const state of anim.states) {
      state.playing = state.clip === clipName
    }
  }
}

function distance(a: Vector3, b: Vector3): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = a.z - b.z
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

export class MobSystem {
  mobs: Mob[] = []

  startSystem(
    mobType: keyof typeof MOB_CONFIGS,
    spawnPoint: Vector3,
    spawnRadius: number,
    amount: number
  ) {
    const cfg = MOB_CONFIGS[mobType]
    if (!cfg) return

    for (let i = 0; i < amount; i++) {
      const offsetX = (Math.random() * 2 - 1) * spawnRadius
      const offsetZ = (Math.random() * 2 - 1) * spawnRadius
      const x = spawnPoint.x + offsetX
      const z = spawnPoint.z + offsetZ
      const y = getTerrainHeight(x, z)

      const spawnPos = Vector3.create(x, y, z)

      const mob = new Mob(
        cfg.name,
        cfg.strength,
        cfg.range,
        cfg.maxHealth,
        spawnPos,
        cfg.speed,
        cfg.speed_running,
        cfg.model,
        cfg.animations, // pass animation map
        cfg.scale,
        cfg.patrolRadius,
        cfg.uiHeight
      )

      this.mobs.push(mob)
    }
  }

  stopSystem() {
    for (const mob of this.mobs) {
      engine.removeEntity(mob.entity)
    }
    this.mobs = []
  }

  update(dt: number, player: Entity) {
    const now = Date.now()
    const playerPos = Transform.get(player).position

    const toRemove: Mob[] = []
    for (const mob of this.mobs) {

      const t = Transform.getMutable(mob.entity)

      // --- Death cleanup ---
        if (mob.status === 'dead' && mob.deadTime !== null) {
            if (now - mob.deadTime > 5000) {
                engine.removeEntity(mob.entity)
                toRemove.push(mob)
            }
            continue
        }

      // Distances
      const distToPlayer = distance(t.position, playerPos)
      const distFromSpawn = distance(t.position, mob.spawnOrigin)
      const distPlayerFromSpawn = distance(playerPos, mob.spawnOrigin)

      

      // --- Check for alert trigger ---
      if (
        mob.status === 'patrolling' &&
        distToPlayer < 10 &&
        distPlayerFromSpawn < 35
      ) {
        mob.status = 'alert'
        mob.targetPlayer = player
        mob.playAnimation('run')
      }

      // --- Alert / chase ---
      if (mob.status === 'alert' && mob.targetPlayer) {
        if (distFromSpawn > 35) {
          // leash break
          mob.status = 'patrolling'
          mob.targetPlayer = null
          mob.playAnimation('idle')
        } else {
          // chase player
          const dir = Vector3.subtract(playerPos, t.position)
          const dist = Vector3.length(dir)

          if (dist > 1.5) {
            const step = mob.speed_running * dt
            const move = Vector3.scale(Vector3.normalize(dir), step)

            const newX = t.position.x + move.x
            const newZ = t.position.z + move.z

            const desiredY = getTerrainHeight(newX, newZ)
            const smoothFactor = 5
            const newY =
              t.position.y +
              (desiredY - t.position.y) * Math.min(dt * smoothFactor, 1)

            t.position = Vector3.create(newX, newY, newZ)

            const forward = Vector3.normalize(
              Vector3.create(move.x, 0, move.z)
            )
            if (Vector3.length(forward) > 0.001) {
              t.rotation = Quaternion.lookRotation(forward)
            }

            mob.playAnimation('run')
          } else {
            if (now - mob.lastAttackTime >= mob.attackCooldownMs) {
              mob.lastAttackTime = now
              mob.playAnimation('attack')
            }
          }
        }
      }

      // --- Patrol logic ---
      if (mob.status === 'patrolling') {
        if (mob.targetPos) {
          const dir = Vector3.subtract(mob.targetPos, t.position)
          const dist = Vector3.length(dir)

          if (dist > 0.1) {
            const step = mob.speed * dt
            const move = Vector3.scale(Vector3.normalize(dir), step)

            const newX = t.position.x + move.x
            const newZ = t.position.z + move.z

            const desiredY = getTerrainHeight(newX, newZ)
            const smoothFactor = 5
            const newY =
              t.position.y +
              (desiredY - t.position.y) * Math.min(dt * smoothFactor, 1)

            t.position = Vector3.create(newX, newY, newZ)

            const forward = Vector3.normalize(
              Vector3.create(move.x, 0, move.z)
            )
            if (Vector3.length(forward) > 0.001) {
              t.rotation = Quaternion.lookRotation(forward)
            }

            mob.playAnimation('walk')
          } else {
            mob.targetPos = null
            mob.nextActionTime = now + 1000 + Math.random() * 3000
            mob.playAnimation('idle')
          }
        } else {
          if (now > mob.nextActionTime) {
            const offsetX = (Math.random() * 2 - 1) * mob.patrolRadius
            const offsetZ = (Math.random() * 2 - 1) * mob.patrolRadius
            const x = mob.spawnOrigin.x + offsetX
            const z = mob.spawnOrigin.z + offsetZ
            const y = getTerrainHeight(x, z)
            mob.targetPos = Vector3.create(x, y, z)
          }
        }
      }
    }
    this.mobs = this.mobs.filter(m => !toRemove.includes(m))
  }
}


// ALL MOB TYPES
type MobConfig = {
  name: string
  strength: number
  range: number
  maxHealth: number
  speed: number
  speed_running: number
  model: string
  animations: {
    idle: string
    walk: string
    run: string
    attack: string
    hit: string
    die?: string
  }
  scale: number
  patrolRadius: number
  uiHeight: number
}

const MOB_CONFIGS: Record<string, MobConfig> = {
  frostSoldier: {
    name: 'Frost Soldier',
    strength: 12,
    range: 1,
    maxHealth: 120,
    speed: 2,
    speed_running: 6,
    model: 'assets/frost-soldier-1.glb',
    animations: {
      idle: 'frost-soldier-1-idle',
      walk: 'frost-soldier-1-walking',
      run: 'frost-soldier-1-running',
      attack: 'frost-soldier-1-axe-attack',
      hit: 'frost-soldier-1-hit',
      die: 'frost-soldier-1-dying'
    },
    scale: 1,
    patrolRadius: 6,
    uiHeight: 2.5
  },
  orcWarrior: {
    name: 'Orc Warrior',
    strength: 20,
    range: 1.5,
    maxHealth: 200,
    speed: 2,
    speed_running: 6,
    model: 'assets/orc-warrior-1.glb',
    animations: {
      idle: 'orc-idle',
      walk: 'orc-walking',
      run: 'orc-running',
      attack: 'orc-punching',
      hit: 'orc-warrior-1-hit',
      die: 'orc-warrior-1-dying'
    },
    scale: 1,
    patrolRadius: 8,
    uiHeight: 3.8
  },
  pumpkinMan: {
    name: 'Pumpkin Man',
    strength: 5,
    range: 1.5,
    maxHealth: 40,
    speed: 1,
    speed_running: 4,
    model: 'assets/pumpkin-man-1.glb',
    animations: {
      idle: 'pumpkin-man-1-idle',
      walk: 'pumpkin-man-1-walking',
      run: 'pumpkin-man-1-running',
      attack: 'pumpkin-man-1-attack',
      hit: 'pumpkin-man-1-hit',
      die: 'pumpkin-man-1-dying'
    },
    scale: 1,
    patrolRadius: 8,
    uiHeight: 3.8
  }
}



//MeshRenderer.setBox(entity)
//Material.setPbrMaterial(entity, {
//    albedoColor: Color4.create(0.5, 0.5, 0.5, 0.5)
//})

// PROJECTILE

// Utility: rotate a vector by a quaternion
function rotateVector(q: Quaternion, v: Vector3) {
  // q * v * q⁻¹
  const qx = q.x, qy = q.y, qz = q.z, qw = q.w
  const vx = v.x, vy = v.y, vz = v.z

  // calculate quat * vector
  const ix =  qw * vx + qy * vz - qz * vy
  const iy =  qw * vy + qz * vx - qx * vz
  const iz =  qw * vz + qx * vy - qy * vx
  const iw = -qx * vx - qy * vy - qz * vz

  // calculate result * inverse quat
  return Vector3.create(
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx
  )
}

const projectiles: { entity: Entity; dir: Vector3; life: number }[] = []

export function fireProjectile(playerCl: Player) {
  const now = Date.now()
  if (now - playerCl.lastFireTime < playerCl.FIRE_COOLDOWN) {
    return // still cooling down
  }
  playerCl.lastFireTime = now

  // Play attack animation
  playerCl.playAnimation('mage-1-attack')
  playerCl.attackAnimUntil = now + 1200 // attack anim lasts ~1s

  // Launch projectile
  const camT = Transform.get(engine.CameraEntity)
  const forward = rotateVector(camT.rotation, Vector3.create(0, 0, 1))

  const playerT = Transform.get(engine.PlayerEntity)
  const origin = Vector3.create(playerT.position.x, playerT.position.y + 1.5, playerT.position.z)

  const projectile = engine.addEntity()
  Transform.create(projectile, {
    position: origin,
    scale: Vector3.create(0.2, 0.2, 0.2)
  })
  MeshRenderer.setSphere(projectile)
  Material.setPbrMaterial(projectile, {
    albedoColor: Color4.Blue(),
    emissiveColor: Color4.fromHexString("#00a1d6"),
    emissiveIntensity: .5
  })

  projectiles.push({ entity: projectile, dir: forward, life: 2000 })
}

const explosionDuration = 300
const explosions: { entity: Entity; life: number }[] = []

function spawnExplosionEffect(pos: Vector3) {
  const explosion = engine.addEntity()
  Transform.create(explosion, {
    position: pos
  })
  MeshRenderer.setSphere(explosion)

  Material.setPbrMaterial(explosion, {
    albedoColor: Color4.Red()
  })

  explosions.push({entity: explosion, life: explosionDuration})
}

/// MOB SYSTEM

export let pumpkinSystem: any
let lastHit = 0

export function launchMobs(mapFileName: string) {
  const mobSystem = new MobSystem()

  if(mapFileName.includes("Coldshard")) {
    // Spawn 10 frost soldiers around (120, 100)
    mobSystem.startSystem('frostSoldier', Vector3.create(171, 10, 139), 20, 10)
    mobSystem.startSystem('orcWarrior', Vector3.create(144, 10, 87), 15, 15)
  } else if(mapFileName.includes("Everspring")) {
    mobSystem.startSystem('pumpkinMan', Vector3.create(85, 10, 155), 40, 10)

    pumpkinSystem = () => {
      if (inputSystem.isTriggered(InputAction.IA_POINTER, PointerEventType.PET_DOWN)) {
        
        if (Date.now() - lastHit > 800) {
          lastHit = Date.now()
            
          // Custom animation
          triggerSceneEmote( { src: "assets/AvatarShape_A_emote.glb", loop: false})
          
          const playerPos = Transform.getMutable(engine.PlayerEntity).position
          for (const mob of mobSystem.mobs) {
            const mobPos = Transform.get(mob.entity).position
            const distLegs = Vector3.length(Vector3.subtract(mobPos, Vector3.create(playerPos.x, playerPos.y - 1, playerPos.z)))
            const distTorso = Vector3.length(Vector3.subtract(mobPos, Vector3.create(playerPos.x, playerPos.y - 2, playerPos.z)))
            if (distLegs < 2.5) {
              mob.takeDamage(20)
            } else if (distTorso < 2.5) {
              mob.takeDamage(20)
            }
          }
        }
      }
    }
    engine.addSystem(pumpkinSystem)
  }

  engine.addSystem((dt) => {
    mobSystem.update(dt, engine.PlayerEntity)

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]
      const t = Transform.getMutable(p.entity)

      // Move projectile forward
      t.position = Vector3.add(t.position, Vector3.scale(p.dir, dt * 30))

      let hit = false

      // 1. Check mob collision
      for (const mob of mobSystem.mobs) {
        const mobPos = Transform.get(mob.entity).position
        const distLegs = Vector3.length(Vector3.subtract(mobPos, Vector3.create(t.position.x, t.position.y - 1, t.position.z)))
        const distTorso = Vector3.length(Vector3.subtract(mobPos, Vector3.create(t.position.x, t.position.y - 2, t.position.z)))
        if (distLegs < 1.5) {
          explode(p.entity, t.position)
          hit = true
          break
        } else if (distTorso < 1.5) {
          explode(p.entity, t.position)
          hit = true
          break
        }
      }

      // 2. Check terrain collision
      if (!hit) {
        const groundY = getTerrainHeight(t.position.x, t.position.z)
        if (t.position.y <= groundY) {
          explode(p.entity, t.position)
          hit = true
        }
      }

      // 3. Cleanup if hit
      if (hit) {
        engine.removeEntity(p.entity)
        projectiles.splice(i, 1)
        continue
      }

      // 4. Expire if lifetime runs out
      p.life -= dt * 1000
      if (p.life <= 0) {
        explode(p.entity, t.position)
        engine.removeEntity(p.entity)
        projectiles.splice(i, 1)
      }
    }

    for(let i = explosions.length - 1; i >= 0; i--) {
      explosions[i].life -= dt * 1000
      const t = explosions[i].life / explosionDuration

      // Interpolate from red to orange
      const r = 255
      const g = t * 200.0
      const b = 0
      const col: Color4.Mutable = Color4.fromColor3(Color3.fromInts(r, g, b))
      col.a = t / 3 * 2
      Material.setPbrMaterial(explosions[i].entity, {
        albedoColor: col,
        emissiveColor: col,
        emissiveIntensity: .5
      })
      
      // Fade out by scaling down
      const scaleFactor = (3 * t) + 1
      Transform.getMutable(explosions[i].entity).scale = Vector3.create(scaleFactor, scaleFactor, scaleFactor)

      if (explosions[i].life <= 0) {
        engine.removeEntity(explosions[i].entity)
        explosions.splice(i, 1)
      }
        
    }
  })

  function explode(attacker: Entity, pos: Vector3) {
    const radius = 3
    for (const mob of mobSystem.mobs) {
      const mobPos = Transform.get(mob.entity).position
      const dist = Vector3.length(Vector3.subtract(mobPos, pos))
      if (dist <= radius) {
        mob.takeDamage(20, attacker) // trigger alert and target attacker
      }
    }

    spawnExplosionEffect(pos)
  }
}



/// MOB SYSTEM