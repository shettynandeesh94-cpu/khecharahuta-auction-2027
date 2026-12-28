import { getPositionLabel } from '../config'

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * #6 Auto-Generated 1080×1350 Team Squad Poster PNG
 * Perfect for sharing each finalized franchise roster on WhatsApp & Instagram!
 */
export async function downloadTeamSquadPosterPNG({
  team,
  squadEntries = [],
  stats = {},
  tournament,
  lang = 'kn',
}) {
  const isEn = lang === 'en'
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  const accent = team?.color || '#f59e0b'

  await document.fonts.ready

  // Deep stadium navy background tinted with team color
  const bg = ctx.createRadialGradient(540, 260, 80, 540, 680, 960)
  bg.addColorStop(0, `${accent}55`)
  bg.addColorStop(0.45, '#091f56')
  bg.addColorStop(1, '#020718')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1080, 1350)

  // Outer gold + team accent framing
  const gold = ctx.createLinearGradient(0, 0, 1080, 0)
  gold.addColorStop(0, '#b45309')
  gold.addColorStop(0.5, '#fef08a')
  gold.addColorStop(1, '#b45309')
  ctx.fillStyle = gold
  ctx.fillRect(0, 0, 1080, 16)
  ctx.fillRect(0, 1334, 1080, 16)
  ctx.strokeStyle = `${accent}cc`
  ctx.lineWidth = 4
  ctx.strokeRect(32, 36, 1016, 1278)

  ctx.textAlign = 'center'

  // Tournament blessing & header
  ctx.fillStyle = '#fde68a'
  ctx.font = '700 26px "Noto Sans Kannada", sans-serif'
  ctx.fillText(
    `${isEn ? tournament.organizerEn : tournament.organizer}  •  ${
      isEn ? tournament.titleEn : tournament.title
    } ${tournament.year}`,
    540,
    92
  )

  // Official Squad Pill
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(330, 118, 420, 50, 25)
  ctx.fill()
  ctx.fillStyle = '#04102b'
  ctx.font = '900 24px "Baloo Tamma 2", system-ui, sans-serif'
  ctx.fillText(isEn ? 'OFFICIAL TEAM SQUAD' : 'ಅಧಿಕೃತ ತಂಡದ ಪಟ್ಟಿ', 540, 152)

  // Team Name
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 66px "Baloo Tamma 2", "Noto Sans Kannada", sans-serif'
  ctx.fillText(team?.name || 'Team', 540, 240)

  if (team?.owner) {
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '700 26px "Noto Sans Kannada", sans-serif'
    ctx.fillText(`${isEn ? 'Owner / Captain:' : 'ಮಾಲೀಕರು:'} ${team.owner}`, 540, 282)
  }

  // Stats strip
  const spent = stats.spent ?? squadEntries.reduce((s, p) => s + Number(p.amount || 0), 0)
  const left = stats.remainingPurse ?? Math.max(0, Number(team?.purse || 0) - spent)
  const stripY = team?.owner ? 308 : 276

  ctx.fillStyle = 'rgba(4, 14, 41, 0.85)'
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(70, stripY, 940, 96, 22)
  ctx.fill()
  ctx.stroke()

  const statCols = [
    { label: isEn ? 'PLAYERS' : 'ಆಟಗಾರರು', val: `${squadEntries.length} / ${team?.maxPlayers || 8}`, x: 226 },
    { label: isEn ? 'TOTAL SPENT' : 'ಒಟ್ಟು ಖರ್ಚು', val: `₹${Number(spent).toLocaleString('en-IN')}`, x: 540 },
    { label: isEn ? 'PURSE LEFT' : 'ಉಳಿದ ಪರ್ಸ್', val: `₹${Number(left).toLocaleString('en-IN')}`, x: 854 },
  ]
  for (const sc of statCols) {
    ctx.fillStyle = '#94a3b8'
    ctx.font = '700 20px "Noto Sans Kannada", sans-serif'
    ctx.fillText(sc.label, sc.x, stripY + 36)
    ctx.fillStyle = '#facc15'
    ctx.font = '900 34px "Baloo Tamma 2", system-ui, sans-serif'
    ctx.fillText(sc.val, sc.x, stripY + 76)
  }

  // Player Cards Grid (2 columns, up to 10 visible cleanly; adjusts row height automatically)
  const list = squadEntries.slice(0, 12)
  const cols = list.length <= 4 ? 1 : 2
  const rows = Math.max(1, Math.ceil(list.length / cols))
  const gridTop = stripY + 124
  const gridBottom = 1236
  const gapX = 24
  const gapY = 18
  const cardW = cols === 1 ? 900 : (940 - gapX) / 2
  const maxCardH = cols === 1 ? 155 : 138
  const cardH = Math.min(maxCardH, Math.floor((gridBottom - gridTop - gapY * (rows - 1)) / rows))
  const gridLeft = cols === 1 ? 90 : 70

  if (list.length === 0) {
    ctx.fillStyle = '#94a3b8'
    ctx.font = '700 32px "Noto Sans Kannada", sans-serif'
    ctx.fillText(isEn ? 'No players signed yet' : 'ಇನ್ನೂ ಆಟಗಾರರನ್ನು ಖರೀದಿಸಿಲ್ಲ', 540, 740)
  } else {
    for (let i = 0; i < list.length; i++) {
      const p = list[i]
      const col = i % cols
      const row = Math.floor(i / cols)
      const cx = gridLeft + col * (cardW + gapX)
      const cy = gridTop + row * (cardH + gapY)

      // Card surface
      ctx.fillStyle = 'rgba(4, 14, 41, 0.9)'
      ctx.strokeStyle = `${accent}99`
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(cx, cy, cardW, cardH, 20)
      ctx.fill()
      ctx.stroke()

      // Left photo circle/square
      const imgSize = Math.min(92, cardH - 24)
      const ix = cx + 16
      const iy = cy + (cardH - imgSize) / 2

      ctx.save()
      ctx.beginPath()
      ctx.roundRect(ix, iy, imgSize, imgSize, 16)
      ctx.clip()
      ctx.fillStyle = '#0f2964'
      ctx.fillRect(ix, iy, imgSize, imgSize)

      if (p.photo_url) {
        try {
          const img = await loadImage(p.photo_url)
          const aspect = img.width / img.height
          let dw = imgSize
          let dh = imgSize
          if (aspect > 1) dw = dh * aspect
          else dh = dw / aspect
          ctx.drawImage(img, ix + (imgSize - dw) / 2, iy + (imgSize - dh) / 2, dw, dh)
        } catch {
          ctx.fillStyle = '#facc15'
          ctx.font = `900 ${Math.round(imgSize * 0.5)}px "Noto Sans Kannada", sans-serif`
          ctx.textAlign = 'center'
          ctx.fillText(String(p.full_name || 'P').charAt(0), ix + imgSize / 2, iy + imgSize * 0.68)
        }
      } else {
        ctx.fillStyle = '#facc15'
        ctx.font = `900 ${Math.round(imgSize * 0.5)}px "Noto Sans Kannada", sans-serif`
        ctx.textAlign = 'center'
        ctx.fillText(String(p.full_name || 'P').charAt(0), ix + imgSize / 2, iy + imgSize * 0.68)
      }
      ctx.restore()

      // Text info
      ctx.textAlign = 'left'
      const tx = ix + imgSize + 18
      ctx.fillStyle = '#facc15'
      ctx.font = '800 18px system-ui, sans-serif'
      ctx.fillText(p.reg_code || `#${i + 1}`, tx, cy + Math.round(cardH * 0.30))

      ctx.fillStyle = '#ffffff'
      ctx.font = cols === 1 ? '800 32px "Baloo Tamma 2", "Noto Sans Kannada", sans-serif' : '800 26px "Baloo Tamma 2", "Noto Sans Kannada", sans-serif'
      ctx.fillText(String(p.full_name || '').slice(0, cols === 1 ? 26 : 16), tx, cy + Math.round(cardH * 0.60))

      ctx.fillStyle = '#93c5fd'
      ctx.font = '700 18px "Noto Sans Kannada", sans-serif'
      ctx.fillText(getPositionLabel(p.position, lang), tx, cy + Math.round(cardH * 0.84))

      // Price tag on right
      ctx.textAlign = 'right'
      ctx.fillStyle = '#34d399'
      ctx.font = cols === 1 ? '900 34px "Baloo Tamma 2", system-ui, sans-serif' : '900 24px "Baloo Tamma 2", system-ui, sans-serif'
      ctx.fillText(`₹${Number(p.amount || 0).toLocaleString('en-IN')}`, cx + cardW - 18, cy + Math.round(cardH * 0.58))
    }
  }

  // Footer
  ctx.textAlign = 'center'
  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 21px "Noto Sans Kannada", sans-serif'
  ctx.fillText(
    `${isEn ? tournament.venueEn : tournament.venue}  •  ${isEn ? tournament.matchDateEn : tournament.matchDate}`,
    540,
    1292
  )

  const safeName = String(team?.name || 'team')
    .replace(/[^a-z0-9\u0c80-\u0cff_-]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const link = document.createElement('a')
  link.download = `${safeName || 'team'}-SQUAD-2027.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function downloadAllTeamPostersPNG({ teams, soldEntries, teamStats, tournament, lang }) {
  for (let i = 0; i < teams.length; i++) {
    const team = teams[i]
    const squad = soldEntries.filter((e) => e.team?.id === team.id)
    await downloadTeamSquadPosterPNG({
      team,
      squadEntries: squad,
      stats: teamStats[team.id] || {},
      tournament,
      lang,
    })
    // Small gap so browsers don't suppress rapid multi-downloads
    await new Promise((r) => setTimeout(r, 380))
  }
}
