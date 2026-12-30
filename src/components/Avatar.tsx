import type { Bot } from '../types'

export function Avatar({
  bot,
  size = 50,
  className = '',
}: {
  bot: Bot
  size?: number
  className?: string
}) {
  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        background: bot.avatarBg,
        fontSize: Math.round(size * 0.44),
      }}
      aria-hidden="true"
    >
      <span>{bot.avatarGlyph}</span>
    </div>
  )
}
