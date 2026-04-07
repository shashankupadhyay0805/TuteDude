import { getAvatar } from '../lib/avatarCatalog'

export default function Avatar({ userId, avatarId = 0, size = 48, online = true }) {
  const avatar = getAvatar(avatarId)

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div
        className="grid h-full w-full place-items-center overflow-hidden rounded-xl ring-1 ring-white/10"
        title={userId}
        dangerouslySetInnerHTML={{ __html: avatar.svg }}
      />
      <div
        className={[
          'absolute -bottom-1 -right-1 h-3 w-3 rounded-full ring-2 ring-[#060816]',
          online ? 'bg-emerald-400' : 'bg-gray-500',
        ].join(' ')}
      />
    </div>
  )
}

