import type * as THREE from 'three'
import { controllerButtons, dpadCenter, FRONT_Z, MODEL_THEMES, WIDTH_SCALE } from '../../core/controllerLayout'
import { PAD_BY_ID, type PadButtonDef } from '../../core/gamepad'
import type { PadStyle } from '../../core/padStyles'
import { BodyShell } from './BodyShell'
import { ButtonVisual } from './ButtonParts'
import { ModelDecor } from './ModelDecor'

export interface ModelProps {
  pressed: Set<number>
  /** Highlighted button ids (focused input, its chord partners, or the selected event's inputs). */
  lit: Set<string>
  /** Button ids that have at least one binding in the current context. */
  bound: Set<string>
  onSelect(id: string): void
  registerAnchor(id: string, obj: THREE.Object3D | null): void
  dark: boolean
  /** Styled button definitions (labels / colors of the chosen controller family). */
  buttons: Map<string, PadButtonDef>
  style: PadStyle
}

const STICK_PAIR: Record<string, string> = { ls: 'l3', rs: 'r3' }

/** Procedural controller: body shell, family-specific details and interactive buttons. */
export function GamepadModel(props: ModelProps) {
  const theme = MODEL_THEMES[props.style]
  const [hubX, hubY] = dpadCenter(props.style)
  const isOn = (id: string) => props.pressed.has(PAD_BY_ID.get(id)!.code)
  // Stick clicks share the stick cap: light it when either is active.
  const any = (id: string, test: (x: string) => boolean) => test(id) || (!!STICK_PAIR[id] && test(STICK_PAIR[id]))

  return (
    <group rotation={[-0.32, 0, 0]}>
      <BodyShell theme={theme} widthScale={WIDTH_SCALE[props.style]} dark={props.dark} onClick={() => props.onSelect('')} />
      <ModelDecor theme={theme} widthScale={WIDTH_SCALE[props.style]} />
      {theme.dpad === 'cross' && (
        <mesh position={[hubX, hubY, FRONT_Z + 0.06]}>
          <boxGeometry args={[0.2, 0.2, 0.1]} />
          <meshPhysicalMaterial color={theme.plastic} roughness={0.2} clearcoat={1} />
        </mesh>
      )}
      {controllerButtons(props.style).map((b) => (
        <group key={b.id} position={b.pos}>
          <group position={b.anchor} ref={(o) => props.registerAnchor(b.id, o)} />
          {b.shape !== 'click' && (
            <ButtonVisual
              b={b}
              def={props.buttons.get(b.id)!}
              theme={theme}
              onSelect={props.onSelect}
              state={{
                pressed: any(b.id, isOn),
                focus: any(b.id, (x) => props.lit.has(x)),
                bound: any(b.id, (x) => props.bound.has(x)),
              }}
            />
          )}
        </group>
      ))}
    </group>
  )
}
