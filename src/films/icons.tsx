import { useId, type ComponentProps } from 'react'

type IconProps = ComponentProps<'svg'>

// Every icon is a set of filled shapes on a grid of 24. None of them has an outline.
function Icon({ children, ...props }: IconProps) {
  return (
    <svg aria-hidden="true" className="icon" fill="currentColor" viewBox="0 0 24 24" {...props}>
      {children}
    </svg>
  )
}

export function EnvelopeIcon() {
  return (
    <Icon>
      <path d="M5 4.5h14a3 3 0 0 1 2.7 1.7L13 12.3a1.8 1.8 0 0 1-2 0L2.3 6.2A3 3 0 0 1 5 4.5Z" />
      <path d="M2 8.7l7.8 5.5a3.8 3.8 0 0 0 4.4 0L22 8.7v7.8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" />
    </Icon>
  )
}

export function InboxIcon() {
  return (
    <Icon>
      <path d="M6.6 3.5h10.8a2.5 2.5 0 0 1 2.3 1.6L22 11.2h-4.7a1.5 1.5 0 0 0-1.4.9 4.2 4.2 0 0 1-7.8 0 1.5 1.5 0 0 0-1.4-.9H2l2.3-6.1a2.5 2.5 0 0 1 2.3-1.6Z" />
      <path d="M2 13.4h4.2a6.5 6.5 0 0 0 11.6 0H22v4.1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" />
    </Icon>
  )
}

export function FormIcon() {
  return (
    <Icon>
      <path
        d="M5.5 2.5h13a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3Zm1.7 4.2a1.2 1.2 0 0 0 0 2.4h9.6a1.2 1.2 0 0 0 0-2.4Zm0 4.9a1.2 1.2 0 0 0 0 2.4h9.6a1.2 1.2 0 0 0 0-2.4Zm6.4 4.5a1.2 1.2 0 0 0 0 2.4h3.2a1.2 1.2 0 0 0 0-2.4Z"
        fillRule="evenodd"
      />
    </Icon>
  )
}

export function PhoneIcon() {
  return (
    <Icon>
      <path
        d="M1.9 10.1C1.9 6.6 6.2 4.6 12 4.6s10.1 2 10.1 5.5v1.7a1.9 1.9 0 0 1-2.2 1.9l-3-.5a1.9 1.9 0 0 1-1.6-1.9V9.5a14 14 0 0 0-6.6 0v1.8a1.9 1.9 0 0 1-1.6 1.9l-3 .5a1.9 1.9 0 0 1-2.2-1.9Z"
        transform="rotate(-135 12 12)"
      />
    </Icon>
  )
}

export function ReceiptIcon() {
  return (
    <Icon>
      <path
        d="M6.5 2h11A2.5 2.5 0 0 1 20 4.5v16.4a.8.8 0 0 1-1.3.6l-1.9-1.5-2.2 1.7a1 1 0 0 1-1.2 0L12 20.5l-1.4 1.2a1 1 0 0 1-1.2 0L7.2 20l-1.9 1.5a.8.8 0 0 1-1.3-.6V4.5A2.5 2.5 0 0 1 6.5 2Zm1.7 4.7a1.2 1.2 0 0 0 0 2.4h7.6a1.2 1.2 0 0 0 0-2.4Zm0 5a1.2 1.2 0 0 0 0 2.4h4.3a1.2 1.2 0 0 0 0-2.4Z"
        fillRule="evenodd"
      />
    </Icon>
  )
}

export function ReturnIcon() {
  return (
    <Icon>
      <path d="M9.8 3.4v3.1h4.7a7 7 0 0 1 0 14H7.6a1.9 1.9 0 0 1 0-3.8h6.9a3.2 3.2 0 0 0 0-6.4H9.8v3.1a1.1 1.1 0 0 1-1.9.8L2.5 9.2a1.1 1.1 0 0 1 0-1.6l5.4-5a1.1 1.1 0 0 1 1.9.8Z" />
    </Icon>
  )
}

export function PageIcon() {
  return (
    <Icon>
      <path
        d="M6.5 2h6.3v4.8a2.7 2.7 0 0 0 2.7 2.7H20v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Zm1.8 10.3a1.2 1.2 0 0 0 0 2.4h7.4a1.2 1.2 0 0 0 0-2.4Zm0 4.3a1.2 1.2 0 0 0 0 2.4h4.3a1.2 1.2 0 0 0 0-2.4Z"
        fillRule="evenodd"
      />
      <path d="M14.8 2.4 19.6 7.4h-3.7a1.1 1.1 0 0 1-1.1-1.1Z" />
    </Icon>
  )
}

