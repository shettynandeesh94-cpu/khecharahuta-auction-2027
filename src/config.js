export const TOURNAMENT = {
  blessing: '॥ಶ್ರೀ ಮಹಾಗಣಪತಿ ಖೇಚರಾಹುತ ಪ್ರಸನ್ನ॥',
  organizer: 'ಬಿಲ್ಲಾಡಿ ಫ್ರೆಂಡ್ಸ್ ಬಿಲ್ಲಾಡಿ',
  organizerEn: 'Billadi Friends Billadi',
  title: 'ಖೇಚರಾಹುತ ಟ್ರೋಫಿ',
  titleEn: 'Khecharahuta Trophy',
  year: '2027',
  auctionDate: '11-01-2027 • ಸಂಜೆ 5:00',
  auctionDateEn: '11-01-2027 • 5:00 PM',
  matchDate: '16-01-2027 • ಸಂಜೆ 8:30',
  matchDateEn: '16-01-2027 • 8:30 PM',
  venue: 'ಹಿರಿಯ ಪ್ರಾಥಮಿಕ ಶಾಲೆ, ಜಾನುವಾರುಕಟ್ಟೆ',
  venueEn: 'Higher Primary School, Januvarukatte',
  entryFee: 100,
}

export const POSITIONS = [
  { value: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', labelEn: 'Attacker (Spiker)', short: 'ಅಟ್ಯಾಕರ್', shortEn: 'Attacker' },
  { value: 'ಸೆಟ್ಟರ್', labelEn: 'Setter', short: 'ಸೆಟ್ಟರ್', shortEn: 'Setter' },
  { value: 'ಲಿಬೆರೊ (ಡಿಫೆಂಡರ್)', labelEn: 'Libero (Defender)', short: 'ಲಿಬೆರೊ', shortEn: 'Libero' },
  { value: 'ಆಲ್-ರೌಂಡರ್', labelEn: 'All-Rounder', short: 'ಆಲ್-ರೌಂಡರ್', shortEn: 'All-Rounder' },
]

export function getPositionLabel(value, lang) {
  const f = POSITIONS.find((p) => p.value === value)
  if (!f) return value || '-'
  return lang === 'en' ? f.labelEn : f.value
}

export const TEAM_COLORS = [
  { id: 'amber', hex: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)', border: '#fbbf24' },
  { id: 'blue', hex: '#3b82f6', bg: 'rgba(59, 130, 246, 0.18)', border: '#60a5fa' },
  { id: 'emerald', hex: '#10b981', bg: 'rgba(16, 185, 129, 0.16)', border: '#34d399' },
  { id: 'rose', hex: '#f43f5e', bg: 'rgba(244, 63, 94, 0.16)', border: '#fb7185' },
  { id: 'violet', hex: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.18)', border: '#a78bfa' },
  { id: 'cyan', hex: '#06b6d4', bg: 'rgba(6, 182, 212, 0.16)', border: '#22d3ee' },
  { id: 'orange', hex: '#f97316', bg: 'rgba(249, 115, 22, 0.16)', border: '#fb923c' },
  { id: 'lime', hex: '#84cc16', bg: 'rgba(132, 204, 22, 0.16)', border: '#a3e635' },
]

export const DEFAULT_TEAMS = [
  { id: 'team-1', name: 'ಬಿಲ್ಲಾಡಿ ವಾರಿಯರ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 1', color: '#f59e0b', purse: 10000, maxPlayers: 8 },
  { id: 'team-2', name: 'ಜಾನುವಾರುಕಟ್ಟೆ ಸ್ಟ್ರೈಕರ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 2', color: '#3b82f6', purse: 10000, maxPlayers: 8 },
  { id: 'team-3', name: 'ಖೇಚರಾಹುತ ಕಿಂಗ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 3', color: '#10b981', purse: 10000, maxPlayers: 8 },
  { id: 'team-4', name: 'ಫ್ರೆಂಡ್ಸ್ ಸ್ಪೈಕರ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 4', color: '#f43f5e', purse: 10000, maxPlayers: 8 },
  { id: 'team-5', name: 'ರಾಯಲ್ ಚಾಲೆಂಜರ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 5', color: '#8b5cf6', purse: 10000, maxPlayers: 8 },
  { id: 'team-6', name: 'ಸೂಪರ್ ಸ್ಮ್ಯಾಶರ್ಸ್', owner: 'ತಂಡದ ಮಾಲೀಕರು 6', color: '#06b6d4', purse: 10000, maxPlayers: 8 },
]

export const SAMPLE_PLAYERS = [
  { id: 'demo-1', reg_code: 'KT27-001', full_name: 'ರೋಹನ್ ಶೆಟ್ಟಿ', village: 'ಬಿಲ್ಲಾಡಿ', age: 24, position: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-2', reg_code: 'KT27-002', full_name: 'ಕಿರಣ್ ಪೂಜಾರಿ', village: 'ಜಾನುವಾರುಕಟ್ಟೆ', age: 22, position: 'ಸೆಟ್ಟರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-3', reg_code: 'KT27-003', full_name: 'ಸಂದೀಪ್ ಆಚಾರ್ಯ', village: 'ಬಿಲ್ಲಾಡಿ', age: 26, position: 'ಆಲ್-ರೌಂಡರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-4', reg_code: 'KT27-004', full_name: 'ನಿಖಿಲ್ ನಾಯಕ್', village: 'ಶೇಡಿಗುಂಡಿ', age: 21, position: 'ಲಿಬೆರೊ (ಡಿಫೆಂಡರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-5', reg_code: 'KT27-005', full_name: 'ಪ್ರವೀಣ್ ಭಟ್', village: 'ಬಿಲ್ಲಾಡಿ', age: 25, position: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-6', reg_code: 'KT27-006', full_name: 'ರಾಕೇಶ್ ಕುಮಾರ್', village: 'ಜಾನುವಾರುಕಟ್ಟೆ', age: 23, position: 'ಆಲ್-ರೌಂಡರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-7', reg_code: 'KT27-007', full_name: 'ದರ್ಶನ್ ಶೆಟ್ಟಿ', village: 'ಬಿಲ್ಲಾಡಿ', age: 20, position: 'ಸೆಟ್ಟರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-8', reg_code: 'KT27-008', full_name: 'ಅಮಿತ್ ದೇವಾಡಿಗ', village: 'ಕೊಳ್ನಾಡು', age: 27, position: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-9', reg_code: 'KT27-009', full_name: 'ಸುಮಂತ್ ಮೊಗವೀರ', village: 'ಬಿಲ್ಲಾಡಿ', age: 22, position: 'ಲಿಬೆರೊ (ಡಿಫೆಂಡರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-10', reg_code: 'KT27-010', full_name: 'ವಿನಯ್ ಹೆಗ್ಡೆ', village: 'ಜಾನುವಾರುಕಟ್ಟೆ', age: 24, position: 'ಆಲ್-ರೌಂಡರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-11', reg_code: 'KT27-011', full_name: 'ಹರ್ಷಿತ್ ಪೂಜಾರಿ', village: 'ಬಿಲ್ಲಾಡಿ', age: 19, position: 'ಅಟ್ಯಾಕರ್ (ಸ್ಪೈಕರ್)', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
  { id: 'demo-12', reg_code: 'KT27-012', full_name: 'ಮಹೇಶ್ ಶೆಟ್ಟಿ', village: 'ಶೇಡಿಗುಂಡಿ', age: 28, position: 'ಸೆಟ್ಟರ್', category: 'ಬಿಲ್ಲಾಡಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ವ್ಯಾಪ್ತಿ', photo_url: '' },
]
