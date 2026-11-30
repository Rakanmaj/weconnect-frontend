import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { BadgeCheck, CheckCircle2, Sparkles } from "lucide-react";

const statuses = [
  {
    id: "verified",
    label: "Developer Verified",
    icon: BadgeCheck,
    connector: "M107 81h44q15 0 25 12l26 37",
    anchor: [202, 130],
  },
  {
    id: "match",
    label: "Project Match",
    icon: Sparkles,
    connector: "M489 41h-30q-15 0-27 13l-32 50",
    anchor: [400, 104],
  },
  {
    id: "completed",
    label: "Project Completed",
    icon: CheckCircle2,
    connector: "M472 343h-40q-13 0-20-13l-28-49",
    anchor: [384, 281],
  },
];

const stars = [
  [47, 155, 2.2], [88, 126, 1.1], [98, 256, 1.3], [157, 37, 1.3],
  [171, 289, 2.2], [204, 64, 1.2], [242, 35, 1.6], [260, 318, 1.4],
  [316, 65, 2.4], [355, 332, 1.5], [409, 58, 1.5], [439, 287, 1.1],
  [484, 141, 1.4], [534, 113, 2.5], [551, 267, 1.5], [533, 294, 1.1],
];

const mainOrbit = "M59 181a241 72 0 1 1 482 0a241 72 0 1 1-482 0";
const secondOrbit = "M84 185a216 56 0 1 1 432 0a216 56 0 1 1-432 0";

function OrbitLines({ animated }) {
  return (
    <svg className="hero-orbit-lines" viewBox="0 0 600 420" aria-hidden="true">
      <defs>
        <linearGradient id="hero-orbit-gradient" x1="0" y1="0" x2="1" y2="0.7">
          <stop stopColor="#2866d4" stopOpacity="0.53" />
          <stop offset="0.52" stopColor="#699ae4" stopOpacity="0.24" />
          <stop offset="1" stopColor="#06a89f" stopOpacity="0.68" />
        </linearGradient>
        <radialGradient id="hero-orbit-spark">
          <stop stopColor="#19a8a3" stopOpacity="0.63" />
          <stop offset="1" stopColor="#39d8cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="hero-orbit-stars">
        {stars.map(([x, y, radius]) => (
          <circle key={x} cx={x} cy={y} r={radius} />
        ))}
      </g>
      <path d="M25 289Q298 202 575 289" stroke="#8cadce" strokeOpacity="0.26" fill="none" />
      <g transform="rotate(-14 300 181)">
        <path d={mainOrbit} stroke="url(#hero-orbit-gradient)" fill="none" strokeWidth="1.4" />
        {animated && (
          <g>
            <animateMotion path={mainOrbit} dur="12s" repeatCount="indefinite" />
            <circle r="13" fill="url(#hero-orbit-spark)" />
            <circle r="3.4" fill="#008e87" />
            <circle r="1.35" fill="#ebfffc" />
          </g>
        )}
      </g>
      <g transform="rotate(17 300 185)">
        <path d={secondOrbit} stroke="#628dcc" strokeOpacity="0.38" fill="none" strokeDasharray="2.7 5.4" />
        {animated && (
          <g>
            <animateMotion path={secondOrbit} dur="17s" begin="-5s" repeatCount="indefinite" />
            <circle r="7" fill="#2266f1" fillOpacity="0.12" />
            <circle r="2.7" fill="#2366e4" />
          </g>
        )}
      </g>
      {statuses.map(({ id, connector, anchor }) => (
        <g key={id} className={`hero-orbit-connection hero-orbit-connection--${id}`}>
          <path d={connector} fill="none" />
          <circle cx={anchor[0]} cy={anchor[1]} r="4" />
        </g>
      ))}
    </svg>
  );
}

export function HeroVisual() {
  const reducedMotion = useReducedMotion();
  const stage = useRef(null);
  const canvas = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    let released = false;
    let dispose;
    import("./create-orbital-mark.js")
      .then(({ mountOrbitalMark }) => {
        if (released || !stage.current || !canvas.current) return;
        dispose = mountOrbitalMark(canvas.current, stage.current, () => setReady(false));
        setReady(Boolean(dispose));
      })
      .catch(() => {
        if (!released) setReady(false);
      });

    return () => {
      released = true;
      dispose?.();
    };
  }, [reducedMotion]);

  const live = ready && !reducedMotion;

  return (
    <div ref={stage} className="hero-orbit" data-live={live ? "true" : undefined}>
      <div className="hero-orbit-atmosphere" aria-hidden="true" />
      <OrbitLines animated={!reducedMotion} />
      <div className="hero-orbit-shadow" aria-hidden="true" />
      <img className="hero-orbit-symbol" src="/brand/weconnect-symbol.svg" alt="" draggable={false} />
      <canvas ref={canvas} className="hero-orbit-canvas" aria-hidden="true" />
      <p className="hero-orbit-wordmark">WeConnect</p>
      {statuses.map(({ id, label, icon: Icon }) => (
        <div key={id} data-status={id} className="hero-orbit-status">
          <span className="hero-orbit-status-icon">
            <Icon size={15} aria-hidden="true" />
          </span>
          {label}
        </div>
      ))}
    </div>
  );
}
