import JSZip from 'jszip'

const CANONICAL_POSITIONS = [
  { canonical: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', re: /attacker|spiker|ಅಟ್ಯಾಕರ್|ಸ್ಪೈಕರ್|smash|hitter/i },
  { canonical: 'ಸೆಟ್ಟರ್', re: /setter|ಸೆಟ್ಟರ್|passer|playmaker/i },
  { canonical: 'ಲಿಬೆರೊ (ಡಿಫೆಂಡರ್)', re: /libero|defender|defence|defense|ಲಿಬೆರೊ|ಡಿಫೆಂಡರ್/i },
  { canonical: 'ಆಲ್-ರೌಂಡರ್', re: /all[\s-]*rounder|allround|ಆಲ್[\s-]*ರೌಂಡರ್/i },
]

const SKIP_TITLE_RE =
  /player auction deck|welcome|thank you|tournament rules|special notice|bidding rules|contact|schedule|prizes|ಆಟಗಾರರ ಬಿಡ್ಡಿಂಗ್ \(ಹರಾಜು\)|ವಿಶೇಷ ಸೂಚನೆ/i

function extractParagraphsFromSlideXml(xmlText) {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlText, 'application/xml')
  const paragraphs = []
  const pNodes = Array.from(doc.getElementsByTagNameNS('*', 'p'))

  for (const p of pNodes) {
    const tNodes = Array.from(p.getElementsByTagNameNS('*', 't'))
    const line = tNodes
      .map((n) => n.textContent || '')
      .join('')
      .replace(/\s+/g, ' ')
      .trim()
    if (line) paragraphs.push(line)
  }
  return paragraphs
}

function detectMime(path) {
  const lower = path.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  return 'image/jpeg'
}

async function getSlideLargestImageDataUrl(zip, slideNumber) {
  const relsPath = `ppt/slides/_rels/slide${slideNumber}.xml.rels`
  const relsFile = zip.file(relsPath)
  if (!relsFile) return ''

  const relsXml = await relsFile.async('text')
  const parser = new DOMParser()
  const doc = parser.parseFromString(relsXml, 'application/xml')
  const rels = Array.from(doc.getElementsByTagName('Relationship'))

  const mediaPaths = []
  for (const rel of rels) {
    const type = rel.getAttribute('Type') || ''
    const target = rel.getAttribute('Target') || ''
    if (type.includes('/image') || /\.(png|jpe?g|webp|gif)$/i.test(target)) {
      const normalized = target
        .replace(/^\.\.\//, 'ppt/')
        .replace(/^\/+/, '')
      if (zip.file(normalized)) {
        mediaPaths.push(normalized)
      }
    }
  }

  if (mediaPaths.length === 0) return ''

  // Pick the largest image file on that slide (skips tiny logos/icons!)
  let bestPath = ''
  let bestSize = 0
  let bestBytes = null

  for (const path of mediaPaths) {
    const file = zip.file(path)
    if (!file) continue
    const bytes = await file.async('uint8array')
    if (bytes.byteLength > bestSize) {
      bestSize = bytes.byteLength
      bestPath = path
      bestBytes = bytes
    }
  }

  if (!bestBytes) return ''

  // Convert bytes to data URL cleanly
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bestBytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bestBytes.subarray(i, i + chunkSize))
  }
  const base64 = btoa(binary)
  return `data:${detectMime(bestPath)};base64,${base64}`
}

