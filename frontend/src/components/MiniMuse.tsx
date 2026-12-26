import { useEffect, useRef, useState } from 'react'
import './MiniMuse.css'

type CharacterPosition = {
  left: number
  top: number
  rotation: number
}

type MiniMuseProps = {
  variant?: 'auth' | 'dashboard'
}

const CREATURE_LINES = [
  ['you got this!', 'tiny steps count ♡', 'keep that spark'],
  ['oooh, good idea!', 'tea & words?', 'write something bold'],
  ['hello, dreamer!', 'one line at a time', 'proud of you ✦'],
]

function randomPositions(): CharacterPosition[] {
  return [
    {
      left: 15 + Math.random() * 8,
      top: 25 + Math.random() * 12,
      rotation: -8 + Math.random() * 16,
    },
    {
      left: 43 + Math.random() * 8,
      top: 5 + Math.random() * 12,
      rotation: -5 + Math.random() * 10,
    },
    {
      left: 72 + Math.random() * 8,
      top: 28 + Math.random() * 10,
      rotation: -8 + Math.random() * 16,
    },
  ]
}

const DASHBOARD_POSITIONS: CharacterPosition[] = [
  { left: 6, top: 38, rotation: -6 },
  { left: 38, top: 24, rotation: 2 },
  { left: 72, top: 40, rotation: 7 },
]

function MiniMuse({ variant = 'auth' }: MiniMuseProps) {
  const [authPositions] = useState(randomPositions)
  const positions = variant === 'dashboard' ? DASHBOARD_POSITIONS : authPositions
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [bubbleLine, setBubbleLine] = useState('')
  const [bounceKey, setBounceKey] = useState(0)
  const timerRef = useRef<number | null>(null)
  const clickCountsRef = useRef([0, 0, 0])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const poke = (index: number) => {
    const lines = CREATURE_LINES[index]
    const count = clickCountsRef.current[index]++
    setActiveIndex(index)
    setBubbleLine(lines[count % lines.length])
    setBounceKey((k) => k + 1)

    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      setActiveIndex(null)
    }, 2400)
  }

  return (
    <div
      className={`mini-muse-area mini-muse-${variant}`}
      role="group"
      aria-label="Playful writing companions"
    >
      {/* Lavender companion */}
      <button
        type="button"
        className={`mini-creature lavender-creature ${activeIndex === 0 ? 'mini-bouncing' : ''}`}
        key={activeIndex === 0 ? `lav-${bounceKey}` : 'lav'}
        onClick={() => poke(0)}
        aria-label="Say hi to the lavender companion"
        style={{
          left: `${positions[0].left}%`,
          top: `${positions[0].top}%`,
          rotate: `${positions[0].rotation}deg`,
        }}
      >
        {activeIndex === 0 && (
          <span className="mini-bubble" role="status" aria-live="polite">
            {bubbleLine}
          </span>
        )}
        <div className="blob-body">
          <div className="blob-face">
            <span className="blob-eye left-eye" />
            <span className="blob-eye right-eye" />
            <span className="blob-mouth tiny-smile" />
          </div>
        </div>
      </button>

      {/* Pink companion */}
      <button
        type="button"
        className={`mini-creature pink-creature ${activeIndex === 1 ? 'mini-bouncing' : ''}`}
        key={activeIndex === 1 ? `pink-${bounceKey}` : 'pink'}
        onClick={() => poke(1)}
        aria-label="Say hi to the pink companion"
        style={{
          left: `${positions[1].left}%`,
          top: `${positions[1].top}%`,
          rotate: `${positions[1].rotation}deg`,
        }}
      >
        {activeIndex === 1 && (
          <span className="mini-bubble" role="status" aria-live="polite">
            {bubbleLine}
          </span>
        )}
        <span className="blob-arm left-arm" />
        <span className="blob-arm right-arm" />
        <div className="blob-body">
          <div className="blob-face">
            <span className="blob-blush left-blush" />
            <span className="blob-blush right-blush" />
            <span className="blob-eye left-eye" />
            <span className="blob-eye right-eye" />
            <span className="blob-mouth happy-mouth" />
          </div>
        </div>
        <span className="blob-foot left-foot" />
        <span className="blob-foot right-foot" />
      </button>

      {/* Yellow companion */}
      <button
        type="button"
        className={`mini-creature yellow-creature ${activeIndex === 2 ? 'mini-bouncing' : ''}`}
        key={activeIndex === 2 ? `yel-${bounceKey}` : 'yel'}
        onClick={() => poke(2)}
        aria-label="Say hi to the yellow companion"
        style={{
          left: `${positions[2].left}%`,
          top: `${positions[2].top}%`,
          rotate: `${positions[2].rotation}deg`,
        }}
      >
        {activeIndex === 2 && (
          <span className="mini-bubble" role="status" aria-live="polite">
            {bubbleLine}
          </span>
        )}
        <div className="blob-body">
          <div className="blob-face">
            <span className="blob-eye left-eye" />
            <span className="blob-eye right-eye" />
            <span className="blob-mouth happy-mouth" />
          </div>
        </div>
      </button>
    </div>
  )
}

export default MiniMuse
