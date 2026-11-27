import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { UsageEntry } from '../../core/analysis'
import { CONTROLLER_BUTTONS } from '../../core/controllerLayout'
import { PAD_BY_CODE, PAD_BY_ID } from '../../core/gamepad'
import { inputHighlight } from '../../core/highlight'
import { styledButtons } from '../../core/padStyles'
import { useSettings } from '../../store/settings'
import { useDarkMode } from '../../hooks/useDarkMode'
import { useLinkLines, useLinkRefs, type LinkRefs } from '../../hooks/useLinkLines'
import { useEditor } from '../../store/editor'
import { useLive } from '../../store/live'
import { useConflicts, useProfile, useSelectedCombos, useUsage } from '../../store/selectors'
import { InputTools } from '../shared/InputTools'
import { ButtonCard } from './ButtonCard'
import { GamepadModel } from './GamepadModel'
import { useT } from '../../i18n'
import './ControllerStage.css'

const SIDES = Object.fromEntries(CONTROLLER_BUTTONS.map((b) => [b.id, b.side])) as Record<string, 'left' | 'right'>

/** Projects every anchor object to stage pixels each frame. */
function Projector({ objs, refs }: { objs: Record<string, THREE.Object3D>; refs: LinkRefs }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const [id, o] of Object.entries(objs)) {
      o.getWorldPosition(v).project(camera)
      refs.anchors.current[id] = { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height }
    }
  })
  return null
}

