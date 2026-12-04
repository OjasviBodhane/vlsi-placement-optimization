import type { ReactNode } from 'react'

export function GateShape({ type }: { type: string }): ReactNode {
  if (type === 'NOT') {
    return (
      <>
        <path d="M 0 0 L 0 64 L 65 32 Z" fill="#183b59" stroke="#55b7e8" strokeWidth="2" />
        <circle cx="72" cy="32" r="7" fill="#101e2d" stroke="#55b7e8" strokeWidth="2" />
      </>
    )
  }

  if (type === 'AND' || type === 'NAND') {
    return (
      <>
        <path
          d="M 0 0 H 42 A 32 32 0 0 1 42 64 H 0 Z"
          fill="#183b59"
          stroke="#55b7e8"
          strokeWidth="2"
        />
        {type === 'NAND' && (
          <circle cx="82" cy="32" r="6" fill="#101e2d" stroke="#55b7e8" strokeWidth="2" />
        )}
      </>
    )
  }

  if (type === 'OR' || type === 'NOR') {
    return (
      <>
        <path
          d="M 0 0 Q 28 32 0 64 Q 48 64 90 32 Q 48 0 0 0 Z"
          fill="#183b59"
          stroke="#55b7e8"
          strokeWidth="2"
        />
        {type === 'NOR' && (
          <circle cx="94" cy="32" r="6" fill="#101e2d" stroke="#55b7e8" strokeWidth="2" />
        )}
      </>
    )
  }

  if (type !== 'XOR' && type !== 'XNOR') {
    return (
      <rect
        x="0"
        y="0"
        width="90"
        height="64"
        rx="5"
        fill="#183b59"
        stroke="#55b7e8"
        strokeWidth="2"
      />
    )
  }

  return (
    <>
      <path
        d="M 8 0 Q 36 32 8 64 Q 56 64 90 32 Q 56 0 8 0 Z"
        fill="#183b59"
        stroke="#55b7e8"
        strokeWidth="2"
      />
      <path
        d="M 0 0 Q 28 32 0 64"
        fill="none"
        stroke="#55b7e8"
        strokeWidth="2"
      />
      {type === 'XNOR' && (
        <circle cx="94" cy="32" r="6" fill="#101e2d" stroke="#55b7e8" strokeWidth="2" />
      )}
    </>
  )
}
