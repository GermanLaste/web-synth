import { useCallback, useEffect, useRef, useState } from 'react'
import type { SynthConfig } from '../audio/types'
import { PRESETS } from '../audio/utils'
import {
  communityPage, deleteLocal, downloadPreset, filterKey, importFile, modelNames,
  readSaved, saveLocal, shareLink, validName, type Sound,
} from '../library'
import { Icon } from './Icon'
import '../library.css'

interface LibraryProps {
  mode: 'browse' | 'save' | 'share'
  config: SynthConfig
  onClose: () => void
  onLoad: (config: SynthConfig) => void
  onPreview: (config: SynthConfig) => void
  onStopPreview: () => void
}

const tabs = { factory: 'De fábrica', saved: 'Mis presets', community: 'Comunidad' }
const headings = { browse: 'Biblioteca de sonidos', save: 'Guardar preset', share: 'Compartir preset' }
const factory = PRESETS.map<Sound>(config => ({ config, id: config.name, description: config.description }))
const storageError = 'No se pudo acceder a tus presets. Revisá el almacenamiento del navegador.'

function useCommunity(active: boolean) {
  const publishing = useRef(false)
  const [items, setItems] = useState<Sound[]>([])
  const [request, setRequest] = useState({ page: 1 })
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const refreshOnReturn = () => {
      if (publishing.current) {
        publishing.current = false
        setRequest({ page: 1 })
      }
    }
    window.addEventListener('focus', refreshOnReturn)
    return () => window.removeEventListener('focus', refreshOnReturn)
  }, [])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let current = true
    const id = window.setTimeout(() => controller.abort(), 12000)
    const page = request.page
    setBusy(true)
    setError('')
    communityPage(page, controller.signal).then(result => {
      if (controller.signal.aborted) return
      setItems(previous => page === 1 ? result.items
        : [...previous, ...result.items.filter(sound => !previous.some(item => item.id === sound.id))])
      setMore(result.more)
    }).catch(reason => {
      if (!current) return
      if (reason instanceof Error && reason.message.startsWith('GitHub')) setError(reason.message)
      else setError('No se pudo consultar GitHub. Revisá tu conexión y volvé a intentar.')
    }).finally(() => {
      window.clearTimeout(id)
      if (current) setBusy(false)
    })
    return () => {
      current = false
      window.clearTimeout(id)
      controller.abort()
    }
  }, [active, request])

  return {
    items, more, busy, error, publishing,
    refresh: () => setRequest({ page: 1 }),
    next: () => setRequest({ page: request.page + 1 }),
    retry: () => setRequest({ ...request }),
  }
}

