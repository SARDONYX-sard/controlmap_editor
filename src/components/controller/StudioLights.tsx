import { ContactShadows, Environment, Lightformer } from '@react-three/drei'

/** Product-shot lighting: soft key, cool/warm strip lights, a rim from behind and soft contact shadow. */
export function StudioLights({ dark }: { dark: boolean }) {
  return (
    <>
      <ambientLight intensity={dark ? 0.18 : 0.35} />
      <directionalLight position={[2.5, 6, 5]} intensity={1.8} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <directionalLight position={[0, 3, -6]} intensity={1.2} color="#cfe3ff" />
      <Environment resolution={256}>
        {/* Large overhead softbox. */}
        <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
        {/* Vertical strips give long specular highlights along the shell. */}
        <Lightformer form="rect" intensity={2.2} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[1.2, 8, 1]} color="#cfe0ff" />
        <Lightformer form="rect" intensity={1.8} position={[6, 1, 1]} rotation-y={-Math.PI / 2} scale={[1.2, 8, 1]} color="#ffe6f2" />
        {/* Rim ring from behind. */}
        <Lightformer form="ring" intensity={2.5} position={[0, 2, -6]} scale={6} />
        {/* Subtle floor bounce. */}
        <Lightformer form="rect" intensity={0.6} position={[0, -5, 2]} rotation-x={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
      <ContactShadows position={[0, -2.45, 0]} opacity={dark ? 0.7 : 0.4} blur={3} scale={13} far={5} resolution={512} />
    </>
  )
}
