import { RoundedBoxGeometry } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { BODY_OUTLINE, CONTROLLER_BUTTONS, FRONT_Z, type ControllerButton } from '../../core/controllerLayout'
import { PAD_BY_ID, type PadButtonDef } from '../../core/gamepad'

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
}

const ACCENT = new THREE.Color('#0a84ff')

function useBodyGeometry() {
  return useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0.95)
    for (const s of BODY_OUTLINE) shape.bezierCurveTo(s[0], s[1], s[2], s[3], s[4], s[5])
    const starts = [[0, 0.95], ...BODY_OUTLINE.map((s) => [s[4], s[5]])]
    for (let i = BODY_OUTLINE.length - 1; i >= 0; i--) {
      const s = BODY_OUTLINE[i]
      shape.bezierCurveTo(-s[2], s[3], -s[0], s[1], -starts[i][0], starts[i][1])
    }
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.7,
      bevelEnabled: true,
      bevelThickness: 0.21,
      bevelSize: 0.2,
      bevelSegments: 10,
      curveSegments: 48,
    })
    geo.translate(0, 0, -0.35)
    return geo
  }, [])
}

interface PartProps {
  id: string
  color: string
  state: { pressed: boolean; focus: boolean; bound: boolean }
  onSelect(id: string): void
  children: ReactNode
  metalness?: number
}

/** A clickable mesh whose material reacts to press / focus / hover. */
function Part({ id, color, state, onSelect, children, metalness = 0.1 }: PartProps) {
  const [hover, setHover] = useState(false)
  const intensity = state.pressed ? 1.4 : state.focus ? 0.75 : hover ? 0.35 : 0
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHover(true)
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    setHover(false)
    document.body.style.cursor = ''
  }
  return (
    <mesh
      castShadow
      onClick={(e) => {
        e.stopPropagation()
        onSelect(id)
      }}
      onPointerOver={over}
      onPointerOut={out}
    >
      {children}
      <meshPhysicalMaterial
        color={color}
        roughness={0.35}
        metalness={metalness}
        clearcoat={0.6}
        emissive={ACCENT}
        emissiveIntensity={intensity}
        transparent={!state.bound && !state.pressed && !state.focus}
        opacity={state.bound || state.pressed || state.focus ? 1 : 0.55}
      />
    </mesh>
  )
}

function ButtonVisual({ b, props, state }: { b: ControllerButton; props: ModelProps; state: PartProps['state'] }) {
  const def = props.buttons.get(b.id)!
  const dark = props.dark
  const plastic = dark ? '#2b2d33' : '#3a3c42'
  switch (b.shape) {
    case 'face':
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Part id={b.id} color={def.color ?? plastic} state={state} onSelect={props.onSelect}>
            <cylinderGeometry args={[0.15, 0.15, 0.14, 32]} />
          </Part>
        </group>
      )
    case 'stick':
      return (
        <group position={[0, 0, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.34, 0.36, 0.12, 40]} />
            <meshStandardMaterial color={dark ? '#15161a' : '#1c1d22'} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.2, 20]} />
            <meshStandardMaterial color="#111" />
          </mesh>
          <group position={[0, 0.17, 0]}>
            <Part id={b.id} color={plastic} state={state} onSelect={props.onSelect}>
              <cylinderGeometry args={[0.27, 0.25, 0.12, 40]} />
            </Part>
          </group>
        </group>
      )
    case 'dpad': {
      const vertical = b.id === 'dup' || b.id === 'ddown'
      return (
        <Part id={b.id} color={plastic} state={state} onSelect={props.onSelect}>
          <boxGeometry args={vertical ? [0.2, 0.28, 0.1] : [0.28, 0.2, 0.1]} />
        </Part>
      )
    }
    case 'small':
      return (
        <Part id={b.id} color={plastic} state={state} onSelect={props.onSelect}>
          <capsuleGeometry args={[0.055, 0.12, 6, 16]} />
        </Part>
      )
    case 'bumper':
      return (
        <Part id={b.id} color={plastic} state={state} onSelect={props.onSelect}>
          <RoundedBoxGeometry args={[1.05, 0.2, 0.5]} radius={0.08} />
        </Part>
      )
    case 'trigger':
      return (
        <group rotation={[-0.45, 0, 0]}>
          <Part id={b.id} color={plastic} state={state} onSelect={props.onSelect}>
            <RoundedBoxGeometry args={[0.62, 0.4, 0.5]} radius={0.12} />
          </Part>
        </group>
      )
    default:
      return null
  }
}

export function GamepadModel(props: ModelProps) {
  const body = useBodyGeometry()
  const isOn = (id: string) => props.pressed.has(PAD_BY_ID.get(id)!.code)

  return (
    <group rotation={[-0.32, 0, 0]}>
      <mesh geometry={body} castShadow receiveShadow onClick={() => props.onSelect('')}>
        <meshPhysicalMaterial
          color={props.dark ? '#d9dbe2' : '#f4f5f8'}
          roughness={0.42}
          clearcoat={0.8}
          clearcoatRoughness={0.25}
          sheen={0.3}
        />
      </mesh>
      {/* D-pad hub */}
      <mesh position={[-0.85, -0.55, FRONT_Z + 0.06]}>
        <boxGeometry args={[0.2, 0.2, 0.1]} />
        <meshStandardMaterial color={props.dark ? '#2b2d33' : '#3a3c42'} />
      </mesh>
      {CONTROLLER_BUTTONS.map((b) => {
        // Stick clicks share the stick cap: light it when either is active.
        const stickPair = b.id === 'ls' ? 'l3' : b.id === 'rs' ? 'r3' : null
        const state = {
          pressed: isOn(b.id) || (stickPair ? isOn(stickPair) : false),
          focus: props.lit.has(b.id) || (stickPair !== null && props.lit.has(stickPair)),
          bound: props.bound.has(b.id) || (stickPair !== null && props.bound.has(stickPair)),
        }
        return (
          <group key={b.id} position={b.pos} ref={(o) => props.registerAnchor(b.id, o)}>
            {b.shape !== 'click' && <ButtonVisual b={b} props={props} state={state} />}
          </group>
        )
      })}
    </group>
  )
}
