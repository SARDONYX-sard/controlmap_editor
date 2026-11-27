import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { UsageEntry } from '../../core/analysis'
import { controllerButtons } from '../../core/controllerLayout'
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
import { StudioLights } from './StudioLights'
import { useT } from '../../i18n'
import './ControllerStage.css'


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

/**
 * Keeps the controller at a comfortable fraction of the stage on resize and
 * bounds wheel zoom around that distance.
 */
function CameraFit() {
  const { camera, size, controls } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const aspect = size.width / Math.max(1, size.height)
    const fit = Math.max(5.4 / (0.5 * 2 * t * aspect), 4.6 / (0.8 * 2 * t))
    cam.position.setLength(fit)
    cam.updateProjectionMatrix()
    const orbit = controls as unknown as { minDistance: number; maxDistance: number } | null
    if (orbit) {
      orbit.minDistance = fit * 0.4
      orbit.maxDistance = fit * 1.6
    }
  }, [camera, size, controls])
  return null
}

export function ControllerStage() {
  const stage = useRef<HTMLDivElement>(null)
  const refs = useLinkRefs()
  const objs = useRef<Record<string, THREE.Object3D>>({}).current

  const dark = useDarkMode()
  const padStyle = useSettings((s) => s.padStyle)
  const buttons = styledButtons(padStyle)
  const layout = controllerButtons(padStyle)
  const sides = useMemo(() => Object.fromEntries(layout.map((b) => [b.id, b.side])) as Record<string, 'left' | 'right'>, [layout])
  useLinkLines(stage, refs, sides)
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
    () => new Set(layout.filter((b) => usage.get(PAD_BY_ID.get(b.id)!.code)?.length).map((b) => b.id)),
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
    layout
      .filter((b) => b.side === side)
      // Top-to-bottom by anchor height so link lines cross as little as possible.
      .toSorted((p, q) => q.pos[1] - p.pos[1]).map((b) => {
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
        <StudioLights dark={dark} />
        <GamepadModel
          pressed={pressed}
          lit={lit}
          bound={bound}
          dark={dark}
          onSelect={toggleFocus}
          registerAnchor={registerAnchor}
          buttons={buttons}
          style={padStyle}
        />
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom
          zoomSpeed={0.6}
          enableDamping
          minPolarAngle={Math.PI * 0.25}
          maxPolarAngle={Math.PI * 0.62}
          minAzimuthAngle={-0.9}
          maxAzimuthAngle={0.9}
        />
        <Projector objs={objs} refs={refs} />
      </Canvas>

      <svg className="links" aria-hidden>
        {layout.map((b) => {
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
