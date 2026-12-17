type Particle = {
  id: number;
  kind: 'heart' | 'hy';
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
  tone: 'crimson' | 'gold' | 'rose';
  mobileHidden?: boolean;
};

const particles: Particle[] = [
  { id: 1, kind: 'heart', left: '4%', size: 15, duration: '11s', delay: '-2s', sway: '22px', opacity: 0.48, tone: 'crimson' },
  { id: 2, kind: 'hy', left: '10%', size: 18, duration: '14s', delay: '-7s', sway: '-18px', opacity: 0.42, tone: 'gold', mobileHidden: true },
  { id: 3, kind: 'heart', left: '17%', size: 13, duration: '10s', delay: '-4s', sway: '16px', opacity: 0.4, tone: 'rose' },
  { id: 4, kind: 'hy', left: '24%', size: 20, duration: '15s', delay: '-11s', sway: '-24px', opacity: 0.36, tone: 'crimson' },
  { id: 5, kind: 'heart', left: '31%', size: 16, duration: '12.5s', delay: '-1s', sway: '20px', opacity: 0.45, tone: 'rose', mobileHidden: true },
  { id: 6, kind: 'hy', left: '38%', size: 16, duration: '13.5s', delay: '-8.5s', sway: '-15px', opacity: 0.42, tone: 'gold' },
  { id: 7, kind: 'heart', left: '45%', size: 14, duration: '11.5s', delay: '-5.5s', sway: '18px', opacity: 0.38, tone: 'crimson', mobileHidden: true },
  { id: 8, kind: 'hy', left: '53%', size: 19, duration: '16s', delay: '-3s', sway: '-22px', opacity: 0.35, tone: 'gold' },
  { id: 9, kind: 'heart', left: '60%', size: 16, duration: '10.5s', delay: '-9s', sway: '24px', opacity: 0.48, tone: 'crimson' },
  { id: 10, kind: 'hy', left: '67%', size: 17, duration: '13s', delay: '-6s', sway: '-16px', opacity: 0.4, tone: 'crimson', mobileHidden: true },
  { id: 11, kind: 'heart', left: '74%', size: 14, duration: '12s', delay: '-10s', sway: '15px', opacity: 0.44, tone: 'rose' },
  { id: 12, kind: 'hy', left: '81%', size: 20, duration: '14.5s', delay: '-2.5s', sway: '-20px', opacity: 0.42, tone: 'gold' },
  { id: 13, kind: 'heart', left: '88%', size: 15, duration: '11s', delay: '-6.5s', sway: '19px', opacity: 0.46, tone: 'crimson', mobileHidden: true },
  { id: 14, kind: 'hy', left: '94%', size: 17, duration: '13.5s', delay: '-12s', sway: '-14px', opacity: 0.38, tone: 'gold' },
  { id: 15, kind: 'heart', left: '21%', size: 12, duration: '12.5s', delay: '-8s', sway: '14px', opacity: 0.36, tone: 'rose', mobileHidden: true },
  { id: 16, kind: 'hy', left: '49%', size: 15, duration: '14s', delay: '-13s', sway: '-18px', opacity: 0.36, tone: 'crimson', mobileHidden: true },
  { id: 17, kind: 'heart', left: '71%', size: 13, duration: '11.5s', delay: '-3.5s', sway: '20px', opacity: 0.4, tone: 'rose', mobileHidden: true },
  { id: 18, kind: 'hy', left: '85%', size: 16, duration: '15.5s', delay: '-9.5s', sway: '-16px', opacity: 0.35, tone: 'crimson', mobileHidden: true },
];

export default function FallingBlessings() {
  return (
    <div className="falling-blessings" aria-hidden="true">
      {particles.map((item) => (
        <span
          key={item.id}
          className={`falling-blessings__item falling-blessings__item--${item.tone}${
            item.mobileHidden ? ' falling-blessings__item--desktop-only' : ''
          }`}
          style={{
            left: item.left,
            fontSize: `${item.size}px`,
            animationDuration: item.duration,
            animationDelay: item.delay,
            ['--fall-sway' as string]: item.sway,
            ['--fall-opacity' as string]: item.opacity,
          }}
        >
          {item.kind === 'heart' ? (
            <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : (
            <span className="falling-blessings__hy">囍</span>
          )}
        </span>
      ))}
    </div>
  );
}
