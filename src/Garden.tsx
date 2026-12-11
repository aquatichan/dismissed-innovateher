// Decorative illustrations, drawn in code so they stay sharp and work offline.
// Hidden from assistive tech and from print.

export function TeddyBear({ size = 96, className = '' }: { size?: number; className?: string }) {
  return <svg className={'teddy ' + className} width={size} height={size * 140 / 120} viewBox="0 0 120 140" aria-hidden="true" focusable="false">
    <circle cx="33" cy="28" r="14" fill="#c98f62" /><circle cx="87" cy="28" r="14" fill="#c98f62" />
    <circle cx="33" cy="28" r="7.5" fill="#efc9a4" /><circle cx="87" cy="28" r="7.5" fill="#efc9a4" />
    <ellipse cx="60" cy="104" rx="31" ry="31" fill="#d9a172" />
    <ellipse cx="60" cy="108" rx="18" ry="20" fill="#f1d6b8" />
    <ellipse cx="29" cy="96" rx="10" ry="18" transform="rotate(28 29 96)" fill="#c98f62" />
    <ellipse cx="91" cy="96" rx="10" ry="18" transform="rotate(-28 91 96)" fill="#c98f62" />
    <ellipse cx="38" cy="128" rx="15" ry="10" fill="#c98f62" /><ellipse cx="82" cy="128" rx="15" ry="10" fill="#c98f62" />
    <ellipse cx="38" cy="129" rx="8" ry="5.5" fill="#efc9a4" /><ellipse cx="82" cy="129" rx="8" ry="5.5" fill="#efc9a4" />
    <circle cx="60" cy="50" r="31" fill="#d9a172" />
    <ellipse cx="60" cy="61" rx="14" ry="10.5" fill="#f1d6b8" />
    <ellipse cx="60" cy="56" rx="5.5" ry="3.8" fill="#4a2a1e" />
    <path d="M60 59.5c0 4.5-3.2 6-6 6M60 59.5c0 4.5 3.2 6 6 6" fill="none" stroke="#4a2a1e" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="47.5" cy="45" r="3.2" fill="#3a2219" /><circle cx="72.5" cy="45" r="3.2" fill="#3a2219" />
    <circle cx="48.5" cy="44" r="1" fill="#fff" /><circle cx="73.5" cy="44" r="1" fill="#fff" />
    <circle cx="40" cy="59" r="4.5" fill="#f39bb6" opacity=".55" /><circle cx="80" cy="59" r="4.5" fill="#f39bb6" opacity=".55" />
    <path d="M60 82l-13-7v14zM60 82l13-7v14z" fill="#b30b5c" /><circle cx="60" cy="82" r="4" fill="#790957" />
    <path d="M60 104c-4-5-11-2-8 4l8 7 8-7c3-6-4-9-8-4z" fill="#f39bb6" opacity=".8" />
  </svg>;
}

function Lily({ x, y, scale = 1, rotate = 0 }: { x: number; y: number; scale?: number; rotate?: number }) {
  const petal = 'M0 0C9-10 11-36 0-50C-11-36-9-10 0 0Z';
  return <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
    {[0, 60, 120, 180, 240, 300].map((angle, index) => <g key={angle} transform={`rotate(${angle + (index % 2 ? 0 : 8)})`}>
      <path d={petal} fill={index % 2 ? '#fbe1ea' : '#f7cddb'} stroke="#e7a2ba" strokeWidth=".8" />
      <path d="M0-6L0-40" stroke="#e0739b" strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
      <circle cx="-2" cy="-16" r="1" fill="#c85a86" opacity=".6" /><circle cx="2" cy="-22" r="1" fill="#c85a86" opacity=".6" />
    </g>)}
    {[-30, -10, 10, 30].map(angle => <g key={angle} transform={`rotate(${angle - 0})`}>
      <path d="M0 0L0-26" stroke="#9ab587" strokeWidth="1.1" />
      <ellipse cx="0" cy="-27" rx="2" ry="3.4" fill="#b8742f" />
    </g>)}
    <circle r="3.5" fill="#d7e8c4" />
  </g>;
}

function Orchid({ x, y, scale = 1, rotate = 0 }: { x: number; y: number; scale?: number; rotate?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
    <ellipse cx="0" cy="-17" rx="7" ry="15" fill="#f4bfd6" />
    <ellipse cx="-13" cy="12" rx="6.5" ry="14" transform="rotate(40 -13 12)" fill="#f4bfd6" />
    <ellipse cx="13" cy="12" rx="6.5" ry="14" transform="rotate(-40 13 12)" fill="#f4bfd6" />
    <ellipse cx="-15" cy="-3" rx="15" ry="13" fill="#f9d6e5" stroke="#eaa6c4" strokeWidth=".8" />
    <ellipse cx="15" cy="-3" rx="15" ry="13" fill="#f9d6e5" stroke="#eaa6c4" strokeWidth=".8" />
    <path d="M-20-3Q-12-6-5-2M20-3Q12-6 5-2" stroke="#d870a0" strokeWidth=".9" fill="none" opacity=".6" />
    <path d="M-6 4C-8 12-4 18 0 18S8 12 6 4C3 7-3 7-6 4Z" fill="#b30b5c" />
    <path d="M-3 4C-4 9-2 12 0 12S4 9 3 4" fill="#e0558f" />
    <ellipse cx="0" cy="0" rx="3" ry="4" fill="#fff6e6" />
  </g>;
}

export function Garden() {
  return <div className="garden" aria-hidden="true">
    <svg viewBox="0 0 280 300" width="280" height="300" focusable="false">
      {/* Leaves */}
      <path d="M40 300C30 250 36 210 60 170C50 220 54 260 70 300Z" fill="#8fbf9a" />
      <path d="M96 300C110 255 128 225 160 205C140 240 128 270 124 300Z" fill="#7fae8c" />
      <path d="M150 300C170 282 200 276 228 284C206 288 186 294 172 300Z" fill="#9bc7a3" />
      <path d="M118 300C104 284 80 276 52 282C74 288 92 294 102 300Z" fill="#8fbf9a" />
      {/* Stems */}
      <path d="M66 300C64 240 60 170 52 110" stroke="#7fa886" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M100 300C104 250 112 200 122 150" stroke="#7fa886" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M150 300C146 240 150 180 176 130C196 96 222 92 236 104" stroke="#86ad8b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* Lilies */}
      <Lily x={52} y={104} scale={0.95} rotate={-12} />
      <Lily x={124} y={146} scale={0.8} rotate={14} />
      <path d="M60 196c-10-4-16-14-14-24 8 4 14 12 14 24z" fill="#f2c4d4" />
      {/* Orchid spray */}
      <Orchid x={178} y={132} scale={0.95} rotate={-8} />
      <Orchid x={210} y={104} scale={0.8} rotate={12} />
      <ellipse cx="238" cy="106" rx="5" ry="6.5" fill="#f4bfd6" />
      <ellipse cx="246" cy="114" rx="3.5" ry="4.5" fill="#f7d3e2" />
    </svg>
    <TeddyBear size={96} className="garden-teddy" />
  </div>;
}
