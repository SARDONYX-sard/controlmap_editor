import { useMemo } from 'react'
import { useAppEffects } from '../hooks/useAppEffects'
import { useFileIO } from '../hooks/useFileIO'
import { useEditor, type ViewMode } from '../store/editor'
import { ControllerStage } from './controller/ControllerStage'
import { ActionList } from './inspector/ActionList'
import { Inspector } from './inspector/Inspector'
import { KeyboardView } from './keyboard/KeyboardView'
import { RecordOverlay } from './record/RecordOverlay'
import { ContextSidebar } from './sidebar/ContextSidebar'
import { Icon, Segmented } from './ui/controls'
import { StatusBar } from './window/StatusBar'
import { TitleBar } from './window/TitleBar'
import { Welcome } from './window/Welcome'
import { useT } from '../i18n'
import './App.css'

export function App() {
  const io = useFileIO()
  const actions = useMemo(() => ({ open: io.pickFile, save: io.exportFile }), [io.pickFile, io.exportFile])
  useAppEffects(actions)

  const doc = useEditor((s) => s.doc)
  const view = useEditor((s) => s.view)
  const setView = useEditor((s) => s.setView)
  const toast = useEditor((s) => s.toast)
  const t = useT()

  return (
    <div className="wallpaper">
      <div className="window glass-strong">
        <TitleBar onOpen={io.pickFile} onDefaults={io.loadDefaults} onExport={io.exportFile} />
        {doc ? (
          <div className="body">
            <ContextSidebar />
            <main className="main">
              <div className="main-toolbar">
                <Segmented<ViewMode>
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'gamepad', label: <><Icon name="pad" size={14} /> {t('app.viewGamepad')}</> },
                    { value: 'kbm', label: <><Icon name="keyboard" size={14} /> {t('app.viewKbm')}</> },
                  ]}
                />
              </div>
              <div className="main-content">{view === 'gamepad' ? <ControllerStage /> : <KeyboardView />}</div>
            </main>
            <div className="rightpane">
              <ActionList />
              <Inspector />
            </div>
          </div>
        ) : (
          <Welcome onOpen={io.pickFile} onDefaults={io.loadDefaults} />
        )}
        <StatusBar />
      </div>
      <RecordOverlay />
      {toast && <div className={`toast glass ${toast.kind}`}>{toast.text}</div>}
    </div>
  )
}
