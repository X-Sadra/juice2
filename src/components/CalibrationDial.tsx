import { useMemo } from 'react';

interface CalibrationDialProps {
  progress: number;
  pointer: { x: number; y: number };
}

const PERSIAN_DEGREES = [
  '۰۰°',
  '۳۰°',
  '۶۰°',
  '۹۰°',
  '۱۲۰°',
  '۱۵۰°',
  '۱۸۰°',
  '۲۱۰°',
  '۲۴۰°',
  '۲۷۰°',
  '۳۰۰°',
  '۳۳۰°',
];

export default function CalibrationDial({ progress, pointer }: CalibrationDialProps) {
  const ticks = useMemo(() => {
    const items: {
      angle: number;
      isMajor: boolean;
      isMedium: boolean;
      label?: string;
    }[] = [];
    for (let i = 0; i < 120; i++) {
      const angle = i * 3;
      const isMajor = i % 10 === 0;
      const isMedium = !isMajor && i % 5 === 0;
      const label = isMajor ? PERSIAN_DEGREES[i / 10] : undefined;
      items.push({ angle, isMajor, isMedium, label });
    }
    return items;
  }, []);

  // Dial fades smoothly as orange liquid rises to cover the hero
  const opacity = Math.max(0, 1 - Math.max(0, (progress - 0.38) / 0.28));
  const rotation = progress * 115 + pointer.x * 5;
  const scale = 1 + progress * 0.14;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden pt-40 sm:pt-44"
      style={{ opacity }}
      aria-hidden="true"
    >
      <div
        className="relative flex items-center justify-center w-[min(82vw,500px)] h-[min(82vw,500px)] sm:w-[min(58vh,530px)] sm:h-[min(58vh,530px)] will-change-transform"
        style={{
          transform: `translate3d(${pointer.x * -10}px, ${pointer.y * -10}px, 0) scale(${scale}) rotate(${rotation}deg)`,
        }}
      >
        <svg
          viewBox="0 0 600 600"
          className="w-full h-full overflow-visible select-none"
        >
          {/* Outer hairline ring */}
          <circle
            cx="300"
            cy="300"
            r="272"
            fill="none"
            stroke="rgba(209, 250, 229, 0.14)"
            strokeWidth="1"
          />

          {/* Secondary inner calibration ring */}
          <circle
            cx="300"
            cy="300"
            r="224"
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1"
            strokeDasharray="4 8"
          />

          {/* Subtle core glow halo ring */}
          <circle
            cx="300"
            cy="300"
            r="168"
            fill="none"
            stroke="rgba(255, 107, 0, 0.16)"
            strokeWidth="1"
          />

          {/* Cardinal crosshairs */}
          <g stroke="rgba(255, 255, 255, 0.07)" strokeWidth="1">
            <line x1="300" y1="18" x2="300" y2="54" />
            <line x1="300" y1="546" x2="300" y2="582" />
            <line x1="18" y1="300" x2="54" y2="300" />
            <line x1="546" y1="300" x2="582" y2="300" />
          </g>

          {/* Radial degree ticks and Persian degree markers */}
          {ticks.map((t, idx) => {
            const rad = ((t.angle - 90) * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);

            const rOuter = 272;
            const rInner = t.isMajor ? 248 : t.isMedium ? 256 : 263;
            const x1 = 300 + cos * rInner;
            const y1 = 300 + sin * rInner;
            const x2 = 300 + cos * rOuter;
            const y2 = 300 + sin * rOuter;

            const isOrangeAccent = t.angle % 90 === 0;

            return (
              <g key={idx}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isOrangeAccent
                      ? 'rgba(255, 123, 28, 0.85)'
                      : t.isMajor
                        ? 'rgba(236, 253, 245, 0.44)'
                        : t.isMedium
                          ? 'rgba(236, 253, 245, 0.24)'
                          : 'rgba(236, 253, 245, 0.13)'
                  }
                  strokeWidth={isOrangeAccent ? 2 : t.isMajor ? 1.5 : 1}
                  strokeLinecap="round"
                />

                {t.label && (
                  <text
                    x={300 + cos * 288}
                    y={300 + sin * 288}
                    fill={
                      isOrangeAccent
                        ? 'rgba(255, 169, 77, 0.85)'
                        : 'rgba(209, 250, 229, 0.42)'
                    }
                    fontSize="11"
                    fontWeight={isOrangeAccent ? '700' : '500'}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${t.angle}, ${300 + cos * 288}, ${300 + sin * 288})`}
                    style={{ fontFamily: 'Vazirmatn, sans-serif' }}
                  >
                    {t.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
