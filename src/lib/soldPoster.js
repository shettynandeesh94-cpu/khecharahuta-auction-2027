import { getPositionLabel } from '../config'

/**
 * 1080x1080 Instagram / WhatsApp Status "SOLD!" Poster PNG Generator
 * Blast every big signing live to your WhatsApp group during the auction!
 */
export async function downloadSoldPosterPNG({ player, team, amount, tournament, lang = 'kn' }) {
  const isEn = lang === 'en'
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1080
  const ctx = canvas.getContext('2d')

  const accent = team?.color || '#f59e0b'

  // Dramatic stadium radial background tinted with winning team color
  const bg = ctx.createRadialGradient(540, 340, 80, 540, 540, 820)
  bg.addColorStop(0, accent + '66')
  bg.addColorStop(0.45, '#0b225e')
  bg.addColorStop(1, '#020718')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1080, 1080)

  // Outer metallic gold borders
  const gold = ctx.createLinearGradient(0, 0, 1080, 0)
  gold.addColorStop(0, '#b45309')
  gold.addColorStop(0.5, '#fef08a')
  gold.addColorStop(1, '#b45309')
  ctx.fillStyle = gold
  ctx.fillRect(0, 0, 1080, 16)
  ctx.fillRect(0, 1064, 1080, 16)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)'
  ctx.lineWidth = 3.5
  ctx.strokeRect(34, 38, 1012, 1004)

  await document.fonts.ready
  ctx.textAlign = 'center'

  // Header
  ctx.fillStyle = '#fde68a'
  ctx.font = '700 28px "Noto Sans Kannada", sans-serif'
  ctx.fillText(
    `${isEn ? tournament.organizerEn : tournament.organizer}  •  ${
      isEn ? tournament.titleEn : tournament.title
    } ${tournament.year}`,
    540,
    98
  )

  // SOLD Stamp Banner
  ctx.fillStyle = '#10b981'
  ctx.beginPath()
  ctx.roundRect(270, 126, 540, 78, 39)
  ctx.fill()
  ctx.fillStyle = '#022c22'
  ctx.font = '900 44px "Baloo Tamma 2", system-ui, sans-serif'
  ctx.fillText(isEn ? 'SOLD! • OFFICIAL SIGNING' : 'ಮಾರಾಟವಾಗಿದೆ! • OFFICIAL', 540, 180)

  // Big square-rounded player portrait
  const ps = 390
  const px = (1080 - ps) / 2
  const py = 236
  ctx.save()
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.roundRect(px - 8, py - 8, ps + 16, ps + 16, 42)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(px, py, ps, ps, 36)
  ctx.clip()
  ctx.fillStyle = '#0e245c'
  ctx.fillRect(px, py, ps, ps)

  if (player.photo_url) {
    try {
      const img = await new Promise((res, rej) => {
        const im = new Image()
        im.crossOrigin = 'anonymous'
        im.onload = () => res(im)
        im.onerror = rej
        im.src = player.photo_url
      })
      const aspect = img.width / img.height
      let dw = ps
      let dh = ps
      if (aspect > 1) dw = dh * aspect
      else dh = dw / aspect
      ctx.drawImage(img, px + (ps - dw) / 2, py + (ps - dh) / 2, dw, dh)
    } catch {
      ctx.fillStyle = '#facc15'
      ctx.font = '800 160px "Noto Sans Kannada", sans-serif'
      ctx.fillText((player.full_name || 'P').charAt(0), 540, py + 250)
    }
  } else {
    ctx.fillStyle = '#facc15'
    ctx.font = '800 160px "Noto Sans Kannada", sans-serif'
    ctx.fillText((player.full_name || 'P').charAt(0), 540, py + 250)
  }
  ctx.restore()

  // Reg code pill
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.roundRect(410, py + ps - 26, 260, 52, 16)
  ctx.fill()
  ctx.fillStyle = '#04102b'
  ctx.font = '900 28px system-ui, sans-serif'
  ctx.fillText(player.reg_code || '', 540, py + ps + 10)

  // Player Name & Position
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 66px "Baloo Tamma 2", "Noto Sans Kannada", sans-serif'
  ctx.fillText(player.full_name, 540, 728)

  ctx.fillStyle = '#bfdbfe'
  ctx.font = '700 30px "Noto Sans Kannada", sans-serif'
  ctx.fillText(`${getPositionLabel(player.position, lang)}  •  ${player.village || ''}`, 540, 774)

  // Winning team + Amount box
  ctx.fillStyle = 'rgba(4, 14, 41, 0.88)'
  ctx.strokeStyle = accent
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(110, 814, 860, 178, 30)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#cbd5e1'
  ctx.font = '700 24px "Noto Sans Kannada", sans-serif'
  ctx.fillText(isEn ? 'WINNING TEAM' : 'ಗೆದ್ದ ತಂಡ', 540, 858)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 46px "Baloo Tamma 2", "Noto Sans Kannada", sans-serif'
  ctx.fillText(team?.name || 'Team', 540, 916)

  ctx.fillStyle = '#facc15'
  ctx.font = '900 54px "Baloo Tamma 2", system-ui, sans-serif'
  ctx.fillText(`₹${Number(amount || 0).toLocaleString('en-IN')}`, 540, 972)

  // Footer
  ctx.fillStyle = '#94a3b8'
  ctx.font = '600 20px "Noto Sans Kannada", sans-serif'
  ctx.fillText(isEn ? tournament.venueEn : tournament.venue, 540, 1034)

  const link = document.createElement('a')
  link.download = `${player.reg_code || 'player'}-SOLD.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
