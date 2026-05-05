export default function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="phone-stage">
      <div className="phone-outer">

        {/* Screen content layer (beige bg, z-index 1, behind PNG) */}
        <div className="phone-screen">
          {/* Status bar — time left of notch, icons right; PNG notch overlays center */}
          <div className="phone-statusbar">
            <span>9:41</span>
            <div className="phone-statusbar-icons">
              <svg className="phone-cell-icon" viewBox="0 0 18 12" fill="currentColor" aria-hidden="true">
                <rect x="1" y="8.25" width="2.7" height="3.25" rx="0.65" />
                <rect x="5.35" y="6.35" width="2.7" height="5.15" rx="0.65" />
                <rect x="9.7" y="4.15" width="2.7" height="7.35" rx="0.65" />
                <rect x="14.05" y="1.45" width="2.7" height="10.05" rx="0.65" />
              </svg>
              <svg className="phone-wifi-icon" viewBox="0 0 16 12" fill="currentColor" aria-hidden="true">
                <path d="M8 1.6c2.84 0 5.55 1.05 7.62 2.95.34.31.34.84.02 1.16l-.93.94a.83.83 0 0 1-1.13.03A8.04 8.04 0 0 0 8 4.5a8.04 8.04 0 0 0-5.58 2.18.83.83 0 0 1-1.13-.03l-.93-.94a.81.81 0 0 1 .02-1.16A11.16 11.16 0 0 1 8 1.6Z" />
                <path d="M8 5.6c1.78 0 3.48.65 4.79 1.83.34.31.35.84.03 1.16l-.93.94a.83.83 0 0 1-1.13.04A4.4 4.4 0 0 0 8 8.45a4.4 4.4 0 0 0-2.76.92.83.83 0 0 1-1.13-.04l-.93-.94a.81.81 0 0 1 .03-1.16A7.16 7.16 0 0 1 8 5.6Z" />
                <path d="M8 9.2c.7 0 1.36.26 1.86.72.36.32.37.87.03 1.21l-1.3 1.31a.83.83 0 0 1-1.18 0l-1.3-1.31a.82.82 0 0 1 .03-1.21C6.64 9.46 7.3 9.2 8 9.2Z" />
              </svg>
              <svg className="phone-battery-icon" viewBox="0 0 26 12" fill="currentColor" aria-hidden="true">
                <rect x="1.1" y="2.15" width="21" height="7.7" rx="2.25" />
                <rect x="23.15" y="4.35" width="1.75" height="3.3" rx="0.8" />
              </svg>
            </div>
          </div>

          <div className="phone-content">
            {children}
          </div>

          <div className="phone-home-indicator" />
        </div>

        {/* PNG device mockup — top layer, pointer-events:none */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/iphone.png"
          className="phone-mockup-img"
          alt=""
          aria-hidden="true"
          draggable="false"
        />

      </div>
    </div>
  )
}
