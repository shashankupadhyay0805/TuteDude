import { useMemo } from 'react'
import { AVATARS } from '../lib/avatarCatalog'

function AvatarThumb({ avatar, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(avatar.id)}
      className={[
        'group flex flex-col items-center gap-2 rounded-2xl p-2 ring-1 transition',
        selected
          ? 'bg-emerald-500/10 ring-emerald-400/30'
          : 'bg-white/5 ring-white/10 hover:bg-white/8',
      ].join(' ')}
    >
      <div
        className={[
          'grid h-16 w-16 place-items-center overflow-hidden rounded-2xl ring-1',
          selected ? 'ring-emerald-400/30' : 'ring-white/10',
        ].join(' ')}
        dangerouslySetInnerHTML={{ __html: avatar.svg }}
      />
      <div className={selected ? 'text-xs text-emerald-200' : 'text-xs text-gray-200'}>
        {avatar.name}
      </div>
    </button>
  )
}

export default function AvatarPicker({ open, selectedAvatarId, onClose, onSelect }) {
  const avatars = useMemo(() => AVATARS, [])
  if (!open) return null

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-black/60 p-4 backdrop-blur">
      <div className="w-full max-w-[520px] rounded-2xl border border-white/10 bg-[#070a18] p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-gray-100">Choose an avatar</div>
            <div className="text-xs text-gray-400">Pick one of the presets (saved locally).</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-2 text-xs text-gray-200 hover:bg-white/5"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {avatars.map((a) => (
            <AvatarThumb
              key={a.id}
              avatar={a}
              selected={a.id === selectedAvatarId}
              onSelect={(id) => onSelect(id)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

