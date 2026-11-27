import { useMemo } from 'react'
import { useAppEffects } from '../hooks/useAppEffects'
import { useFileIO } from '../hooks/useFileIO'
import { useEditor, type Panel, type ViewMode } from '../store/editor'
import { ControllerStage } from './controller/ControllerStage'
import { ActionList } from './inspector/ActionList'
import { Inspector } from './inspector/Inspector'
import { KeyboardView } from './keyboard/KeyboardView'
import { CheatSheet } from './panels/CheatSheet'
import { ExportPanel } from './panels/ExportPanel'
import { InputLog } from './panels/InputLog'
import { IssuesPanel } from './panels/IssuesPanel'
import { SharePanel } from './panels/SharePanel'
import { RecordOverlay } from './record/RecordOverlay'
import { ContextSidebar } from './sidebar/ContextSidebar'
import { Button, Icon, Segmented } from './ui/controls'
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
  const panel = useEditor((s) => s.panel)
  const togglePanel = (p: Panel) => useEditor.getState().setPanel(panel === p ? null : p)
  const t = useT()

  return (
    <div className="wallpaper">
      <div className="window glass-strong">
        <TitleBar onOpen={io.pickFile} onDefaults={io.loadDefaults} />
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
                <div className="main-tools">
                  <Button className="sm" onClick={() => togglePanel('inputlog')}>
                    {t('log.button')}
                  </Button>
                  <Button className="sm" onClick={() => togglePanel('sheet')}>
                    {t('sheet.button')}
                  </Button>
                </div>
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
      {panel === 'issues' && <IssuesPanel />}
      {panel === 'export' && <ExportPanel onDownload={io.exportFile} />}
      {panel === 'share' && <SharePanel onOpenFile={io.pickFile} />}
      {panel === 'inputlog' && <InputLog />}
      {panel === 'sheet' && <CheatSheet />}
      {toast && <div className={`toast glass ${toast.kind}`}>{toast.text}</div>}
    </div>
  )
}
