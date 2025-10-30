import { Color4, Quaternion, Vector3 } from "@dcl/sdk/math"
import ReactEcs, { UiEntity } from "@dcl/sdk/react-ecs"
import { triggerSceneEmote } from "~system/RestrictedActions"
import { blockage, everspring, loadMap } from "."
import { engine, GltfContainer, Transform, TriggerArea, triggerAreaEventsSystem } from "@dcl/sdk/ecs"
import { HeightUI } from "./ui"

let selectedDialog = 0

export let pumpkinKills = 0
export const pumpkinGoal = 10

export function onPumpkinDefeated() {
  pumpkinKills++
  console.log(`Pumpkin defeated! Progress: ${pumpkinKills}/${pumpkinGoal}`)
  if (pumpkinKills >= pumpkinGoal) {
    setDialog(3)
  }
}

const dialogEmpty = (
    <UiEntity></UiEntity>
)

export function setDialog(status: number) {
    selectedDialog = status
}

const dialog1 = (
    <UiEntity
      uiTransform={{
        width: '60%',
        height: '200px',
        positionType: 'absolute',
        position: { top: '30%', left: '20%' },
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }}
    >
      <UiEntity
        uiText={{
          value:
            "Hey, you! Just in time... \nPlease, I need your help! My backyard has been overrun by spooky pumpkin men. \nCould you drive them away for me?",
          fontSize: 20,
          color: Color4.White(),
          textAlign: 'middle-center'
        }}
        uiTransform={{ margin: { bottom: 20 } }}
      />

      <UiEntity
        uiTransform={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          width: '100%',
          height: 50
        }}
      >
        {/* YES button */}
        <UiEntity
          uiTransform={{
            width: '20%',
            height: '100%'
          }}
          uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }}
          uiText={{ value: 'Yes', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => {
            console.log('Player accepted quest!')
            selectedDialog = 0
            // TODO: spawn pumpkins here
            // Remove blockage
            Transform.getMutable(blockage).scale = Vector3.Zero()

            // Show quest list
            setDialog(2)
          }}
        />

        {/* NO button */}
        <UiEntity
          uiTransform={{
            width: '20%',
            height: '100%'
          }}
          uiBackground={{ color: Color4.create(0.6, 0.2, 0.2, 1) }}
          uiText={{ value: 'No', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => {
            console.log('Player refused quest.')
            selectedDialog = 0
          }}
        />
      </UiEntity>
    </UiEntity>
  )

  const dialog3 = (
    <UiEntity
      uiTransform={{
        width: '60%',
        height: '200px',
        positionType: 'absolute',
        position: { top: '30%', left: '20%' },
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }}
    >
      <UiEntity
        uiText={{
          value:
            "Go back to the elderly!",
          fontSize: 20,
          color: Color4.White(),
          textAlign: 'middle-center'
        }}
        uiTransform={{ margin: { bottom: 20 } }}
      />

      <UiEntity
        uiTransform={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          width: '100%',
          height: 50
        }}
      >
        {/* YES button */}
        <UiEntity
          uiTransform={{
            width: '20%',
            height: '100%'
          }}
          uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }}
          uiText={{ value: 'OK', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => {
            setDialog(4)
          }}
        />
      </UiEntity>
    </UiEntity>
  )

function getDialog2() {
return (
    <UiEntity
      uiTransform={{
        width: '250px',
        height: '200px',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        positionType: 'absolute',
        position: { top: '10%', right: '2%' },
        padding: 10
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.6) }}
    >
      <UiEntity
        uiText={{
          value: 'Tasks',
          fontSize: 20,
          color: Color4.Yellow(),
          textAlign: 'top-left'
        }}
        uiTransform={{ margin: { bottom: 10 } }}
      />

      {/* Task item */}
      <UiEntity
        uiText={{
          value: `Go to the backyard and defeat all (${pumpkinGoal}) pumpkin men`,
          fontSize: 16,
          color: Color4.White()
        }}
        uiTransform={{ margin: { bottom: 6 } }}
      />

      <UiEntity
        uiText={{
          value: `Progress: ${pumpkinKills}/${pumpkinGoal}`,
          fontSize: 16,
          color: Color4.White()
        }}
      />
    </UiEntity>
  )
} 


