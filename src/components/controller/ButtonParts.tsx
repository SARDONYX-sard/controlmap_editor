import { RoundedBoxGeometry } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import type { ControllerButton, ModelTheme } from '../../core/controllerLayout'
import type { PadButtonDef } from '../../core/gamepad'

const ACCENT = new THREE.Color('#0a84ff')

export interface PartState {
  pressed: boolean
  focus: boolean
  bound: boolean
}

interface PartProps {
  id: string
  color: string
  state: PartState
  onSelect(id: string): void
  children: ReactNode
  /** Material finish. */
  finish?: 'gloss' | 'rubber' | 'metal'
}

const FINISH = {
  gloss: { roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 },
  rubber: { roughness: 0.92, metalness: 0, clearcoat: 0, clearcoatRoughness: 1 },
  metal: { roughness: 0.25, metalness: 0.9, clearcoat: 0.6, clearcoatRoughness: 0.1 },
}

/** A clickable mesh whose material reacts to press / focus / hover. */
export function Part({ id, color, state, onSelect, children, finish = 'gloss' }: PartProps) {
  const [hover, setHover] = useState(false)
  const intensity = state.pressed ? 1.4 : state.focus ? 0.75 : hover ? 0.35 : 0
  const visible = state.bound || state.pressed || state.focus
  return (
    <mesh
      castShadow
      onClick={(e) => {
        e.stopPropagation()
        onSelect(id)
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        setHover(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHover(false)
        document.body.style.cursor = ''
      }}
    >
      {children}
      <meshPhysicalMaterial
        color={color}
        {...FINISH[finish]}
        emissive={ACCENT}
        emissiveIntensity={intensity}
        transparent={!visible}
        opacity={visible ? 1 : 0.6}
      />
    </mesh>
  )
}

/** PlayStation face symbols (triangle / circle / cross / square) drawn on the cap. */
function FaceSymbol({ id, color }: { id: string; color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} />
  switch (id) {
    case 'y':
      return (
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <ringGeometry args={[0.055, 0.078, 3]} />
          {mat}
        </mesh>
      )
    case 'b':
      return (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.052, 0.072, 40]} />
          {mat}
        </mesh>
      )
    case 'x':
      return (
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <ringGeometry args={[0.05, 0.07, 4]} />
          {mat}
        </mesh>
      )
    default:
      return (
        <group rotation={[-Math.PI / 2, 0, 0]}>
          {[Math.PI / 4, -Math.PI / 4].map((r) => (
            <mesh key={r} rotation={[0, 0, r]}>
              <planeGeometry args={[0.15, 0.022]} />
              {mat}
            </mesh>
          ))}
        </group>
      )
  }
}

/** Arrow-shaped d-pad key (split d-pad). Points up; rotated per direction. */
function useArrowGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.085, -0.03)
    s.lineTo(-0.085, 0.16)
    s.quadraticCurveTo(-0.085, 0.2, -0.045, 0.2)
    s.lineTo(0.045, 0.2)
    s.quadraticCurveTo(0.085, 0.2, 0.085, 0.16)
    s.lineTo(0.085, -0.03)
    s.lineTo(0, -0.11)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 4 })
    g.translate(0, -0.06, -0.03)
    return g
  }, [])
}

const ARROW_ROT: Record<string, number> = { dup: 0, dright: -Math.PI / 2, ddown: Math.PI, dleft: Math.PI / 2 }

interface VisualProps {
  b: ControllerButton
  def: PadButtonDef
  theme: ModelTheme
  state: PartState
  onSelect(id: string): void
}

export function ButtonVisual({ b, def, theme, state, onSelect }: VisualProps) {
  const arrow = useArrowGeometry()
  const plastic = theme.plastic
  const common = { id: b.id, state, onSelect }
  switch (b.shape) {
    case 'face':
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Part {...common} color={theme.face === 'colored' ? (def.color ?? plastic) : plastic}>
            <cylinderGeometry args={[0.15, 0.155, 0.12, 40]} />
          </Part>
          {theme.face === 'symbol' && def.color && (
            <group position={[0, 0.062, 0]}>
              <FaceSymbol id={b.id} color={def.color} />
            </group>
          )}
        </group>
      )
    case 'stick':
      return (
        <group position={[0, 0, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.36, 0.38, 0.1, 48]} />
            <meshPhysicalMaterial color={theme.stickBase} roughness={0.5} clearcoat={0.5} />
          </mesh>
          <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.015, 12, 64]} />
            <meshStandardMaterial color="#9aa0aa" metalness={1} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.2, 24]} />
            <meshStandardMaterial color="#0d0d0f" roughness={0.6} />
          </mesh>
          <group position={[0, 0.17, 0]}>
            <Part {...common} color={plastic} finish="rubber">
              <cylinderGeometry args={[0.27, 0.25, 0.1, 48]} />
            </Part>
            {/* Raised grip rim around the concave top. */}
            <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.235, 0.03, 12, 48]} />
              <meshStandardMaterial color={plastic} roughness={0.9} />
            </mesh>
          </group>
        </group>
      )
    case 'dpad':
      if (theme.dpad === 'split') {
        return (
          <group rotation={[0, 0, ARROW_ROT[b.id]]}>
            <Part {...common} color={plastic}>
              <primitive object={arrow} attach="geometry" />
            </Part>
          </group>
        )
      }
      return (
        <Part {...common} color={plastic}>
          <RoundedBoxGeometry
            args={b.id === 'dup' || b.id === 'ddown' ? [0.2, 0.28, 0.1] : [0.28, 0.2, 0.1]}
            radius={0.03}
          />
        </Part>
      )
    case 'small':
      return (
        <Part {...common} color={plastic}>
          <capsuleGeometry args={[0.05, 0.12, 8, 20]} />
        </Part>
      )
    case 'bumper':
      return (
        <Part {...common} color={plastic}>
          <RoundedBoxGeometry args={[0.95, 0.18, 0.5]} radius={0.085} smoothness={6} />
        </Part>
      )
    case 'trigger':
      return (
        <group rotation={[-0.35, 0, 0]}>
          <Part {...common} color={plastic}>
            <RoundedBoxGeometry args={[0.66, 0.34, 0.42]} radius={0.14} smoothness={6} />
          </Part>
        </group>
      )
    default:
      return null
  }
}
