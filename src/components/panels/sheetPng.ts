export interface SheetSection {
  title: string
  rows: string[][]
}

const FONT = '13px -apple-system, "Segoe UI", "Hiragino Sans", "Yu Gothic UI", sans-serif'
const BOLD = `600 ${FONT}`
const PAD = 24
const ROW = 24
const GAP = 18

/** Draws the cheat sheet tables onto a 2D canvas and returns a PNG data URL. */
export function renderSheetPng(sections: SheetSection[], headers: string[], dark: boolean): string {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = FONT
  const cols = headers.length
  const widths = Array.from({ length: cols }, (_, c) =>
    Math.max(
      ctx.measureText(headers[c]).width,
      ...sections.flatMap((s) => s.rows.map((r) => ctx.measureText(r[c] ?? '').width)),
    ) + 24,
  )
  const width = PAD * 2 + widths.reduce((a, b) => a + b, 0)
  const height = PAD * 2 + sections.reduce((h, s) => h + ROW * (s.rows.length + 2) + GAP, 0)
  const scale = 2
  canvas.width = width * scale
  canvas.height = height * scale
  ctx.scale(scale, scale)

  const fg = dark ? '#f5f5f7' : '#1d1d1f'
  const sub = dark ? 'rgba(245,245,247,0.55)' : 'rgba(29,29,31,0.55)'
  const stripe = dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'
  ctx.fillStyle = dark ? '#1c1c22' : '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'middle'

  let y = PAD
  for (const s of sections) {
    ctx.font = `700 15px ${FONT.slice(5)}`
    ctx.fillStyle = fg
    ctx.fillText(s.title, PAD, y + ROW / 2)
    y += ROW
    ctx.font = BOLD
    ctx.fillStyle = sub
    let x = PAD
    headers.forEach((h, c) => {
      ctx.fillText(h, x + 8, y + ROW / 2)
      x += widths[c]
    })
    y += ROW
    ctx.font = FONT
    s.rows.forEach((r, i) => {
      if (i % 2 === 0) {
        ctx.fillStyle = stripe
        ctx.fillRect(PAD, y, width - PAD * 2, ROW)
      }
      ctx.fillStyle = fg
      let cx = PAD
      r.forEach((cell, c) => {
        ctx.fillText(cell, cx + 8, y + ROW / 2)
        cx += widths[c]
      })
      y += ROW
    })
    y += GAP
  }
  return canvas.toDataURL('image/png')
}
