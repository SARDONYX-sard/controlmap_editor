import { useMemo } from 'react'
import { FRONT_Z, type ModelTheme } from '../../core/controllerLayout'
import { buildBody, smoothstep } from './bodyGeometry'

/** 0 in the centre, 1 in the lower outer grips. */
const grip = (x: number, y: number) => smoothstep(-0.05, -1.35, y) * smoothstep(0.85, 1.85, Math.abs(x))

interface Props {
  theme: ModelTheme
  /** Horizontal scale of the outline (see WIDTH_SCALE). */
  widthScale: number
  dark: boolean
  onClick(): void
}

/**
 * Sculpted two-tone body: a slightly domed front shell and a deeper rear shell
 * whose grips bulge backwards, joined at a parting line.
 */
export function BodyShell({ theme, widthScale, dark, onClick }: Props) {
  const { front, back } = useMemo(
    () =>
      buildBody(
        theme.outline.map(([a, b, c, d, e, f]) => [a * widthScale, b, c * widthScale, d, e * widthScale, f] as typeof theme.outline[number]),
        {
          // Button anchors sit at FRONT_Z, so the face peaks there; grips roll away.
          thickness: (x, y) => FRONT_Z - 0.05 * (x / (2.8 * widthScale)) ** 2 - 0.14 * grip(x / widthScale, y),
          edge: 0.42,
        },
        {
          thickness: (x, y) => 0.42 + theme.gripDepth * grip(x / widthScale, y),
          edge: 0.62,
        },
      ),
    [theme.outline, theme.gripDepth, widthScale],
  )

  return (
    <group>
      <mesh geometry={front} castShadow receiveShadow onClick={onClick}>
        <meshPhysicalMaterial
          color={theme.body[dark ? 1 : 0]}
          roughness={theme.bodyRoughness}
          clearcoat={1}
          clearcoatRoughness={0.18}
          sheen={0.4}
          sheenRoughness={0.6}
        />
      </mesh>
      <mesh geometry={back} castShadow receiveShadow onClick={onClick}>
        <meshPhysicalMaterial color={theme.back} roughness={0.8} clearcoat={0.25} />
      </mesh>
    </group>
  )
}
