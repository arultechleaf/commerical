const SKIN_LINE = "#b0705a";
const SKIN = "#fdd8c2";
const HAIR_LINE = "#3a1f18";

function Bow({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} stroke="#b84a68" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M-2 3-9 16l7-2 2 5 3-14ZM2 3l7 13-7-2-2 5-3-14Z" fill="#ee8fa6" />
      <path d="M0 0C-7-13-19-12-18-1-18 11-7 10 0 0Z" fill="url(#girl-bow)" />
      <path d="M0 0C7-13 19-12 18-1 18 11 7 10 0 0Z" fill="url(#girl-bow)" />
      <circle r="4.5" fill="#f9b3c3" />
    </g>
  );
}

const FINGERS = "M-4.6-11-7.8-20.5M-1.6-12-2.7-24M1.7-12 2.7-23.5M4.6-11 7.6-19.5";
const THUMB = "M4-4Q9-6 12.5-12";

// Open hand with palm, four fingers and a thumb. It points up from the wrist at (x, y).
function Hand({ x, y, rotate, flip = false }: { x: number; y: number; rotate: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -1 : 1} 1)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="girl-hand">
        <path d={FINGERS} stroke={SKIN_LINE} strokeWidth="6.2" />
        <path d={THUMB} stroke={SKIN_LINE} strokeWidth="7" />
        <ellipse cy="-7" rx="7" ry="8.5" fill={SKIN} stroke={SKIN_LINE} strokeWidth="2.4" />
        <path d={FINGERS} stroke={SKIN} strokeWidth="4" />
        <path d={THUMB} stroke={SKIN} strokeWidth="4.8" />
        <path d="M0-7V1" stroke={SKIN} strokeWidth="10.5" />
        <path d="M-3.5-7Q0-4.5 4-8" stroke={SKIN_LINE} strokeWidth="1" opacity=".5" />
      </g>
    </g>
  );
}

