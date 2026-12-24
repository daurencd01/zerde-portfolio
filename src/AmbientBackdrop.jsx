export default function AmbientBackdrop({ variant = 'hero' }) {
  if (variant === 'dark') {
    return (
      <div className="ambient-backdrop ambient-dark" aria-hidden="true">
        <div className="ambient-orb ambient-orb-dark-1" />
        <div className="ambient-orb ambient-orb-dark-2" />
        <svg className="ambient-svg ambient-svg-dark" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" fill="none">
          <g className="mg-drift-a" opacity="0.2">
            <polygon points="180,90 245,52 310,90 310,165 245,202 180,165" stroke="#8fd1b4" strokeWidth="1.2" />
            <polygon points="198,100 245,73 292,100 292,155 245,182 198,155" stroke="#8fd1b4" strokeWidth="0.7" strokeDasharray="5 5" />
          </g>
          <g className="mg-orbit-cw" style={{ transformOrigin: '1220px 210px' }} opacity="0.22">
            <ellipse cx="1220" cy="210" rx="165" ry="62" stroke="#8fd1b4" strokeWidth="1" transform="rotate(-18 1220 210)" />
            <circle cx="1372" cy="162" r="4.5" fill="#d9a362" />
          </g>
          <g className="mg-orbit-ccw" style={{ transformOrigin: '1220px 210px' }} opacity="0.16">
            <ellipse cx="1220" cy="210" rx="140" ry="50" stroke="#d9a362" strokeWidth="0.9" transform="rotate(34 1220 210)" />
            <circle cx="1104" cy="136" r="3.5" fill="#8fd1b4" />
          </g>
          <path
            className="mg-wave"
            d="M-80,310 C180,250 380,370 680,305 C980,240 1220,360 1520,295"
            stroke="#8fd1b4"
            strokeWidth="0.9"
            opacity="0.16"
          />
        </svg>
      </div>
    )
  }

  return (
    <div className="ambient-backdrop ambient-hero" aria-hidden="true">
      <div className="ambient-orb ambient-orb-hero-1" />
      <div className="ambient-orb ambient-orb-hero-2" />

      <svg className="ambient-svg ambient-svg-hero" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" fill="none">
        {/* Aromatic benzene double-ring motif */}
        <g className="mg-drift-a" opacity="0.14">
          <polygon points="96,170 156,135 216,170 216,240 156,275 96,240" stroke="#1b6e4e" strokeWidth="1.25" />
          <circle cx="156" cy="205" r="38" stroke="#1b6e4e" strokeWidth="0.9" strokeDasharray="6 6" />
          <polygon points="216,240 276,205 336,240 336,310 276,345 216,310" stroke="#1b6e4e" strokeWidth="0.95" />
          <line x1="276" y1="205" x2="276" y2="152" stroke="#b26038" strokeWidth="1" />
          <circle cx="276" cy="146" r="4" fill="#b26038" />
        </g>

        {/* Molecular orbital assembly behind right/center stage */}
        <g className="mg-orbit-cw" style={{ transformOrigin: '1080px 390px' }} opacity="0.15">
          <ellipse cx="1080" cy="390" rx="285" ry="104" stroke="#1b6e4e" strokeWidth="1.1" transform="rotate(-22 1080 390)" />
          <circle cx="1340" cy="285" r="5" fill="#1b6e4e" />
        </g>
        <g className="mg-orbit-ccw" style={{ transformOrigin: '1080px 390px' }} opacity="0.14">
          <ellipse cx="1080" cy="390" rx="255" ry="88" stroke="#b26038" strokeWidth="0.95" transform="rotate(28 1080 390)" />
          <circle cx="855" cy="272" r="4.5" fill="#b26038" />
        </g>

        {/* Secondary floating hex cell outline near bottom-left */}
        <g className="mg-drift-b" opacity="0.12">
          <polygon points="480,620 532,590 584,620 584,680 532,710 480,680" stroke="#1b6e4e" strokeWidth="1.1" />
          <circle cx="532" cy="650" r="14" stroke="#b26038" strokeWidth="0.9" />
          <circle cx="510" cy="634" r="3" fill="#1b6e4e" />
          <circle cx="556" cy="662" r="3" fill="#1b6e4e" />
        </g>

        {/* Flowing double-helix inspired ribbons */}
        <path
          className="mg-wave"
          d="M-80,660 C180,585 420,735 720,650 C1020,565 1260,720 1520,635"
          stroke="#1b6e4e"
          strokeWidth="1"
          opacity="0.1"
        />
        <path
          className="mg-wave-slow"
          d="M-80,690 C220,750 480,590 760,670 C1040,750 1280,590 1520,660"
          stroke="#b26038"
          strokeWidth="0.85"
          strokeDasharray="6 8"
          opacity="0.1"
        />
      </svg>
    </div>
  )
}
