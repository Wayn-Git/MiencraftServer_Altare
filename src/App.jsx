import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/base/buttons/button'
import {
  RiServerLine,
  RiRefreshLine,
  RiPlayFill,
  RiCpuLine,
  RiHardDrive3Line,
  RiUser3Line,
  RiMapPin2Line,
  RiFileCopyLine,
  RiCheckLine,
  RiWifiLine,
  RiGlobeLine,
  RiTimeLine,
  RiPulseLine,
  RiShutDownLine,
  RiLoader4Line,
  RiErrorWarningLine,
} from '@remixicon/react'

/* Backend + deployment config. Nothing below is sample data. */
const API = 'https://altare-wake.ejramwayne.workers.dev'
const ADDRESS = 'sg-sgp02.altare.global:25496'
const REGION = 'Singapore'
const WORLD = 'world'

const formatGb = (mb) => `${+(mb / 1024).toFixed(1)} GB`

function Row({ icon: Icon, label, detail, large, children }) {
  return (
    <div className="ledger-row">
      <Icon size={22} className="ledger-icon" aria-hidden="true" />
      <div className="ledger-text">
        <div className="ledger-label">{label}</div>
        <div className="ledger-detail">{detail}</div>
        {children}
      </div>
      <div className={`ledger-value${large ? ' ledger-value-large' : ''}`}>
        {large ? large.value : null}
      </div>
    </div>
  )
}

