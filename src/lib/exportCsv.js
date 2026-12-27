import { getPositionLabel } from '../config'

export function exportAuctionResultsCSV(players, teams, results, lang = 'kn') {
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t.name]))
  const headers =
    lang === 'en'
      ? ['Reg Code', 'Player Name', 'Position', 'Village', 'Age', 'Auction Status', 'Winning Team', 'Sold Amount (₹)', 'Refund Due (₹)']
      : ['ನೋಂದಣಿ ಸಂಖ್ಯೆ', 'ಆಟಗಾರರ ಹೆಸರು', 'ಆಟದ ಸ್ಥಾನ', 'ಊರು', 'ವಯಸ್ಸು', 'ಹರಾಜು ಸ್ಥಿತಿ', 'ಗೆದ್ದ ತಂಡ', 'ಬಿಡ್ ಮೊತ್ತ (₹)', 'ಮರುಪಾವತಿ (₹)']

  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

  const rows = players.map((p) => {
    const r = results[p.id]
    const status = !r
      ? lang === 'en' ? 'Pending' : 'ಬಾಕಿ'
      : r.status === 'sold'
      ? lang === 'en' ? 'SOLD' : 'ಮಾರಾಟವಾಗಿದೆ'
      : lang === 'en' ? 'UNSOLD' : 'ಹರಾಜಾಗಲಿಲ್ಲ'
    return [
      p.reg_code,
      p.full_name,
      getPositionLabel(p.position, lang),
      p.village,
      p.age,
      status,
      r?.status === 'sold' ? teamMap[r.teamId] || '' : '',
      r?.status === 'sold' ? r.amount : '',
      r?.status === 'unsold' ? '100' : '',
    ]
      .map(esc)
      .join(',')
  })

  const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'khecharahuta-trophy-2027-auction-results.csv'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