export function PersonIcon() {
  return (
    <Icon>
      <circle cx="12" cy="7.4" r="4.9" />
      <path d="M12 14c5.2 0 8.8 2.5 8.8 5.8 0 1.2-.9 1.9-2.1 1.9H5.3c-1.2 0-2.1-.7-2.1-1.9C3.2 16.5 6.8 14 12 14Z" />
    </Icon>
  )
}

export function WrenchIcon() {
  return (
    <Icon>
      <path d="M15.6 2.3a6.3 6.3 0 0 1 2.3.2l-3.3 3.3.5 3.1 3.1.5 3.3-3.3a6.3 6.3 0 0 1-8.3 7.7l-6.7 6.9a2.7 2.7 0 0 1-3.9-3.9l6.9-6.7a6.3 6.3 0 0 1 6.1-7.8Z" />
    </Icon>
  )
}

export function BagIcon() {
  return (
    <Icon>
      <path
        d="M12 1.8a4.7 4.7 0 0 1 4.7 4.7v.6h1.7a2 2 0 0 1 2 1.8l1 10.7a2.4 2.4 0 0 1-2.4 2.6H5a2.4 2.4 0 0 1-2.4-2.6l1-10.7a2 2 0 0 1 2-1.8h1.7v-.6A4.7 4.7 0 0 1 12 1.8Zm0 2.5a2.2 2.2 0 0 0-2.2 2.2v.6h4.4v-.6A2.2 2.2 0 0 0 12 4.3Z"
        fillRule="evenodd"
      />
    </Icon>
  )
}

export function BoxIcon() {
  return (
    <Icon>
      <path d="M11.1 1.9a2 2 0 0 1 1.8 0l8 3.9-3.6 1.8-8.7-4.3Z" />
      <path d="M6.6 4.2l8.6 4.3L12 10.1 3.1 5.8Z" />
      <path d="M2.2 7.7l8.8 4.3v10.1l-7.7-3.8a2 2 0 0 1-1.1-1.8Z" />
      <path d="M21.8 7.7v8.8a2 2 0 0 1-1.1 1.8L13 22.1V12Z" />
    </Icon>
  )
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="M9.7 19.1a2 2 0 0 1-1.4-.6l-4.4-4.4a2 2 0 0 1 2.8-2.8l3 3L17.3 6.7a2 2 0 0 1 2.8 2.8l-9 9a2 2 0 0 1-1.4.6Z" />
    </Icon>
  )
}

export function PauseIcon() {
  return (
    <Icon>
      <rect height="17" rx="2" width="5.6" x="4.6" y="3.5" />
      <rect height="17" rx="2" width="5.6" x="13.8" y="3.5" />
    </Icon>
  )
}

export function PlayIcon() {
  return (
    <Icon>
      <path d="M6 5.1a2.2 2.2 0 0 1 3.3-1.9l11.5 6.9a2.2 2.2 0 0 1 0 3.8L9.3 20.8A2.2 2.2 0 0 1 6 18.9Z" />
    </Icon>
  )
}

// A lock with volume. The body stays in place, and the stylesheet lifts the shackle.
export function Padlock() {
  const id = useId()

  return (
    <svg aria-hidden="true" className="film-lock" viewBox="0 0 64 74">
      <linearGradient id={`${id}steel`} x2="1" y2="0">
        <stop className="film-lock__dark" offset="0" />
        <stop className="film-lock__shine" offset="0.2" />
        <stop className="film-lock__dark" offset="0.55" />
        <stop className="film-lock__shine" offset="0.85" />
        <stop className="film-lock__dark" offset="1" />
      </linearGradient>
      <linearGradient id={`${id}enamel`} x2="0.25" y2="1">
        <stop className="film-lock__light" offset="0" />
        <stop className="film-lock__body" offset="0.45" />
        <stop className="film-lock__low" offset="1" />
      </linearGradient>
      <path
        className="film-lock__shackle"
        d="M14 23a18 18 0 0 1 36 0v11h-8.5V23a9.5 9.5 0 0 0-19 0v24H14Z"
        fill={`url(#${id}steel)`}
      />
      <rect fill={`url(#${id}enamel)`} height="42" rx="11" width="56" x="4" y="31" />
      <path
        className="film-lock__hole"
        d="M32 43a5.5 5.5 0 0 1 2.9 10.2V59a2.9 2.9 0 0 1-5.8 0v-5.8A5.5 5.5 0 0 1 32 43Z"
      />
    </svg>
  )
}

export function PointerIcon() {
  return (
    <Icon className="icon film-pointer__arrow" viewBox="0 0 28 34">
      <path d="M3.5 3.3A2 2 0 0 1 6.9 2l18.2 17a2 2 0 0 1-1.2 3.4l-6.7.6 3.7 7.7a2.2 2.2 0 0 1-1 2.9l-1.7.8a2.2 2.2 0 0 1-2.9-1l-3.7-7.8-4.6 4.5A2 2 0 0 1 3.5 28.7Z" />
    </Icon>
  )
}
