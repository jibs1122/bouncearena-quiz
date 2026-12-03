/**
 * Diagrams for the trampoline weight limits post. Labels and captions are draft
 * text until the post goes through copydesk.
 */

const TEAL = '#247f7a';
const INK = '#0a0a0a';
const MUTED = '#5c6463';
const TEST = '#4b5554';
const FAIL = '#b42318';

function Figure({ caption, wide, children }: { caption: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <figure className={`not-prose mx-auto my-8 ${wide ? 'max-w-[720px]' : 'max-w-[560px]'}`}>
      <div className="rounded-2xl border border-black/[0.08] bg-white px-2 py-4 sm:p-6">{children}</div>
      <figcaption className="mt-2 text-center text-xs leading-relaxed text-black/50">{caption}</figcaption>
    </figure>
  );
}

/** One loaded trampoline in the AS 4989:2015 static load test, drawn to scale vertically. */
function StaticTestPanel({
  frameM,
  sagM,
  pass,
  id,
}: {
  frameM: number;
  sagM: number;
  pass: boolean;
  id: string;
}) {
  const scale = 170; // px per metre, vertical only
  const matY = 62;
  const groundY = matY + frameM * scale;
  const sagY = matY + sagM * scale;
  const drop = sagY - matY;
  const limitY = matY + frameM * 0.8 * scale;
  const left = 84;
  const right = 292;
  const mid = (left + right) / 2;
  const disc = 12; // half width of the load disc
  const dimX = 322;
  const gapM = frameM - sagM;
  const matColour = pass ? TEAL : FAIL;
  const m = (value: number) => `${value.toFixed(2)} m`;

  const tick = (y: number) => <line x1={dimX - 6} y1={y} x2={dimX + 6} y2={y} stroke={MUTED} strokeWidth={1.5} />;

  return (
    <svg
      viewBox={`0 0 420 ${groundY + 20}`}
      role="img"
      aria-label={`A 750 kg load pressed onto the centre of a mat on a ${frameM} m high frame. The mat sags ${m(sagM)} and leaves a ${m(gapM)} gap to the ground. ${
        pass ? 'Both are inside the limits, so it passes.' : 'The sag goes past 80% of the frame height, so it fails.'
      }`}
      className="h-auto w-full"
      style={{ fontFamily: 'inherit' }}
    >
      <defs>
        <marker id={`${id}-head`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill={TEST} />
        </marker>
      </defs>

      {/* Ground */}
      <line x1={left - 30} y1={groundY} x2={right + 20} y2={groundY} stroke={INK} strokeWidth={2} />
      {Array.from({ length: 14 }, (_, i) => (
        <line
          key={i}
          x1={left - 22 + i * 18}
          y1={groundY + 1}
          x2={left - 30 + i * 18}
          y2={groundY + 9}
          stroke={INK}
          strokeOpacity={0.25}
          strokeWidth={1.5}
        />
      ))}

      {/* Frame */}
      {[left, right].map((x) => (
        <g key={x}>
          <line x1={x} y1={matY} x2={x} y2={groundY} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <rect x={x - 8} y={matY - 5} width={16} height={10} rx={3} fill={INK} />
        </g>
      ))}

      {/* Frame height */}
      <line x1={50} y1={matY} x2={50} y2={groundY} stroke={MUTED} strokeWidth={1.5} />
      <line x1={44} y1={matY} x2={56} y2={matY} stroke={MUTED} strokeWidth={1.5} />
      <line x1={44} y1={groundY} x2={56} y2={groundY} stroke={MUTED} strokeWidth={1.5} />
      <line x1={56} y1={matY} x2={left - 10} y2={matY} stroke={MUTED} strokeOpacity={0.5} strokeDasharray="2 3" />
      <text x={40} y={(matY + groundY) / 2 - 4} textAnchor="end" fontSize={14} fill={MUTED}>
        Frame
      </text>
      <text x={40} y={(matY + groundY) / 2 + 13} textAnchor="end" fontSize={15} fontWeight={600} fill={INK}>
        {frameM} m
      </text>

      {/* Mat at rest */}
      <line x1={left} y1={matY} x2={right} y2={matY} stroke={MUTED} strokeWidth={1.5} strokeDasharray="5 5" />

      {/* 80% line */}
      <line x1={left - 6} y1={limitY} x2={right + 6} y2={limitY} stroke={INK} strokeWidth={1.5} strokeDasharray="7 4" />
      <text x={left + 8} y={limitY - 6} fontSize={13} fontWeight={600} fill={INK}>
        80% line
      </text>

      {/* Mat under load: a cone, steepest next to the load */}
      <path
        d={`M${left} ${matY} C${left + 40} ${matY + drop * 0.18} ${mid - disc - 14} ${sagY - drop * 0.4} ${mid - disc} ${sagY} L${mid + disc} ${sagY} C${mid + disc + 14} ${sagY - drop * 0.4} ${right - 40} ${matY + drop * 0.18} ${right} ${matY}`}
        fill="none"
        stroke={matColour}
        strokeWidth={3}
      />

      {/* Load: a disc at the centre of the mat, pressed down */}
      <rect x={mid - disc} y={sagY - 7} width={disc * 2} height={7} rx={2} fill={TEST} />
      <line x1={mid} y1={24} x2={mid} y2={sagY - 9} stroke={TEST} strokeWidth={4} markerEnd={`url(#${id}-head)`} />
      <text x={mid} y={16} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
        750 kg
      </text>

      {/* Sag and gap, measured at the lowest point of the mat */}
      <line x1={mid + disc + 4} y1={sagY} x2={dimX + 6} y2={sagY} stroke={MUTED} strokeOpacity={0.6} strokeDasharray="2 3" />
      <line x1={right + 8} y1={matY} x2={dimX + 6} y2={matY} stroke={MUTED} strokeOpacity={0.6} strokeDasharray="2 3" />
      <line x1={dimX} y1={matY} x2={dimX} y2={groundY} stroke={MUTED} strokeWidth={1.5} />
      {tick(matY)}
      {tick(sagY)}
      {tick(groundY)}
      <text x={dimX + 10} y={(matY + sagY) / 2 - 3} fontSize={14} fill={MUTED}>
        Sag
      </text>
      <text x={dimX + 10} y={(matY + sagY) / 2 + 14} fontSize={15} fontWeight={600} fill={INK}>
        {m(sagM)}
      </text>
      {groundY - sagY >= 36 ? (
        <>
          <text x={dimX + 10} y={(sagY + groundY) / 2 - 3} fontSize={14} fill={MUTED}>
            Gap
          </text>
          <text x={dimX + 10} y={(sagY + groundY) / 2 + 14} fontSize={15} fontWeight={600} fill={INK}>
            {m(gapM)}
          </text>
        </>
      ) : (
        <text x={dimX + 10} y={(sagY + groundY) / 2 + 5} fontSize={14} fill={INK}>
          <tspan fill={MUTED}>Gap </tspan>
          <tspan fontWeight={600}>{m(gapM)}</tspan>
        </text>
      )}
    </svg>
  );
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden className="font-bold" style={{ color: ok ? TEAL : FAIL }}>
        {ok ? '✓' : '✕'}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** The AS 4989:2015 static load test: one trampoline that passes and one that fails. */
export function StaticLoadTestDiagram() {
  const frameM = 0.9;
  const limitM = frameM * 0.8;
  const cases = [
    { id: 'wd-pass', pass: true, sagM: 0.6 },
    { id: 'wd-fail', pass: false, sagM: 0.78 },
  ];

  return (
    <Figure
      wide
      caption="Based on the AS 4989:2015 static load test as described in Sports Engineering (2021). Example frame 0.9 m high, rated 150 kg. Heights are to scale; widths are not."
    >
      <p className="mx-auto mb-4 max-w-md px-2 text-center text-sm leading-relaxed text-black/70">
        <strong className="font-semibold text-black">Test load: 5 × the rated weight.</strong> For a 150 kg rating, 750 kg is
        pressed onto the centre of the mat for 10 minutes. Then two things are measured.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        {cases.map(({ id, pass, sagM }) => {
          const gapM = frameM - sagM;
          return (
            <div key={id}>
              <p className="mb-1 text-center text-sm font-bold" style={{ color: pass ? TEAL : FAIL }}>
                {pass ? '✓ Passes' : '✕ Fails'}
              </p>
              <StaticTestPanel id={id} frameM={frameM} sagM={sagM} pass={pass} />
              <ul className="mt-2 space-y-1 px-2 text-[13px] leading-snug text-black/70">
                <Check ok={sagM <= limitM}>
                  Sag {sagM.toFixed(2)} m. Limit is {limitM.toFixed(2)} m, 80% of the frame height.
                </Check>
                <Check ok={gapM >= 0.1}>Gap {gapM.toFixed(2)} m. Must be at least 0.1 m.</Check>
              </ul>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}