const pumpkinDone = (
    <UiEntity
      uiTransform={{
        width: '250px',
        height: '200px',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        positionType: 'absolute',
        position: { top: '10%', right: '2%' },
        padding: 10
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.6) }}
    >
      <UiEntity
        uiText={{
          value: 'Tasks',
          fontSize: 20,
          color: Color4.Yellow(),
          textAlign: 'top-left'
        }}
        uiTransform={{ margin: { bottom: 10 } }}
      />

      {/* Task item */}
      <UiEntity
        uiText={{
          value: `Go back to the elderly!`,
          fontSize: 16,
          color: Color4.White()
        }}
        uiTransform={{ margin: { bottom: 6 } }}
      />

    </UiEntity>
  )


const dialogGratitude = (
    <UiEntity uiTransform={{ width: '60%', height: '200px', positionType: 'absolute', position: { top: '30%', left: '20%' }, flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }} uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }} >
      <UiEntity uiText={{ value: "Thank you so much! \nYou can’t imagine how long I’ve been unable to tend to my crops. You’ve truly saved me.", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />
      <UiEntity uiText={{ value: "Farewell!", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />

      <UiEntity uiTransform={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%', height: 50 }} >
        {/* YES button */}
        <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }} uiText={{ value: 'OK', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => { setDialog(6) }} />
      </UiEntity>
    </UiEntity>
  )

const dialogWait = (
    <UiEntity uiTransform={{ width: '60%', height: '200px', positionType: 'absolute', position: { top: '30%', left: '20%' }, flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }} uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }} >
      <UiEntity uiText={{ value: "WAIT!", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />

      <UiEntity uiTransform={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%', height: 50 }} >
        {/* YES button */}
        <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }} uiText={{ value: 'OK', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => { setDialog(7) }} />
      </UiEntity>
    </UiEntity>
  )


const dialogNewQuest = (
    <UiEntity uiTransform={{ width: '60%', height: '200px', positionType: 'absolute', position: { top: '30%', left: '20%' }, flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }} uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }} >
      <UiEntity uiText={{ value: "I’m not the only one in need. If you head further into the mountains, you’ll find others who desperately require help as well.", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />
      <UiEntity uiText={{ value: "They have been attacked by orcs and frost soldiers. Please help them too!", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />

      <UiEntity uiTransform={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%', height: 50 }} >
        {/* YES button */}
        <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }} uiText={{ value: 'Yes', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => { setDialog(8) }} />
        {/* NO button */}
        <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.6, 0.2, 0.2, 1) }} uiText={{ value: 'No', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => {
            selectedDialog = 0
          }}
        />
      </UiEntity>
    </UiEntity>
  )

let questAccepted = false
const dialogQuestAccepted = (
    <UiEntity uiTransform={{ width: '60%', height: '200px', positionType: 'absolute', position: { top: '30%', left: '20%' }, flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12
      }} uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }} >
      <UiEntity uiText={{ value: "Move to the mountain!", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />

      <UiEntity uiTransform={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%', height: 50 }} >
        {/* YES button */}
        <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }} uiText={{ value: 'OK', fontSize: 18, color: Color4.White() }}
          onMouseDown={() => { 
            setDialog(0)
            if (!questAccepted) {
                // create entity
                const triggerEntity = engine.addEntity()
                Transform.create(triggerEntity, { position: Vector3.create(173, 23, 34), scale: Vector3.create(10, 10, 10) })
                TriggerArea.setBox(triggerEntity)
                triggerAreaEventsSystem.onTriggerEnter(triggerEntity, function(result)
                {
                    loadMap('assets/Coldshard Vale.glb') 
                    setDialog(9)
                })

                
                //Place elderly
                const arrow1 = engine.addEntity()
                Transform.create(arrow1, {
                    position: Vector3.create(172, 30, 50),
                    rotation: Quaternion.fromEulerDegrees(0, 80, 0),
                    scale: Vector3.create(1, 1, 1)
                })
                GltfContainer.create(arrow1, { src: 'assets/arrow.glb' })
                const arrow2 = engine.addEntity()
                Transform.create(arrow2, {
                    position: Vector3.create(172, 30, 130),
                    rotation: Quaternion.fromEulerDegrees(0, 80, 0),
                    scale: Vector3.create(1, 1, 1)
                })
                GltfContainer.create(arrow2, { src: 'assets/arrow.glb' })

                questAccepted = true
            }

            }} />
      </UiEntity>
    </UiEntity>
  )

const dialogEndDemo = (
  <UiEntity uiTransform={{ width: '60%', height: '200px', positionType: 'absolute', position: { top: '30%', left: '20%' }, flexDirection: 'column',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12
    }} uiBackground={{ color: Color4.create(0, 0, 0, 0.8) }} >
    <UiEntity uiText={{ value: "THANK YOU FOR PLAYING! I couldn't finish this project but I am really excited about what you think!", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />
    <UiEntity uiText={{ value: "I would appreciate any feedback! Discord: beytoa, X: bma_fun", fontSize: 20, color: Color4.White(), textAlign: 'middle-center' }} uiTransform={{ margin: { bottom: 20 } }} />

    <UiEntity uiTransform={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%', height: 50 }} >
      
      <UiEntity uiTransform={{ width: '20%', height: '100%' }} uiBackground={{ color: Color4.create(0.2, 0.6, 0.2, 1) }} uiText={{ value: 'OK', fontSize: 18, color: Color4.White() }}
        onMouseDown={() => { setDialog(10) }} />
    </UiEntity>
  </UiEntity>
)

function dialogWinterQuest() {
return (
    <UiEntity
      uiTransform={{
        width: '250px',
        height: '200px',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        positionType: 'absolute',
        position: { top: '10%', right: '2%' },
        padding: 10
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.6) }}
    >
      <UiEntity
        uiText={{
          value: 'Tasks',
          fontSize: 20,
          color: Color4.Yellow(),
          textAlign: 'top-left'
        }}
        uiTransform={{ margin: { bottom: 10 } }}
      />

      {/* Task item */}
      <UiEntity
        uiText={{
          value: `Defeat all (${pumpkinGoal}) Orc Warriors and (15) Frost Soldiers`,
          fontSize: 16,
          color: Color4.White()
        }}
        uiTransform={{ margin: { bottom: 6 } }}
      />

      <UiEntity
        uiText={{
          value: `Orc Warriors: ${pumpkinKills}/${pumpkinGoal}`,
          fontSize: 16,
          color: Color4.White()
        }}
      />

      <UiEntity
        uiText={{
          value: `Frost Soldiers: ${pumpkinKills}/${pumpkinGoal}`,
          fontSize: 16,
          color: Color4.White()
        }}
      />
    </UiEntity>
  )
} 
  
function dialogs(select: number) {
    switch (select) {
        case 0:
            return dialogEmpty
        case 1:
            return dialog1
        case 2:
            return getDialog2()
        case 3:
            return dialog3
        case 4:
            return pumpkinDone
        case 5:
            return dialogGratitude
        case 6:
            return dialogWait
        case 7:
            return dialogNewQuest
        case 8:
            return dialogQuestAccepted
        case 9:
          return dialogEndDemo
        case 10:
          return dialogWinterQuest()
        case 11:
          return HeightUI()
    }

    return getDialog2()
}

// --- UI definition ---
export function DialogUI() {
  return dialogs(selectedDialog)
}