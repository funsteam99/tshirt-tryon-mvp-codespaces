import React, { useEffect, useState } from 'react'

type Shirt = { id: string; name: string; preview_url: string }

function clamp(n: number, a: number, b: number) { return Math.max(a, Math.min(b, n)) }

export default function App() {
  const [shirts, setShirts] = useState<Shirt[]>([])
  const [shirtId, setShirtId] = useState<string>('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string>('')
  const [resultUrl, setResultUrl] = useState<string>('')
  const [busy, setBusy] = useState(false)

  // manual adjust (MVP)
  const [x, setX] = useState(0.5)
  const [y, setY] = useState(0.55)
  const [scale, setScale] = useState(1.0)
  const [rotate, setRotate] = useState(0)

  useEffect(() => {
    fetch('/api/shirts')
      .then(r => r.json())
      .then(d => {
        setShirts(d.shirts || [])
        if (d.shirts?.length) setShirtId(d.shirts[0].id)
      })
      .catch(() => setShirts([]))
  }, [])

  useEffect(() => {
    if (!photoFile) return
    const url = URL.createObjectURL(photoFile)
    setPhotoUrl(url)
    setResultUrl('')
    return () => URL.revokeObjectURL(url)
  }, [photoFile])

  async function onCompose() {
    if (!photoFile || !shirtId) return
    setBusy(true)
    setResultUrl('')
    try {
      const fd = new FormData()
      fd.append('photo', photoFile)
      fd.append('shirt_id', shirtId)
      fd.append('x', String(clamp(x, 0, 1)))
      fd.append('y', String(clamp(y, 0, 1)))
      fd.append('scale', String(scale))
      fd.append('rotate', String(rotate))

      const r = await fetch('/api/compose', { method: 'POST', body: fd })
      const d = await r.json()
      if (d.result_url) {
        setResultUrl(`/api${d.result_url}`)
      }
    } finally {
      setBusy(false)
    }
  }

  const canCompose = !!photoFile && !!shirtId && !busy

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Noto Sans TC, sans-serif', padding: 16, maxWidth: 980, margin: '0 auto' }}>
      <h1 style={{ margin: '8px 0 4px' }}>T‑Shirt Try‑On MVP（手機瀏覽器可用）</h1>
      <p style={{ marginTop: 0, color: '#444' }}>
        上傳照片 → 選 T 恤 → 伺服器合成（可調位置/縮放/旋轉）。第一版是「可控合成」，不是自由生成。
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
        <section style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}>
          <h2 style={{ margin: '0 0 8px' }}>1) 選照片</h2>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
          />
          {photoUrl && (
            <div style={{ marginTop: 12 }}>
              <img src={photoUrl} style={{ maxWidth: '100%', borderRadius: 12, border: '1px solid #eee' }} />
            </div>
          )}
        </section>

        <section style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}>
          <h2 style={{ margin: '0 0 8px' }}>2) 選 T 恤</h2>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {shirts.map(s => (
              <button
                key={s.id}
                onClick={() => setShirtId(s.id)}
                style={{
                  border: s.id === shirtId ? '2px solid #111' : '1px solid #ccc',
                  borderRadius: 12,
                  padding: 8,
                  background: '#fff',
                  cursor: 'pointer',
                  width: 140
                }}
              >
                <img src={`/api${s.preview_url}`} style={{ width: '100%', borderRadius: 10, background: '#f7f7f7' }} />
                <div style={{ fontSize: 12, marginTop: 6, color: '#333' }}>{s.name}</div>
              </button>
            ))}
          </div>
        </section>

        <section style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}>
          <h2 style={{ margin: '0 0 8px' }}>3) 微調（可選）</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label>
              X（左右）：{x.toFixed(2)}
              <input type="range" min="0" max="1" step="0.01" value={x} onChange={e => setX(parseFloat(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label>
              Y（上下）：{y.toFixed(2)}
              <input type="range" min="0" max="1" step="0.01" value={y} onChange={e => setY(parseFloat(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label>
              縮放：{scale.toFixed(2)}
              <input type="range" min="0.4" max="1.8" step="0.01" value={scale} onChange={e => setScale(parseFloat(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label>
              旋轉（度）：{rotate}
              <input type="range" min="-30" max="30" step="1" value={rotate} onChange={e => setRotate(parseInt(e.target.value, 10))} style={{ width: '100%' }} />
            </label>
          </div>

          <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              disabled={!canCompose}
              onClick={onCompose}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                border: '1px solid #111',
                background: canCompose ? '#111' : '#aaa',
                color: '#fff',
                cursor: canCompose ? 'pointer' : 'not-allowed'
              }}
            >
              {busy ? '生成中…' : '生成試穿圖'}
            </button>
            <span style={{ color: '#666', fontSize: 13 }}>
              小提醒：第一版沒有自動找肩膀，必要時用滑桿微調就能看到效果。
            </span>
          </div>

          {resultUrl && (
            <div style={{ marginTop: 14 }}>
              <h3 style={{ margin: '8px 0' }}>結果</h3>
              <img src={resultUrl} style={{ maxWidth: '100%', borderRadius: 12, border: '1px solid #eee' }} />
              <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a href={resultUrl} download="tryon.png" style={{ color: '#111' }}>下載圖片</a>
                <a href={resultUrl} target="_blank" rel="noreferrer" style={{ color: '#111' }}>在新分頁開啟</a>
              </div>
            </div>
          )}
        </section>

        <div style={{ color: '#666', fontSize: 12 }}>
          API：<code>/api</code>（FastAPI）｜Web：Vite + React｜Codespaces 會自動轉發 Port 5173/8000
        </div>
      </div>
    </div>
  )
}
