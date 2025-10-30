import ReactEcs, { UiEntity } from "@dcl/sdk/react-ecs"
import { Input } from '@dcl/sdk/react-ecs'
import { Color4 } from '@dcl/sdk/math'
import { MAX_HEIGHT, setMaxHeight, HEIGHT_OFFSET } from "."
import { engine, Transform } from "@dcl/sdk/ecs"
import { movePlayerTo } from "~system/RestrictedActions"

let pendingHeightValue: string = ''
let pendingOffsetValue: string = ''

export function HeightUI() {
  return (
    <UiEntity
      uiTransform={{
        width: '400px',
        height: '560px',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        positionType: 'absolute',
        position: { top: '10%', right: '5%' },
        padding: 8,
      }}
      uiBackground={{ color: Color4.create(0, 0, 0, 0.6) }}
    >
      {/* Current height scale */}
      <UiEntity
        uiText={{
          value: `Height Scale: ${MAX_HEIGHT.toFixed(1)}`,
          fontSize: 18,
          color: Color4.White()
        }}
      />

      {/* Input for height scale */}
      <Input
        fontSize={20}
        placeholder={'Enter new height scale'}
        placeholderColor={Color4.Gray()}
        uiTransform={{
          width: '380px',
          height: '50px',
          margin: { top: 8 },
        }}
        onChange={(value) => {
          pendingHeightValue = value
        }}
        onSubmit={(value) => {
          const num = Number(value)
          if (!isNaN(num)) {
            setMaxHeight(num, HEIGHT_OFFSET)
            console.log(`Updated MAX_HEIGHT to ${num}`)
          }
        }}
      />

      {/* Update button for height scale */}
      <UiEntity
        uiTransform={{
          width: 140,
          height: 40,
          margin: { top: 10 }
        }}
        uiBackground={{ color: { r: 0.2, g: 0.6, b: 0.2, a: 1 } }}
        uiText={{ value: 'Update Scale', fontSize: 16, color: Color4.White() }}
        onMouseDown={() => {
          const num = Number(pendingHeightValue)
          if (!isNaN(num)) {
            setMaxHeight(num, HEIGHT_OFFSET)
            console.log(`Updated MAX_HEIGHT to ${num}`)
          }
        }}
      />

      {/* Current height offset */}
      <UiEntity
        uiText={{
          value: `Height Offset: ${HEIGHT_OFFSET.toFixed(1)}`,
          fontSize: 18,
          color: Color4.White(),
        }}
        uiTransform={{ margin: { top: 12 } }}
      />

      {/* Input for height offset */}
      <Input
        fontSize={20}
        placeholder={'Enter new height offset'}
        placeholderColor={Color4.Gray()}
        uiTransform={{
          width: '380px',
          height: '50px',
          margin: { top: 8 },
        }}
        onChange={(value) => {
          pendingOffsetValue = value
        }}
        onSubmit={(value) => {
          const num = Number(value)
          if (!isNaN(num)) {
            setMaxHeight(MAX_HEIGHT, num)
            console.log(`Updated HEIGHT_OFFSET to ${num}`)
          }
        }}
      />

      {/* Update button for height offset */}
      <UiEntity
        uiTransform={{
          width: 140,
          height: 40,
          margin: { top: 10 }
        }}
        uiBackground={{ color: { r: 0.6, g: 0.4, b: 0.2, a: 1 } }}
        uiText={{ value: 'Update Offset', fontSize: 16, color: Color4.White() }}
        onMouseDown={() => {
          const num = Number(pendingOffsetValue)
          if (!isNaN(num)) {
            setMaxHeight(MAX_HEIGHT, num)
            console.log(`Updated HEIGHT_OFFSET to ${num}`)
          }
        }}
      />

      {/* Toggle terrain button */}
      <UiEntity
        uiTransform={{
          width: 140,
          height: 40,
          margin: { top: 10 }
        }}
        uiBackground={{ color: { r: 0.2, g: 0.2, b: 0.8, a: 1 } }}
        uiText={{ value: 'Toggle Terrain', fontSize: 16, color: Color4.White() }}
        //onMouseDown={ null }
      />
      <UiEntity
        uiTransform={{
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: 260,
        }}
      >
        <Input fontSize={20} placeholder={'Player position X'} placeholderColor={Color4.Gray()} uiTransform={{ width: '380px', height: '50px' }}
          value={getPlayerPos('x')}
          onChange={(value) => {positionToTeleportX = Number.parseInt(value)} }
        />
        <Input fontSize={20} placeholder={'Player position y '} placeholderColor={Color4.Gray()} uiTransform={{ width: '380px', height: '50px' }}
          value={getPlayerPos('y')}
          onChange={(value) => {positionToTeleportY = Number.parseInt(value) } }
        />
        <Input fontSize={20} placeholder={'Player position z'} placeholderColor={Color4.Gray()} uiTransform={{ width: '380px', height: '50px' }}
          value={getPlayerPos('z')}
          onChange={(value) => {positionToTeleportZ = Number.parseInt(value) } }
        />
        <UiEntity
          uiTransform={{
            width: 140,
            height: 40,
            margin: { top: 10 }
          }}
          uiBackground={{ color: { r: 0.2, g: 0.8, b: 0.8, a: 1 } }}
          uiText={{ value: 'Teleport Player to: ' + positionToTeleportX, fontSize: 16, color: Color4.White() }}
          onMouseDown={() =>
            movePlayerTo({newRelativePosition: { x: positionToTeleportX, y: positionToTeleportY, z: positionToTeleportZ }})
          }
        />
      </UiEntity>
    </UiEntity>
  )
}

let positionToTeleportX = 0
let positionToTeleportY = 0
let positionToTeleportZ = 0
function getPlayerPos(position: String) {
  if(position == 'x') {
    return Transform.getMutable(engine.PlayerEntity).position.x.toFixed(2)
  } else if(position == 'y') {
    return Transform.getMutable(engine.PlayerEntity).position.y.toFixed(2)
  } else if (position == 'z') {
    return Transform.getMutable(engine.PlayerEntity).position.z.toFixed(2)
  }
}