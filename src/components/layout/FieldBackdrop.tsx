import type { CSSProperties } from "react";

/** Jaringan IoT: hub gateway + node sensor heksagonal, paket data mengalir di jalurnya. */
const HUB = { x: 1268, y: 742 };
const NODE_IOT = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return { x: Math.round(HUB.x + Math.cos(a) * 92), y: Math.round(HUB.y + Math.sin(a) * 92) };
});

/**
 * Latar dekoratif: cahaya ambient yang bernapas, kontur topografi, batas petak lahan,
 * jaringan sensor IoT dengan paket data, dan penanda koordinat grid. Hanya hiasan.
 */
export function FieldBackdrop() {
  return (
    <>
      <div className="ambient anim-breathe z-0" aria-hidden />
      <svg
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1440 900"
      aria-hidden
    >
      <defs>
        <radialGradient id="fb-fade" cx="0.82" cy="0.12" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="fb-mask">
          <rect width="1440" height="900" fill="url(#fb-fade)" />
        </mask>
      </defs>

      {/* Kontur topografi */}
      <g mask="url(#fb-mask)" fill="none" stroke="#16834A" strokeOpacity="0.1">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M ${820 - i * 40} ${120 - i * 6} C ${980 - i * 20} ${20 - i * 30}, ${1300 + i * 25} ${40 - i * 10}, ${1360 + i * 30} ${190 + i * 22} S ${1180 + i * 10} ${420 + i * 38}, ${980 - i * 30} ${330 + i * 30} S ${760 - i * 45} ${220 + i * 10}, ${820 - i * 40} ${120 - i * 6} Z`}
          />
        ))}
      </g>

      {/* Petak lahan */}
      <g fill="none" stroke="#16834A" strokeOpacity="0.08">
        <path d="M-20 700 L 260 640 L 330 760 L 40 860 Z" />
        <path d="M260 640 L 520 600 L 600 720 L 330 760 Z" />
        <path d="M40 860 L 330 760 L 380 900" />
        <path d="M330 760 L 600 720 L 640 900" />
      </g>
      <path d="M260 640 L 520 600 L 600 720 L 330 760 Z" fill="#A3E635" fillOpacity="0.07" />

      {/* Jalur data & node sensor (aliran beranimasi halus) */}
      <g stroke="#20B66A" strokeOpacity="0.25" fill="none" strokeWidth="1.2" strokeDasharray="4 8">
        <path d="M1440 620 H 1260 L 1220 580 H 1100" className="anim-flow" />
        <path d="M1440 660 H 1300 L 1270 690 H 1160" className="anim-flow" />
      </g>

      {/* Jaringan IoT heksagonal: hub di tengah, node sensor di sekeliling */}
      <g fill="none" stroke="#16834A" strokeOpacity="0.16" strokeWidth="1.4">
        {NODE_IOT.map((n, i) => {
          const b = NODE_IOT[(i + 1) % NODE_IOT.length];
          return (
            <g key={i}>
              <path d={`M${HUB.x} ${HUB.y} L${n.x} ${n.y}`} />
              <path d={`M${n.x} ${n.y} L${b.x} ${b.y}`} strokeOpacity="0.1" />
            </g>
          );
        })}
      </g>
      <g fill="none" stroke="#20B66A" strokeWidth="3" strokeOpacity="0.7">
        {NODE_IOT.map((n, i) => (
          <path
            key={i}
            d={`M${n.x} ${n.y} L${HUB.x} ${HUB.y}`}
            pathLength={100}
            className="anim-paket"
            style={{ "--d": `${i * 650}ms`, "--durasi": "3.9s" } as CSSProperties}
          />
        ))}
      </g>
      {NODE_IOT.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="7" fill="#20B66A" fillOpacity="0.18" className="anim-ping" style={{ "--d": `${i * 430}ms` } as CSSProperties} />
          <circle cx={n.x} cy={n.y} r="7" fill="#F5F8F5" stroke="#16834A" strokeOpacity="0.35" strokeWidth="1.6" />
        </g>
      ))}
      <circle cx={HUB.x} cy={HUB.y} r="26" fill="#E8F5EC" stroke="#16834A" strokeOpacity="0.3" strokeWidth="2" />
      <g fill="none" stroke="#16834A" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round">
        <path d={`M${HUB.x - 11} ${HUB.y - 2} a 15 15 0 0 1 22 0`} />
        <path d={`M${HUB.x - 6} ${HUB.y + 3} a 8 8 0 0 1 12 0`} />
      </g>
      <circle cx={HUB.x} cy={HUB.y + 8} r="2.2" fill="#16834A" fillOpacity="0.5" />
      <g fill="#20B66A" fillOpacity="0.45">
        <circle cx="1100" cy="580" r="3" />
        <circle cx="1160" cy="690" r="3" />
        <circle cx="260" cy="640" r="2.5" />
        <circle cx="600" cy="720" r="2.5" />
      </g>

      {/* Penanda koordinat grid */}
      <g fill="#718078" fillOpacity="0.45" fontSize="10" fontFamily="ui-monospace, monospace" letterSpacing="1">
        {[
          [300, 132, "A2"],
          [1188, 352, "C7"],
          [176, 528, "B1"],
          [968, 792, "E5"],
        ].map(([x, y, t]) => (
          <g key={String(t)}>
            <path d={`M ${Number(x) - 6} ${y} h 12 M ${x} ${Number(y) - 6} v 12`} stroke="#16834A" strokeOpacity="0.3" />
            <text x={Number(x) + 9} y={Number(y) - 6}>
              {t}
            </text>
          </g>
        ))}
      </g>
      </svg>
    </>
  );
}
