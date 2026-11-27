import { RoundedBoxGeometry } from '@react-three/drei'
import { FRONT_Z, type ModelTheme } from '../../core/controllerLayout'

const SPEAKER = Array.from({ length: 21 }, (_, i) => [((i % 7) - 3) * 0.045, Math.floor(i / 7) * 0.045 - 0.045] as const)

/** DualShock-style details: touchpad, light bar, PS button, speaker grille, button recesses. */
function DualShockDecor({ k }: { k: number }) {
  return (
    <group>
      {/* Touchpad: slightly raised, glossy black glass. */}
      <mesh position={[0, 0.46, FRONT_Z + 0.025]} castShadow>
        <RoundedBoxGeometry args={[1.6 * k, 0.94, 0.06]} radius={0.03} smoothness={4} />
        <meshPhysicalMaterial color="#25272d" roughness={0.35} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      {/* Light bar along the top edge (visible from the front). */}
      <mesh position={[0, 0.93, 0.02]}>
        <RoundedBoxGeometry args={[1.5 * k, 0.07, 0.26]} radius={0.03} />
        <meshStandardMaterial color="#4c8dff" emissive="#3d7bff" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      {/* PS button. */}
      <mesh position={[0, -0.62, FRONT_Z + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 40]} />
        <meshPhysicalMaterial color="#2b2d33" roughness={0.2} clearcoat={1} />
      </mesh>
      {/* Speaker grille. */}
      {SPEAKER.map(([x, y], i) => (
        <mesh key={i} position={[x, -0.2 + y, FRONT_Z + 0.004]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 10]} />
          <meshStandardMaterial color="#050506" />
        </mesh>
      ))}
      {/* Recessed wells under the d-pad and face buttons. */}
      {[-1.55 * k, 1.55 * k].map((x) => (
        <mesh key={x} position={[x, 0.3, FRONT_Z - 0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.02, 64]} />
          <meshPhysicalMaterial color="#17181c" roughness={0.75} />
        </mesh>
      ))}
    </group>
  )
}

/** Switch Pro-style home / capture buttons. */
function HomeDecor({ k }: { k: number }) {
  return (
    <group>
      <mesh position={[0.3 * k, 0.1, FRONT_Z + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.05, 40]} />
        <meshStandardMaterial color="#8c9099" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0.3 * k, 0.1, FRONT_Z + 0.046]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.01, 40]} />
        <meshStandardMaterial color="#2a2c31" />
      </mesh>
      <mesh position={[-0.3 * k, 0.1, FRONT_Z + 0.02]}>
        <RoundedBoxGeometry args={[0.15, 0.15, 0.05]} radius={0.02} />
        <meshPhysicalMaterial color="#3a3d44" roughness={0.3} clearcoat={1} />
      </mesh>
    </group>
  )
}

/** Non-interactive details that make each controller family recognisable. */
export function ModelDecor({ theme, widthScale }: { theme: ModelTheme; widthScale: number }) {
  if (theme.decor === 'touchpad') return <DualShockDecor k={widthScale} />
  if (theme.decor === 'home') return <HomeDecor k={widthScale} />
  return null
}