/** Keeps the controller at a comfortable fraction of the stage. */
function CameraFit() {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const aspect = size.width / Math.max(1, size.height)
    const byWidth = 6.4 / (0.42 * 2 * t * aspect)
    const byHeight = 4.6 / (0.72 * 2 * t)
    cam.position.setLength(Math.max(byWidth, byHeight))
    cam.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export function ControllerStage() {
  const stage = useRef<HTMLDivElement>(null)
  const refs = useLinkRefs()
  const objs = useRef<Record<string, THREE.Object3D>>({}).current
  useLinkLines(stage, refs, SIDES)

  const dark = useDarkMode()
  const buttons = styledButtons(useSettings((s) => s.padStyle))
  const profile = useProfile()
  const t = useT()
  const usage = useUsage('gamepad')
  const conflicts = useConflicts('gamepad')
  const pressed = useLive((s) => s.pad)
  const focus = useEditor((s) => s.focusInput)
  const selected = useEditor((s) => s.selected)
  const context = useEditor((s) => s.context)
  const { setFocusInput, select } = useEditor.getState()

  const bound = useMemo(
    () => new Set(CONTROLLER_BUTTONS.filter((b) => usage.get(PAD_BY_ID.get(b.id)!.code)?.length).map((b) => b.id)),
    [usage],
  )
  const registerAnchor = useCallback(
    (id: string, o: THREE.Object3D | null) => {
      if (o) objs[id] = o
      else delete objs[id]
    },
    [objs],
  )
  const selectedCombos = useSelectedCombos('gamepad')
  const highlight = useMemo(
    () => inputHighlight(usage, focus ? (PAD_BY_ID.get(focus)?.code ?? null) : null, selectedCombos),
    [usage, focus, selectedCombos],
  )
  const lit = useMemo(
    () => new Set([...(highlight?.codes ?? [])].flatMap((c) => PAD_BY_CODE.get(c)?.id ?? [])),
    [highlight],
  )
  /** Consecutive button pairs of every chord, e.g. RB+Y -> [rb, y]. */
  const chordPairs = useMemo(() => {
    const pairs = new Map<string, [string, string]>()
    for (const chord of highlight?.chords ?? []) {
      const ids = chord.flatMap((c) => PAD_BY_CODE.get(c)?.id ?? [])
      for (let i = 1; i < ids.length; i++) pairs.set([ids[i - 1], ids[i]].sort().join('|'), [ids[i - 1], ids[i]])
    }
    return [...pairs.values()]
  }, [highlight])
  const focusCode = focus ? (PAD_BY_ID.get(focus)?.code ?? null) : null
  const isRelated = !highlight
    ? null
    : focusCode !== null
      ? (e: UsageEntry) => e.combo.includes(focusCode)
      : (e: UsageEntry) => selected?.context === context && e.index === selected.index
  const toggleFocus = (id: string) => setFocusInput(id && focus !== id ? id : null)

  const column = (side: 'left' | 'right') =>
    CONTROLLER_BUTTONS.filter((b) => b.side === side).map((b) => {
      const def = buttons.get(b.id)!
      return (
        <ButtonCard
          key={b.id}
          def={def}
          side={side}
          entries={usage.get(def.code) ?? []}
          conflicts={conflicts}
          pressed={pressed.has(def.code)}
          focused={focus === b.id}
          lit={!!highlight && lit.has(b.id)}
          dim={!!highlight && !lit.has(b.id)}
          isRelated={isRelated}
          glyphOf={(code) => buttons.get(PAD_BY_CODE.get(code)?.id ?? '')?.glyph}
          selectedIndex={selected?.context === context ? selected.index : null}
          profile={profile}
          cardRef={(el) => {
            refs.cards.current[b.id] = el
          }}
          onFocus={() => toggleFocus(b.id)}
          onSelectBinding={(index) => select({ context, index })}
        />
      )
    })

  return (
    <div className="stage" ref={stage}>
      <Canvas
        className="stage-canvas"
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [0, 1.4, 11], fov: 30 }}
        gl={{ antialias: true, alpha: true }}
        onPointerMissed={() => setFocusInput(null)}
      >
        <CameraFit />
        <ambientLight intensity={dark ? 0.35 : 0.6} />
        <directionalLight position={[3, 5, 6]} intensity={1.6} castShadow />
        <directionalLight position={[-4, 2, -3]} intensity={0.5} color="#9ecbff" />
        <Environment resolution={128}>
          <Lightformer intensity={2} position={[0, 4, 4]} scale={[8, 2, 1]} />
          <Lightformer intensity={1} position={[-5, 0, 2]} scale={[2, 6, 1]} color="#b9d7ff" />
          <Lightformer intensity={1} position={[5, 0, 2]} scale={[2, 6, 1]} color="#ffd9f0" />
        </Environment>
        <GamepadModel
          pressed={pressed}
          lit={lit}
          bound={bound}
          dark={dark}
          onSelect={toggleFocus}
          registerAnchor={registerAnchor}
          buttons={buttons}
        />
        <ContactShadows position={[0, -2.4, 0]} opacity={dark ? 0.6 : 0.35} blur={2.6} scale={12} far={4} />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableDamping
          minPolarAngle={Math.PI * 0.25}
          maxPolarAngle={Math.PI * 0.62}
          minAzimuthAngle={-0.9}
          maxAzimuthAngle={0.9}
        />
        <Projector objs={objs} refs={refs} />
      </Canvas>

      <svg className="links" aria-hidden>
        {CONTROLLER_BUTTONS.map((b) => {
          const code = PAD_BY_ID.get(b.id)!.code
          const cls = [
            'link',
            bound.has(b.id) ? 'bound' : 'unbound',
            pressed.has(code) && 'pressed',
            focus === b.id && 'focused',
            highlight && (lit.has(b.id) ? 'lit' : 'dim'),
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <g key={b.id} className={cls}>
              <path ref={(el) => void (refs.paths.current[b.id] = el)} />
              <circle r={4} ref={(el) => void (refs.dots.current[b.id] = el)} />
            </g>
          )
        })}
        {chordPairs.map(([a, b]) => (
          <path key={`${a}|${b}`} className="chord" data-a={a} data-b={b} />
        ))}
      </svg>

      <div className="col left">{column('left')}</div>
      <div className="col right">{column('right')}</div>
      {focusCode !== null && (
        <div className="focus-bar glass">
          <InputTools
            device="gamepad"
            code={focusCode}
            onSwapped={(other) => setFocusInput(PAD_BY_CODE.get(other)?.id ?? null)}
          />
        </div>
      )}
      <div className="stage-hint">{t('stage.hint')}</div>
    </div>
  )
}