// The little girl from the Mithu logo. Arms, legs, head and pigtails are separate
// groups so the dance in globals.css (robot-* classes) can move each one.
export default function MithuGirl() {
  return (
    <svg viewBox="0 0 220 330" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="girl-skin" cx=".45" cy=".4" r=".7">
          <stop offset="0" stopColor="#ffe9da" /><stop offset="1" stopColor="#fbcdb3" />
        </radialGradient>
        <linearGradient id="girl-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5540" /><stop offset="1" stopColor="#4e2b21" />
        </linearGradient>
        <linearGradient id="girl-bow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc2cf" /><stop offset="1" stopColor="#ec8099" />
        </linearGradient>
        <linearGradient id="girl-dress" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a01d4a" /><stop offset="1" stopColor="#6d1a3c" />
        </linearGradient>
        <linearGradient id="girl-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe39a" /><stop offset="1" stopColor="#d49a35" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="322" rx="56" ry="6" fill="#4a1028" opacity=".2" />

      {[{ side: "left", x: 96 }, { side: "right", x: 124 }].map(({ side, x }) => (
        <g key={side} className={`robot-leg-${side}`}>
          <path d={`M${x} 226V300`} stroke={SKIN_LINE} strokeWidth="18" strokeLinecap="round" />
          <path d={`M${x} 226V300`} stroke="#fdd8c2" strokeWidth="15" strokeLinecap="round" />
          <path d={`M${x - 8.5} 280h17v22h-17Z`} fill="#fff" stroke="#e3b9c2" strokeWidth="1.5" />
          <path d={`M${x - 10} 280h20`} stroke="#f29db1" strokeWidth="4" strokeLinecap="round" />
          <path
            d={side === "left" ? "M106 300v16q0 4-4 4H80q-5 0-5-5 0-10 12-13Z" : "M114 300v16q0 4 4 4h22q5 0 5-5 0-10-12-13Z"}
            fill="#e0647f" stroke="#8f2746" strokeWidth="2.2" strokeLinejoin="round"
          />
          <circle cx={side === "left" ? 90 : 130} cy="307" r="3" fill="url(#girl-gold)" />
        </g>
      ))}

      <g className="robot-body">
        <rect x="102" y="122" width="16" height="24" rx="6" fill="#f6c3a8" />
        {/* Dress: skirt, frill, bodice, sash */}
        <path d="M90 186Q82 214 64 234q46 18 92 0-18-20-26-48Z" fill="url(#girl-dress)" stroke="#4a1028" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M64 234q6 9 13 4 6 8 14 3 7 8 15 3 8 6 15 0 8 4 14-3 8 4 13-3 6 1 8-4-46 18-92 0Z" fill="#ffd3dc" stroke="#d98097" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M100 194q-4 20-11 38M120 194q4 20 11 38M110 194v44" stroke="#4a1028" strokeWidth="1.5" opacity=".35" fill="none" />
        <path d="M86 146q8-7 16-5 8 7 16 0 8-2 16 5l-3 42H89Z" fill="url(#girl-dress)" stroke="#4a1028" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M89 183h42" stroke="#f2a1b4" strokeWidth="7" strokeLinecap="round" />
        {/* Chain with a heart pendant, like the logo */}
        <path d="M97 143q13 22 26 0" fill="none" stroke="#e0aa46" strokeWidth="2.6" strokeDasharray="3.5 1.4" />
        <path d="M110 166c-9-6-7-12-3-12 2 0 3 2 3 3 0-1 1-3 3-3 4 0 6 6-3 12Z" fill="#f58aa3" stroke="#d49a35" strokeWidth="1.5" />

        <g className="robot-head">
          <g className="girl-tail-left">
            <path d="M62 66C38 58 24 78 30 98c3 12-2 18-8 20 16 6 32 0 38-14 6-13 8-26 2-38Z" fill="url(#girl-hair)" stroke={HAIR_LINE} strokeWidth="2" strokeLinejoin="round" />
            <path d="M52 74c-14 4-16 18-13 32" fill="none" stroke="#a8705a" strokeWidth="2" strokeLinecap="round" opacity=".7" />
          </g>
          <g className="girl-tail-right">
            <path d="M158 66c24-8 38 12 32 32-3 12 2 18 8 20-16 6-32 0-38-14-6-13-8-26-2-38Z" fill="url(#girl-hair)" stroke={HAIR_LINE} strokeWidth="2" strokeLinejoin="round" />
            <path d="M168 74c14 4 16 18 13 32" fill="none" stroke="#a8705a" strokeWidth="2" strokeLinecap="round" opacity=".7" />
          </g>
          <ellipse cx="110" cy="80" rx="54" ry="51" fill="url(#girl-hair)" stroke={HAIR_LINE} strokeWidth="2" />
          <circle cx="61" cy="95" r="8" fill="#fdd0b7" stroke={SKIN_LINE} strokeWidth="1.5" /><circle cx="159" cy="95" r="8" fill="#fdd0b7" stroke={SKIN_LINE} strokeWidth="1.5" />
          <circle cx="60" cy="105" r="3.5" fill="url(#girl-gold)" /><circle cx="160" cy="105" r="3.5" fill="url(#girl-gold)" />
          <path d="M64 84q0-32 46-32t46 32q2 48-46 48T64 84Z" fill="url(#girl-skin)" stroke={SKIN_LINE} strokeWidth="1.5" />
          {/* Fringe */}
          <path d="M60 88C58 52 80 34 110 34s52 18 50 54c-5-6-8-12-9-19-3 4-7 6-12 7 0-4-1-7-3-10-4 6-9 9-15 10 0-4-1-7-2-9-5 6-11 9-18 10 0-4 0-6-1-9-5 5-10 8-16 9 0-3 0-5-1-7-5 7-13 12-23 18Z" fill="url(#girl-hair)" stroke={HAIR_LINE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M82 50q12-10 28-10" fill="none" stroke="#b98068" strokeWidth="3.5" strokeLinecap="round" opacity=".75" />
          <path d="M82 82q7-5 14-2M124 80q7-3 14 2" fill="none" stroke="#6b3d30" strokeWidth="2.4" strokeLinecap="round" />
          {[89, 131].map((x) => (
            <g key={x} className="robot-eye">
              <ellipse cx={x} cy="98" rx="8.5" ry="10.5" fill="#2e1712" />
              <ellipse cx={x} cy="102" rx="5.5" ry="5" fill="#8a4f35" />
              <circle cx={x - 2.5} cy="93.5" r="3.2" fill="#fff" /><circle cx={x + 3} cy="102" r="1.6" fill="#fff" />
            </g>
          ))}
          <path d="m80 92-5-3m6-1-4-5M140 92l5-3m-6-1 4-5" stroke="#2e1712" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="77" cy="112" rx="8" ry="5" fill="#ff8fa0" opacity=".5" /><ellipse cx="143" cy="112" rx="8" ry="5" fill="#ff8fa0" opacity=".5" />
          <path d="M108 107q2 2 4 0" fill="none" stroke="#c9785f" strokeWidth="2" strokeLinecap="round" />
          <path d="M100 114q10 3 20 0-1 12-10 12t-10-12Z" fill="#a8324a" stroke="#7a2434" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M104 122q6-4 12 0-2 4-6 4t-6-4Z" fill="#ff8f9d" />
          <Bow x={64} y={56} rotate={-32} />
          <Bow x={156} y={56} rotate={32} />
          <g className="robot-ball">
            <path d="m90 36-7-25 15 11 12-17 12 17 15-11-7 25q-20-6-40 0Z" fill="url(#girl-gold)" stroke="#a8741f" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="83" cy="10" r="3.5" fill="#ffe39a" stroke="#a8741f" strokeWidth="1.3" /><circle cx="110" cy="4" r="3.5" fill="#ffe39a" stroke="#a8741f" strokeWidth="1.3" /><circle cx="137" cy="10" r="3.5" fill="#ffe39a" stroke="#a8741f" strokeWidth="1.3" />
            <path d="M110 31c-8-5-6-10-3-10 2 0 3 1 3 2 0-1 1-2 3-2 3 0 5 5-3 10Z" fill="#f58aa3" />
          </g>
        </g>

        {/* Arms are drawn last so a raised hand stays in front of the hair. */}
        <g className="robot-arm-left" fill="none" strokeLinecap="round">
          <path d="M88 152C76 158 66 166 65 178S68 194 71 202" stroke={SKIN_LINE} strokeWidth="13.5" />
          <path d="M88 152C76 158 66 166 65 178S68 194 71 202" stroke={SKIN} strokeWidth="11" />
          <Hand x={72} y={204} rotate={168} />
          <path d="m64.5 199 11-4" stroke="url(#girl-gold)" strokeWidth="3.4" />
        </g>
        <g className="robot-arm-right" fill="none" strokeLinecap="round">
          <path d="M132 152Q150 160 166 148" stroke={SKIN_LINE} strokeWidth="13.5" />
          <path d="M132 152Q150 160 166 148" stroke={SKIN} strokeWidth="11" />
          <g className="robot-forearm">
            <path d="M169 142Q177 130 181 114" stroke={SKIN_LINE} strokeWidth="13" strokeLinecap="butt" />
            <path d="M166 148Q177 132 181 114" stroke={SKIN} strokeWidth="10.5" />
            <Hand x={181.5} y={112} rotate={12} flip />
            <path d="m174.5 117 12 3" stroke="url(#girl-gold)" strokeWidth="3.4" />
          </g>
        </g>
        <ellipse cx="88" cy="152" rx="13" ry="11" fill="#b52a58" stroke="#4a1028" strokeWidth="2" />
        <ellipse cx="132" cy="152" rx="13" ry="11" fill="#b52a58" stroke="#4a1028" strokeWidth="2" />
      </g>
    </svg>
  );
}
