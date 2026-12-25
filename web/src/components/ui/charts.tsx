import { useId, useRef, useState } from 'react';

export interface Point {
  label: string;
  value: number;
}

const W = 600;

/** Courbe d'un pourcentage (0-100) dans le temps, avec lecture au survol ou au clavier. */
export function PercentLineChart({ points, title, height = 200 }: { points: Point[]; title: string; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const hintId = useId();
  if (points.length === 0) {
    return (
      <p style={{ height }} className="flex items-center justify-center text-sm text-on-surface-variant">
        Aucune mesure sur cette période
      </p>
    );
  }
  const pad = 8;
  const x = (i: number) => (points.length === 1 ? W / 2 : pad + (i / (points.length - 1)) * (W - 2 * pad));
  const y = (v: number) => pad + (1 - v / 100) * (height - 2 * pad);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  const shown = active === null ? points.length - 1 : Math.min(active, points.length - 1);
  const select = (clientX: number) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const ratio = ((clientX - rect.left) / rect.width) * W;
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(((ratio - pad) / (W - 2 * pad)) * (points.length - 1)))));
  };

  return (
    <figure className="flex flex-col gap-2">
      <figcaption id={hintId} aria-live="polite" className="text-xs text-on-surface-variant tabular-nums">
        <span className="font-semibold text-on-surface text-sm">{Math.round(points[shown].value)} %</span> · {points[shown].label}
      </figcaption>
      <div className="flex gap-2">
        <div aria-hidden style={{ height }} className="flex flex-col justify-between text-[11px] text-on-surface-variant tabular-nums text-right">
          <span>100</span><span>50</span><span>0</span>
        </div>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${height}`}
          preserveAspectRatio="none"
          style={{ height }}
          className="flex-1 min-w-0 touch-pan-y"
          role="img"
          tabIndex={0}
          aria-label={title}
          aria-describedby={hintId}
          onPointerMove={(e) => select(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onKeyDown={(e) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (step) setActive(Math.max(0, Math.min(points.length - 1, shown + step)));
          }}
          onBlur={() => setActive(null)}
        >
          {[0, 50, 100].map((v) => (
            <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} className="stroke-outline-variant" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} className="fill-smart-accent/12" />
          <path d={line} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-smart-accent" vectorEffect="non-scaling-stroke" />
          {active !== null && (
            <line x1={x(shown)} x2={x(shown)} y1={0} y2={height} className="stroke-on-surface-variant" vectorEffect="non-scaling-stroke" />
          )}
          {/* Trait de longueur nulle a bouts ronds : reste un disque malgre l'etirement. */}
          <path d={`M${x(shown)},${y(points[shown].value)}h0`} strokeWidth={10} strokeLinecap="round" className="stroke-smart-accent" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div aria-hidden className="flex justify-between pl-8 text-[11px] text-on-surface-variant">
        <span>{points[0].label}</span>
        {points.length > 1 && <span>{points[points.length - 1].label}</span>}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((p, i) => <tr key={i}><th scope="row">{p.label}</th><td>{Math.round(p.value)} %</td></tr>)}
        </tbody>
      </table>
    </figure>
  );
}