export default function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  const startTimeout = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${API}/dashboard?_=${Date.now()}`, {
        cache: 'no-store'
      })

      if (!response.ok) throw new Error('Unable to retrieve server data')

      const result = await response.json()

      setData(result)
      setLastUpdated(new Date())
      setError('')

      if (result.minecraft?.online === true) {
        setStarting(false)
        clearTimeout(startTimeout.current)
        setNotice('')
      }
    } catch (err) {
      setError(err.message || 'Connection failed')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()

    const interval = setInterval(refresh, 5000)

    return () => {
      clearInterval(interval)
      clearTimeout(startTimeout.current)
    }
  }, [refresh])

  async function startServer() {
    if (starting || isOnline) return

    setStarting(true)
    setNotice('Sending start request...')
    setError('')

    startTimeout.current = setTimeout(() => {
      setStarting(false)
      setNotice('Startup is taking longer than expected. Check the server console.')
    }, 180000)

    try {
      const response = await fetch(`${API}/wake`, {
        method: 'POST'
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Start request failed')
      }

      setNotice(
        result.queued
          ? `Your server is queued${result.position ? ` at position ${result.position}` : ''}.`
          : 'Start request accepted. Waiting for Minecraft to respond...'
      )

      refresh()
    } catch (err) {
      setStarting(false)
      clearTimeout(startTimeout.current)
      setError(err.message || 'Could not start the server')
    }
  }

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(ADDRESS)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Clipboard access was unavailable')
    }
  }

  const mc = data?.minecraft
  const statusAge = data?.statusAgeMs
  const fresh = statusAge != null && statusAge < 90000
  const isOnline = mc?.online === true && fresh

  const status = isOnline
    ? 'online'
    : starting
      ? 'starting'
      : mc && fresh
        ? 'offline'
        : 'checking'

  const playersKnown = Boolean(mc && fresh && mc.players?.online != null)
  const players = mc?.players?.online
  const maxPlayers = mc?.players?.max
  const playerList = mc?.players?.list ?? []

  const version = mc?.version?.name_clean
  const motd = mc?.motd?.clean?.replace(/^motd=/, '')

  const res = data?.resources
  const slotCount =
    playersKnown && Number.isFinite(maxPlayers) && maxPlayers > 0 ? maxPlayers : 0

  const statusLabel = {
    online: 'Server online',
    offline: 'Server offline',
    starting: 'Starting server',
    checking: 'Checking connection',
  }[status]

  const StatusIcon =
    status === 'starting' || status === 'checking' ? RiLoader4Line : RiShutDownLine

  const connectionLost = Boolean(error) && !loading

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top">
          <RiServerLine size={22} aria-hidden="true" />
          <span>Da Homies</span>
        </a>

        <div className="topbar-right">
          <span className={`live${connectionLost ? ' live-lost' : ''}`}>
            <RiPulseLine size={16} aria-hidden="true" />
            Live monitor
          </span>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiRefreshLine}
            onClick={refresh}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </header>

      <div className="dashboard" id="top">
        {error && (
          <div className="error-banner" role="alert">
            <RiErrorWarningLine size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="shell">
          {/* ---------- left: the server + how to join ---------- */}
          <div className="identity">
            <p className="meta">
              Minecraft server{version ? ` · Java ${version}` : ''}
            </p>

            <h1 aria-label="Da Homies">
              Da<br />Homies
            </h1>

            {motd && <p className="motd">{motd}</p>}

            <div className={`status-group status-${status}`}>
              <span className="status-tag">
                <StatusIcon
                  size={17}
                  aria-hidden="true"
                  className={status === 'starting' || status === 'checking' ? 'spin' : ''}
                />
                {statusLabel}
              </span>
              <span className="status-place">
                <RiMapPin2Line size={16} aria-hidden="true" /> {REGION}
              </span>
            </div>

            {starting && (
              <div className="startup-progress">
                <div className="progress-track">
                  <div className="progress-indeterminate" />
                </div>
                <span>Waiting for the Minecraft server to respond</span>
              </div>
            )}

            {notice && <p className="notice">{notice}</p>}

            <div className="start-action">
              <Button
                leadingIcon={RiPlayFill}
                onClick={startServer}
                disabled={starting || isOnline || status === 'checking'}
              >
                {isOnline ? 'Server is online' : starting ? 'Starting...' : 'Start server'}
              </Button>
            </div>

            <section className="join" aria-labelledby="conn-title">
              <div className="section-title">
                <h2 id="conn-title">
                  Connection details <span className="aside">Join the world</span>
                </h2>
                <RiWifiLine size={20} aria-hidden="true" />
              </div>

              <button
                type="button"
                className={`address-box${copied ? ' is-copied' : ''}`}
                onClick={copyAddress}
                aria-label="Copy server address"
              >
                <span className="address-text">
                  <span className="field-label">Server address</span>
                  <code>{ADDRESS}</code>
                </span>
                <span className="copy-pill">
                  {copied ? <RiCheckLine size={16} /> : <RiFileCopyLine size={16} />}
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </button>

              <dl className="info-list">
                <div>
                  <dt><RiGlobeLine size={18} aria-hidden="true" /> Edition</dt>
                  <dd>{version ? `Java ${version}` : '—'}</dd>
                </div>
                <div>
                  <dt><RiMapPin2Line size={18} aria-hidden="true" /> Region</dt>
                  <dd>{REGION}</dd>
                </div>
                <div>
                  <dt><RiServerLine size={18} aria-hidden="true" /> World</dt>
                  <dd>{WORLD}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* ---------- right: live numbers ---------- */}
          <div className="telemetry">
            <section aria-labelledby="overview-title">
              <div className="section-title section-title-strong">
                <h2 id="overview-title">
                  Server overview <span className="aside">At a glance</span>
                </h2>
                <span className="updated">
                  <RiTimeLine size={14} aria-hidden="true" />
                  {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Waiting'}
                </span>
              </div>

              <div className="ledger">
                <Row
                  icon={RiUser3Line}
                  label="Players"
                  detail={isOnline ? 'Currently connected' : 'Live player count'}
                  large={{
                    value: playersKnown ? (
                      <>
                        {players}
                        {Number.isFinite(maxPlayers) && (
                          <span className="dim">/{maxPlayers}</span>
                        )}
                      </>
                    ) : (
                      '—'
                    ),
                  }}
                >
                  {slotCount > 0 && slotCount <= 40 && (
                    <div
                      className="slots"
                      role="img"
                      aria-label={`${players} of ${maxPlayers} player slots in use`}
                    >
                      {Array.from({ length: slotCount }, (_, i) => (
                        <span key={i} className={i < players ? 'slot slot-on' : 'slot'} />
                      ))}
                    </div>
                  )}
                  {slotCount > 40 && (
                    <div className="slot-bar" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, (players / maxPlayers) * 100)}%` }} />
                    </div>
                  )}
                </Row>

                <Row
                  icon={RiCpuLine}
                  label="CPU allocation"
                  detail="Allocated capacity"
                  large={{ value: res ? `${res.cpuPercent}%` : '—' }}
                />
                <Row
                  icon={RiServerLine}
                  label="Memory"
                  detail="Total allocated RAM"
                  large={{ value: res ? formatGb(res.memoryMb) : '—' }}
                />
                <Row
                  icon={RiHardDrive3Line}
                  label="Storage"
                  detail="Allocated disk space"
                  large={{ value: res ? formatGb(res.diskMb) : '—' }}
                />
              </div>
            </section>

            <section className="players" aria-labelledby="players-title">
              <div className="section-title section-title-strong">
                <h2 id="players-title">
                  Who's playing? <span className="aside">Current session</span>
                </h2>
                <span className="panel-count">{playersKnown ? players : '—'}</span>
              </div>

              {playerList.length > 0 && isOnline ? (
                <div className="player-list">
                  {playerList.map((player) => {
                    const name = player.name_clean || player.name_raw || player.name
                    return (
                      <div className="player-row" key={player.uuid || name}>
                        <div className="player-avatar">{name?.[0]?.toUpperCase()}</div>
                        <span className="player-name">{name}</span>
                        <span className="player-state">
                          <RiCheckLine size={14} aria-hidden="true" /> Online
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <RiUser3Line size={22} aria-hidden="true" />
                  <span>
                    {isOnline
                      ? 'Nobody is playing right now'
                      : status === 'offline'
                        ? 'The server is currently offline'
                        : 'Waiting for live player information'}
                  </span>
                </div>
              )}
            </section>
          </div>
        </div>

        <footer className="footer">
          <span>Da Homies / Private server</span>
          <span>Live checks every 5 seconds</span>
        </footer>
      </div>
    </main>
  )
}