function parseSlideTextToPlayer(lines, slideNumber, fallbackIndex) {
  const joined = lines.join(' | ')
  const cleanLines = lines
    .map((l) => l.trim())
    .filter((l) => l && !/^[-_•*:=]+$/.test(l))

  // Detect reg code (e.g. KT27-001, BT27-004, #12)
  let regCode = ''
  const codeMatch = joined.match(/\b([A-Z]{2,4}\d{0,4}-\d{1,4})\b/i)
  if (codeMatch) {
    regCode = codeMatch[1].toUpperCase()
  }

  // Detect playing position
  let position = 'ಆಲ್-ರೌಂಡರ್'
  let positionLine = ''
  for (const line of cleanLines) {
    for (const pos of CANONICAL_POSITIONS) {
      if (pos.re.test(line)) {
        position = pos.canonical
        positionLine = line
        break
      }
    }
    if (positionLine) break
  }

  // Detect age
  let age = ''
  let ageLine = ''
  const ageLabeled = joined.match(/(?:age|ವಯಸ್ಸು|yrs?|years?)[\s:.-]*([1-6]\d)/i)
  if (ageLabeled) {
    age = ageLabeled[1]
  } else {
    for (const line of cleanLines) {
      const standalone = line.match(/^([1-6]\d)(?:\s*(?:yrs?|years?|ವರ್ಷ))?$/i)
      if (standalone) {
        age = standalone[1]
        ageLine = line
        break
      }
    }
  }

  // Detect labeled name / village
  let fullName = ''
  let village = ''

  for (const line of cleanLines) {
    const nm = line.match(/^(?:name|player|player name|ಹೆಸರು|ಆಟಗಾರರ ಹೆಸರು)\s*[:.-]\s*(.+)$/i)
    if (nm && !fullName) fullName = nm[1].trim()

    const vm = line.match(/^(?:village|place|from|ward|ಊರು|ಸ್ಥಳ)\s*[:.-]\s*(.+)$/i)
    if (vm && !village) village = vm[1].trim()
  }

  // Candidate lines for unlabeled name & village
  const noiseRe =
    /^(?:kt\d*-?\d+|billadi friends|khecharahuta|volleyball|trophy|2027|2026|slide\s*#?\d+|auction|bidding|team\s*\/\s*bid|age|ವಯಸ್ಸು|category|ವಿಭಾಗ|entry fee|bidding date|match date|\d+\s*\/\s*\d+)$/i

  const remaining = cleanLines.filter((l) => {
    if (l === positionLine || l === ageLine) return false
    if (regCode && l.toUpperCase() === regCode) return false
    if (noiseRe.test(l)) return false
    if (/^(?:name|player|village|place|from|ward|age|ಹೆಸರು|ಊರು|ವಯಸ್ಸು)\s*[:.-]/i.test(l)) return false
    if (/ಬಿಲ್ಲಾಡಿ ಫ್ರೆಂಡ್ಸ್|ಖೇಚರಾಹುತ ಟ್ರೋಫಿ|ಗ್ರಾಮ ಪಂಚಾಯತ್|ಬಿಡ್ ಮೊತ್ತ|ಬಾಕಿ/.test(l)) return false
    if (l.length < 2) return false
    return true
  })

  if (!fullName && remaining.length > 0) {
    fullName = remaining[0]
  }
  if (!village && remaining.length > 1) {
    village = remaining[1].replace(/\s*[•|]\s*(?:age|ವಯಸ್ಸು).*$/i, '').trim()
  }

  return {
    id: `pptx-${slideNumber}-${Date.now()}-${fallbackIndex}`,
    slideNumber,
    reg_code: regCode || `KT27-${String(fallbackIndex + 1).padStart(3, '0')}`,
    full_name: fullName || `Player ${fallbackIndex + 1}`,
    position,
    village: village || '',
    age: age || '',
    category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ',
    isImageOnly: cleanLines.length === 0,
    isPossibleCover: cleanLines.length > 0 && SKIP_TITLE_RE.test(joined),
  }
}

/**
 * PowerPoint (.pptx) ಫೈಲ್ ಅನ್ನು ವಿಶ್ಲೇಷಿಸಿ ಪ್ರತಿಯೊಂದು ಸ್ಲೈಡ್‌ನ
 * ಫೋಟೋ, ಹೆಸರು, ಆಟದ ಸ್ಥಾನ, ಊರು, ವಯಸ್ಸು ಹೊರತೆಗೆಯುತ್ತದೆ!
 */
export async function parsePlayersFromPptx(file) {
  if (!file) throw new Error('Please choose a .pptx PowerPoint file.')
  if (!file.name.toLowerCase().endsWith('.pptx')) {
    throw new Error('Only .pptx PowerPoint files are supported. (If you have .ppt, save as .pptx in PowerPoint first.)')
  }

  const buffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(buffer)

  // Find all slideN.xml files sorted numerically
  const slideEntries = Object.keys(zip.files)
    .map((name) => {
      const m = name.match(/^ppt\/slides\/slide(\d+)\.xml$/)
      return m ? { name, num: parseInt(m[1], 10) } : null
    })
    .filter(Boolean)
    .sort((a, b) => a.num - b.num)

  if (slideEntries.length === 0) {
    throw new Error('No slides found inside this PowerPoint file.')
  }

  const extracted = []
  let idx = 0

  for (const entry of slideEntries) {
    const xmlText = await zip.file(entry.name).async('text')
    const lines = extractParagraphsFromSlideXml(xmlText)
    const photoUrl = await getSlideLargestImageDataUrl(zip, entry.num)

    // Skip completely blank slides
    if (lines.length === 0 && !photoUrl) continue

    const parsed = parseSlideTextToPlayer(lines, entry.num, idx)

    // Auto-skip obvious title/cover slide on slide 1 if there are multiple slides
    if (entry.num === 1 && slideEntries.length > 1 && parsed.isPossibleCover) {
      continue
    }

    extracted.push({
      ...parsed,
      photo_url: photoUrl,
    })
    idx++
  }

  if (extracted.length === 0) {
    throw new Error('Could not find any player slides inside this PowerPoint file.')
  }

  return extracted
}
