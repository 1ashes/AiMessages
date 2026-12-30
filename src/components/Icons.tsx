import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M15.5 4.5 8 12l7.5 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M8.5 4.5 16 12l-7.5 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 4.5v15M4.5 12h15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function CameraIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M3.2 8.3c0-1.1.9-2 2-2h2.1l1.1-1.7c.2-.3.5-.5.9-.5h5.4c.4 0 .7.2.9.5l1.1 1.7h2.1c1.1 0 2 .9 2 2v9.1c0 1.1-.9 2-2 2H5.2c-1.1 0-2-.9-2-2V8.3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12.8" r="3.4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

export function MicIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.9" />
      <path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7v3.3M9 21h6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function VideoIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.6" y="6" width="13.2" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="m15.8 10.3 4.4-2.8c.6-.4 1.2.1 1.2.8v7.4c0 .7-.6 1.2-1.2.8l-4.4-2.8v-3.4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

export function InfoIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 10.8v5.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.6" r="1.15" fill="currentColor" />
    </svg>
  )
}

export function GearIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M10.2 2.8h3.6l.5 2.2c.5.2 1 .5 1.4.8l2.1-.8 1.8 3.1-1.6 1.6c.1.5.1 1 0 1.5l1.6 1.6-1.8 3.1-2.1-.8c-.4.3-.9.6-1.4.8l-.5 2.2h-3.6l-.5-2.2c-.5-.2-1-.5-1.4-.8l-2.1.8-1.8-3.1 1.6-1.6a5.6 5.6 0 0 1 0-1.5L4.4 8.1l1.8-3.1 2.1.8c.4-.3.9-.6 1.4-.8l.5-2.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.1" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="10.8" cy="10.8" r="6.4" stroke="currentColor" strokeWidth="2.1" />
      <path d="m15.6 15.6 4.4 4.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

export function ComposeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3.5" y="4.5" width="14" height="15" rx="2.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M13.5 15.5h4.8c1.2 0 2.2-1 2.2-2.2V7.3c0-1.5-1.2-2.8-2.7-2.8H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m8 13 6.5-6.5M12.6 6.2l2.2 2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function KeyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="8.5" cy="9" r="4.7" stroke="currentColor" strokeWidth="1.9" />
      <path d="m12 12.4 7.5 7.5M16.5 16l2-2M18.5 18l1.8-1.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.5 6.5h15M9 6.5V4.8c0-.7.6-1.3 1.3-1.3h3.4c.7 0 1.3.6 1.3 1.3v1.7M6.5 6.5l.9 12.2c.1.9.8 1.6 1.7 1.6h5.8c.9 0 1.6-.7 1.7-1.6l.9-12.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function XIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function StopIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor" />
    </svg>
  )
}

export function CopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="8" y="8" width="11.5" height="11.5" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15.5 8V6c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v7.5c0 1.1.9 2 2 2h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 2.5 13.8 9l6.7 1.8-6.7 1.8L12 19.3l-1.8-6.7L3.5 10.8 10.2 9 12 2.5Z" fill="currentColor" />
    </svg>
  )
}

export function MessagesAppIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" {...props}>
      <path
        d="M32 8C17.6 8 6 17.9 6 30.2c0 6.7 3.4 12.8 8.9 17.1-.5 4.1-2.4 7.3-4.6 9.5-.5.5-.1 1.3.6 1.2 5.6-.9 10.4-3.3 13.8-6 2.2.5 4.5.8 6.9.8 14.4 0 26-9.9 26-22.2S46.4 8 32 8Z"
        fill="#34C759"
      />
      <path d="M19 27h26M19 35h18" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}

export function BubbleTail({ side, color }: { side: 'in' | 'out'; color: string }) {
  return side === 'in' ? (
    <svg className="bubble-tail bubble-tail-in" viewBox="0 0 12 18" aria-hidden="true">
      <path d="M12 0C7.5 1 3.5 5.5 0.6 12.2c-.6 1.4.2 2.8 1.7 2.8H12V0Z" fill={color} />
    </svg>
  ) : (
    <svg className="bubble-tail bubble-tail-out" viewBox="0 0 12 18" aria-hidden="true">
      <path d="M0 0c4.5 1 8.5 5.5 11.4 12.2.6 1.4-.2 2.8-1.7 2.8H0V0Z" fill={color} />
    </svg>
  )
}

export function StatusBarIcons({ dark }: { dark: boolean }) {
  const color = dark ? '#fff' : '#000'
  return (
    <div className="status-icons" style={{ color }} aria-hidden="true">
      <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
        <rect x="0" y="8" width="3" height="4" rx="0.8" />
        <rect x="4.5" y="6" width="3" height="6" rx="0.8" />
        <rect x="9" y="3.5" width="3" height="8.5" rx="0.8" />
        <rect x="13.5" y="1" width="3" height="11" rx="0.8" />
      </svg>
      <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
        <path d="M1 4.2C4.8 1 11.2 1 15 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M3.6 6.9C6 4.9 10 4.9 12.4 6.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6.3 9.6c1-.8 2.4-.8 3.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <svg width="26" height="13" viewBox="0 0 26 13" fill="none">
        <rect x="0.7" y="0.9" width="21.5" height="11.2" rx="3.2" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" />
        <rect x="2.3" y="2.5" width="17.5" height="8" rx="1.9" fill="currentColor" />
        <path d="M23.6 4.4v4.2c1-.4 1.6-1.1 1.6-2.1s-.6-1.7-1.6-2.1Z" fill="currentColor" fillOpacity="0.5" />
      </svg>
    </div>
  )
}
