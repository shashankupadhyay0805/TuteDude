export const AVATARS = [
  {
    id: 0,
    name: 'Sunny',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#60a5fa"/><stop offset="1" stop-color="#34d399"/></linearGradient></defs><circle cx="64" cy="64" r="62" fill="#dbeafe"/><circle cx="64" cy="64" r="52" fill="url(#g)" opacity=".18"/><circle cx="64" cy="58" r="28" fill="#fde68a"/><circle cx="53" cy="55" r="4" fill="#111827"/><circle cx="75" cy="55" r="4" fill="#111827"/><path d="M52 70c6 10 18 10 24 0" stroke="#111827" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M36 44c8-10 20-16 28-16s20 6 28 16" stroke="#f97316" stroke-width="10" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 1,
    name: 'Cherry',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" fill="#fee2e2"/><circle cx="64" cy="62" r="30" fill="#fde68a"/><circle cx="52" cy="58" r="4" fill="#111827"/><circle cx="76" cy="58" r="4" fill="#111827"/><path d="M54 78c8 6 16 6 24 0" stroke="#111827" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M36 54c6-18 18-28 28-28s22 10 28 28" fill="#ef4444" opacity=".85"/><path d="M48 40c10-10 22-12 32 0" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>`,
  },
  {
    id: 2,
    name: 'Ocean',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" fill="#cffafe"/><circle cx="64" cy="60" r="30" fill="#fde68a"/><circle cx="52" cy="58" r="4" fill="#111827"/><circle cx="76" cy="58" r="4" fill="#111827"/><path d="M52 76c6 8 18 8 24 0" stroke="#111827" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M32 52c6-18 20-30 32-30s26 12 32 30" fill="#0284c7" opacity=".85"/><path d="M40 48c8-10 40-10 48 0" stroke="#e0f2fe" stroke-width="8" stroke-linecap="round" opacity=".75"/></svg>`,
  },
  {
    id: 3,
    name: 'Mint',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" fill="#dcfce7"/><circle cx="64" cy="62" r="30" fill="#fde68a"/><circle cx="52" cy="58" r="4" fill="#111827"/><circle cx="76" cy="58" r="4" fill="#111827"/><path d="M50 78c8 10 20 10 28 0" stroke="#111827" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M34 54c8-20 20-28 30-28s22 8 30 28" fill="#10b981" opacity=".85"/><path d="M44 44c6-10 34-10 40 0" stroke="#bbf7d0" stroke-width="8" stroke-linecap="round" opacity=".8"/></svg>`,
  },
  {
    id: 4,
    name: 'Grape',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" fill="#ede9fe"/><circle cx="64" cy="62" r="30" fill="#fde68a"/><circle cx="52" cy="58" r="4" fill="#111827"/><circle cx="76" cy="58" r="4" fill="#111827"/><path d="M52 78c7 7 17 7 24 0" stroke="#111827" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M32 54c6-18 20-30 32-30s26 12 32 30" fill="#8b5cf6" opacity=".85"/><path d="M46 42c8-10 28-10 36 0" stroke="#ddd6fe" stroke-width="8" stroke-linecap="round" opacity=".8"/></svg>`,
  },
]

export function getAvatar(avatarId) {
  const n = Number(avatarId)
  return AVATARS.find((a) => a.id === n) ?? AVATARS[0]
}