export function Library({ mode, config, onClose, onLoad, onPreview, onStopPreview }: LibraryProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [view, setView] = useState(mode)
  const [tab, setTab] = useState<keyof typeof tabs>('factory')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(config)
  const [name, setName] = useState(config.presetName)
  const [replace, setReplace] = useState(false)
  const [remove, setRemove] = useState<string | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [saved, setSaved] = useState<Sound[]>([])
  const [error, setError] = useState('')
  const community = useCommunity(tab === 'community' && view === 'browse')

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => {
      element.close()
      window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    if (view !== 'browse') input.current?.select()
    if (view === 'browse' && tab === 'saved') {
      try { setSaved(readSaved()) } catch { setError(storageError) }
    }
  }, [view, tab])

  const stop = useCallback(() => {
    window.clearTimeout(timer.current)
    if (playing !== null) onStopPreview()
    setPlaying(null)
  }, [playing, onStopPreview])

  useEffect(() => {
    if (playing === null) return
    const checkVisibility = () => { if (document.hidden) stop() }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', checkVisibility)
    return () => {
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', checkVisibility)
    }
  }, [playing, stop])

  function preview(id: string, sound: SynthConfig) {
    stop()
    if (playing === id) return
    setPlaying(id)
    onPreview(sound)
    timer.current = window.setTimeout(() => {
      onStopPreview()
      setPlaying(null)
    }, 1500)
  }

  function close() {
    stop()
    onClose()
  }

  function load(sound: SynthConfig) {
    stop()
    onLoad(sound)
    onClose()
  }

  function browse(section: keyof typeof tabs) {
    stop()
    setView('browse')
    setTab(section)
    if (section === 'community') community.refresh()
    setQuery('')
    setError('')
    setRemove(null)
    list.current?.scrollTo(0, 0)
  }

  function edit(next: 'save' | 'share', sound: SynthConfig) {
    stop()
    setView(next)
    setEditing(sound)
    setName(sound.presetName)
    setError('')
    setReplace(false)
    setRemove(null)
  }

  const named = { ...editing, presetName: name.trim() }
  const valid = validName(named.presetName)

  function save() {
    if (!valid) return
    try {
      if (!saveLocal(named, replace)) {
        setReplace(true)
        return
      }
    } catch {
      setError(storageError)
      return
    }
    load(named)
  }

  function discard(id: string) {
    stop()
    try {
      setSaved(deleteLocal(id))
      setRemove(null)
    } catch { setError(storageError) }
  }

  async function importPreset(file: File) {
    stop()
    try {
      const sound = await importFile(file)
      if (dialog.current?.open) load(sound)
    } catch {
      setError('Elegí un preset JSON de WebSynth válido de hasta 16 KB.')
    }
  }

  const source = { factory, saved, community: community.items }[tab]
  const results = source.filter(({ config: sound, description, author }) =>
    filterKey([sound.presetName, description, modelNames[sound.model], author].join(' ')).includes(filterKey(query)))
  const online = tab === 'community'
  const back = () => mode === 'browse' ? browse(tab) : close()
  const action = (id: string, sound: SynthConfig) => {
    const active = playing === id
    const label = (active ? 'Detener ' : 'Escuchar ') + sound.presetName
    return <button type="button" className="lib-play" title={label} aria-label={label} aria-pressed={active}
      onClick={() => preview(id, sound)}><Icon name={active ? 'stop' : 'play'} size={16} /></button>
  }

  return (
    <dialog ref={dialog} className="lib-dialog" aria-labelledby="lib-title"
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="lib-card">
        <header className="lib-header">
          <Icon name={view === 'browse' ? 'book' : view} size={22} />
          <h2 id="lib-title">{headings[view]}</h2>
          <button type="button" className="lib-icon" aria-label="Cerrar biblioteca" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {view === 'browse' ? <>
          <div className="lib-tabs" role="group" aria-label="Origen del preset">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map(key =>
              <button type="button" key={key} aria-pressed={tab === key} onClick={() => browse(key)}>{tabs[key]}</button>)}
          </div>
          <div className="lib-tools">
            <label className="lib-search">
              <Icon name="search" size={16} />
              <input type="search" aria-label="Buscar sonidos" value={query} placeholder={online ? 'Buscar sonido o autor' : 'Buscar sonido'}
                onChange={event => { stop(); setQuery(event.target.value); setRemove(null); list.current?.scrollTo(0, 0) }} />
            </label>
            {online && <button type="button" className="lib-icon" aria-label="Actualizar comunidad" title="Actualizar comunidad"
              disabled={community.busy} onClick={() => { stop(); community.refresh() }}><Icon name="reset" size={17} /></button>}
            <button type="button" className="lib-button lib-primary" onClick={() => edit(online ? 'share' : 'save', config)}>
              <Icon name={online ? 'share' : 'plus'} size={16} />
              {online ? 'Compartir' : 'Guardar'}<span className="lib-extra"> actual</span>
            </button>
          </div>
          {error && <p className="lib-error" role="alert">{error}</p>}
          <ul className="lib-list" ref={list} aria-label={tabs[tab]}>
            {results.map(({ id, config: sound, description, url, author }) =>
              <li key={id} className="lib-row">
                {action(id, sound)}
                <div className="lib-info">
                  <strong>{sound.presetName}</strong>
                  {author
                    ? <a href={url} rel="noopener noreferrer" target="_blank" title="Ver publicación en GitHub">@{author} ↗</a>
                    : <span>{description ?? modelNames[sound.model]}</span>}
                </div>
                {tab === 'saved' && remove === id ? <>
                  <button type="button" className="lib-button lib-delete" onClick={() => discard(id)}>Eliminar</button>
                  <button type="button" className="lib-icon" onClick={() => setRemove(null)} aria-label="Cancelar eliminación"><Icon name="close" size={16} /></button>
                </> : <>
                  {tab === 'saved' && <>
                    <button type="button" className="lib-icon" title="Compartir" aria-label={'Compartir ' + sound.presetName}
                      onClick={() => edit('share', sound)}><Icon name="share" size={15} /></button>
                    <button type="button" className="lib-icon" title="Eliminar" aria-label={'Eliminar ' + sound.presetName}
                      onClick={() => setRemove(id)}><Icon name="trash" size={15} /></button>
                  </>}
                  <button type="button" className="lib-button" aria-label={'Cargar ' + sound.presetName} onClick={() => load(sound)}>Cargar</button>
                </>}
              </li>)}
            {!results.length && !error && !(online && (community.busy || community.error)) &&
              <li className="lib-empty">{query ? 'No hay coincidencias.' : online
                ? 'Todavía no hay presets publicados. Compartí el primero.'
                : 'Guardá tu primer sonido para encontrarlo acá.'}</li>}
            {online && (community.busy || community.error || community.more) &&
              <li className="lib-pagination" role="status">
                {community.busy ? 'Consultando GitHub…' : community.error
                  ? <>{community.error}<button type="button" className="lib-button" onClick={community.retry}>Reintentar</button></>
                  : <button type="button" className="lib-button" onClick={community.next}>Cargar más</button>}
              </li>}
          </ul>
          <footer className="lib-footer">
            <input hidden type="file" ref={upload} accept=".json,application/json" onChange={event => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void importPreset(file)
            }} />
            <button type="button" className="lib-link" onClick={() => upload.current?.click()}><Icon name="import" size={16} />Importar JSON</button>
            <button type="button" className="lib-link" title="Exportar el sonido actual" onClick={() => downloadPreset(config)}><Icon name="export" size={16} />Exportar JSON</button>
            {!online && <button type="button" className="lib-link lib-to-share" onClick={() => edit('share', config)}>
              <Icon name="share" size={16} />Compartir
            </button>}
          </footer>
        </> : (
          <form className="lib-form" onSubmit={event => { event.preventDefault(); if (view === 'save') save() }}>
            <label htmlFor="lib-name">Nombre del preset</label>
            <div className="lib-tools">
              <input id="lib-name" ref={input} value={name} required maxLength={40} placeholder="Mi sonido"
                onChange={event => { setName(event.target.value); setReplace(false); setError('') }} />
              {action('current', editing)}
            </div>
            {!valid && <p className="lib-error" role="alert">Usá hasta 40 caracteres con letras, números, espacios, puntos, paréntesis o guiones.</p>}
            {view === 'save'
              ? <p>{replace ? 'Ya guardaste un sonido con ese nombre. Podés reemplazarlo o elegir otro nombre.' : 'Vas a encontrarlo en Mis presets de este navegador. Para llevarlo a otro dispositivo, exportalo como JSON.'}</p>
              : <p>Necesitás una cuenta de GitHub. Revisá y confirmá la publicación en la pestaña nueva sin cambiar el título ni el JSON. Tu usuario, el nombre del preset y sus parámetros serán públicos. Para retirarlo de la biblioteca, cerrá el issue.</p>}
            {error && <p className="lib-error" role="alert">{error}</p>}
            <div className="lib-actions">
              <button type="button" className="lib-button" onClick={back}>Cancelar</button>
              {view === 'save'
                ? <button type="submit" className="lib-button lib-primary" disabled={!valid}><Icon name="save" size={16} />{replace ? 'Reemplazar' : 'Guardar'}</button>
                : <a className="lib-button lib-primary" href={valid ? shareLink(named) : undefined} target="_blank" rel="noopener noreferrer"
                    aria-disabled={!valid} onClick={() => {
                      if (!valid) return
                      community.publishing.current = true
                      browse('community')
                    }}><Icon name="github" size={17} />Abrir GitHub ↗</a>}
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
