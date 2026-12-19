import React, { useId } from 'react';
import type { ArtworkShape } from '../types/store';

interface ProductArtworkProps {
  shape: ArtworkShape;
  primaryHex: string;
  accentHex: string;
  dimensions?: string;
  weight?: string;
  viewMode?: 'studio' | 'blueprint';
  className?: string;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma < 120;
}

export const ProductArtwork: React.FC<ProductArtworkProps> = ({
  shape,
  primaryHex,
  accentHex,
  dimensions,
  weight,
  viewMode = 'studio',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const lightTone = adjustHex(primaryHex, 28);
  const darkTone = adjustHex(primaryHex, -34);
  const deepTone = adjustHex(primaryHex, -60);
  const darkBody = isDarkHex(primaryHex);
  const lineTone = darkBody ? 'rgba(255,255,255,0.28)' : 'rgba(17,17,16,0.22)';
  const detailTone = darkBody ? '#E5E5E0' : '#1A1A19';

  if (viewMode === 'blueprint') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center bg-[#191914] text-[#F8F6EF] overflow-hidden select-none ${className}`}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(248,246,239,0.07)"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="320" height="240" fill={`url(#grid-${uid})`} />
          <g stroke="rgba(248,246,239,0.75)" strokeWidth="1.25" fill="none">
            <line x1="36" y1="28" x2="284" y2="28" strokeDasharray="3 3" strokeOpacity="0.45" />
            <line x1="36" y1="212" x2="284" y2="212" strokeDasharray="3 3" strokeOpacity="0.45" />
            <line x1="48" y1="20" x2="48" y2="220" strokeDasharray="3 3" strokeOpacity="0.3" />
            <line x1="272" y1="20" x2="272" y2="220" strokeDasharray="3 3" strokeOpacity="0.3" />
            {renderShapeOutline(shape, accentHex)}
          </g>
          <circle cx="160" cy="120" r="3" fill={accentHex} />
          <text
            x="160"
            y="22"
            textAnchor="middle"
            fill="rgba(248,246,239,0.7)"
            fontSize="8.5"
            fontFamily="JetBrains Mono, monospace"
          >
            ORTHOGRAPHIC SPEC
          </text>
          {dimensions && (
            <text
              x="24"
              y="228"
              fill="#F8F6EF"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {dimensions}
            </text>
          )}
          {weight && (
            <text
              x="296"
              y="228"
              textAnchor="end"
              fill={accentHex}
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {weight}
            </text>
          )}
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center bg-[#EFECE0] overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`studioBg-${uid}`} cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#FAF8F2" />
            <stop offset="70%" stopColor="#EFECE0" />
            <stop offset="100%" stopColor="#E4E0D0" />
          </radialGradient>
          <linearGradient id={`bodyGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={lightTone} />
            <stop offset="55%" stopColor={primaryHex} />
            <stop offset="100%" stopColor={darkTone} />
          </linearGradient>
          <linearGradient id={`sideGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={darkTone} />
            <stop offset="100%" stopColor={deepTone} />
          </linearGradient>
          <radialGradient id={`floorShadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(17,17,16,0.22)" />
            <stop offset="65%" stopColor="rgba(17,17,16,0.08)" />
            <stop offset="100%" stopColor="rgba(17,17,16,0)" />
          </radialGradient>
          <linearGradient id={`glassGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
            <stop offset="50%" stopColor={primaryHex} stopOpacity="0.45" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
          </linearGradient>
        </defs>

        <rect width="320" height="240" fill={`url(#studioBg-${uid})`} />
        <ellipse cx="160" cy="196" rx="92" ry="18" fill={`url(#floorShadow-${uid})`} />

        {renderStudioObject({
          shape,
          uid,
          primaryHex,
          lightTone,
          darkTone,
          deepTone,
          accentHex,
          lineTone,
          detailTone,
        })}
      </svg>
    </div>
  );
};

function renderShapeOutline(shape: ArtworkShape, accentHex: string): React.ReactNode {
  switch (shape) {
    case 'turntable':
      return (
        <>
          <rect x="74" y="64" width="172" height="114" rx="6" />
          <circle cx="144" cy="121" r="46" />
          <circle cx="144" cy="121" r="14" stroke={accentHex} />
          <line x1="214" y1="84" x2="206" y2="148" stroke={accentHex} />
        </>
      );
    case 'synthesizer':
      return (
        <>
          <rect x="64" y="76" width="192" height="88" rx="6" />
          <rect x="78" y="88" width="58" height="28" stroke={accentHex} />
          <circle cx="162" cy="102" r="10" />
          <circle cx="192" cy="102" r="10" />
          <circle cx="222" cy="102" r="10" />
          <rect x="78" y="128" width="164" height="24" />
        </>
      );
    case 'speaker':
      return (
        <>
          <rect x="104" y="48" width="112" height="144" rx="8" />
          <circle cx="160" cy="94" r="16" stroke={accentHex} />
          <circle cx="160" cy="148" r="32" />
        </>
      );
    case 'headphones':
      return (
        <>
          <path d="M98 134 C98 76, 222 76, 222 134" />
          <rect x="86" y="126" width="24" height="44" rx="10" />
          <rect x="210" y="126" width="24" height="44" rx="10" />
          <circle cx="98" cy="148" r="6" stroke={accentHex} />
          <circle cx="222" cy="148" r="6" stroke={accentHex} />
        </>
      );
    case 'cantilever-lamp':
      return (
        <>
          <rect x="92" y="176" width="76" height="12" rx="3" />
          <line x1="120" y1="176" x2="104" y2="112" />
          <line x1="104" y1="112" x2="206" y2="74" stroke={accentHex} />
          <rect x="192" y="68" width="44" height="12" rx="4" />
        </>
      );
    case 'monolith-lamp':
      return (
        <>
          <rect x="120" y="156" width="80" height="30" rx="4" />
          <rect x="124" y="54" width="72" height="102" rx="14" stroke={accentHex} />
        </>
      );
    case 'desk-clock':
      return (
        <>
          <rect x="80" y="76" width="160" height="88" rx="8" />
          <rect x="94" y="92" width="58" height="56" rx="4" />
          <rect x="168" y="92" width="58" height="56" rx="4" stroke={accentHex} />
        </>
      );
    case 'mechanical-keypad':
      return (
        <>
          <rect x="64" y="78" width="192" height="84" rx="6" />
          <rect x="76" y="90" width="168" height="60" rx="3" />
          <rect x="218" y="90" width="22" height="22" stroke={accentHex} />
        </>
      );
    case 'machined-pen':
      return (
        <>
          <polygon points="84,158 228,74 238,88 94,172" />
          <line x1="184" y1="98" x2="208" y2="84" stroke={accentHex} />
        </>
      );
    case 'desk-mat':
      return (
        <>
          <polygon points="62,152 104,88 258,88 216,152" />
          <line x1="108" y1="104" x2="232" y2="104" stroke={accentHex} />
        </>
      );
    case 'pour-kettle':
      return (
        <>
          <path d="M118 88 L194 88 L206 168 L106 168 Z" />
          <path d="M114 148 C82 146, 92 92, 68 84" stroke={accentHex} />
          <path d="M198 102 C226 102, 226 148, 204 152" />
        </>
      );
    case 'ceramic-vessel':
      return (
        <>
          <path d="M136 56 L184 56 L198 124 C200 156, 186 184, 160 184 C134 184, 120 156, 122 124 Z" />
          <line x1="122" y1="118" x2="198" y2="118" stroke={accentHex} />
        </>
      );
    case 'incense-tray':
      return (
        <>
          <rect x="68" y="128" width="184" height="24" rx="4" />
          <circle cx="220" cy="128" r="10" stroke={accentHex} />
          <line x1="216" y1="122" x2="122" y2="84" />
        </>
      );
    case 'carafe-set':
      return (
        <>
          <path d="M132 58 L188 58 L198 176 L122 176 Z" />
          <rect x="132" y="54" width="56" height="44" rx="6" stroke={accentHex} />
        </>
      );
  }
}

function renderStudioObject(ctx: {
  shape: ArtworkShape;
  uid: string;
  primaryHex: string;
  lightTone: string;
  darkTone: string;
  deepTone: string;
  accentHex: string;
  lineTone: string;
  detailTone: string;
}): React.ReactNode {
  const { shape, uid, primaryHex, lightTone, darkTone, accentHex, lineTone, detailTone } = ctx;
  const body = `url(#bodyGrad-${uid})`;
  const side = `url(#sideGrad-${uid})`;

  switch (shape) {
    case 'turntable':
      return (
        <g>
          {/* Plinth perspective */}
          <rect x="64" y="148" width="192" height="36" rx="5" fill={side} />
          <rect x="64" y="64" width="192" height="106" rx="6" fill={body} stroke={lineTone} strokeWidth="1" />
          {/* Vinyl platter */}
          <circle cx="136" cy="117" r="46" fill="#181817" stroke="#363633" strokeWidth="2" />
          <circle cx="136" cy="117" r="36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <circle cx="136" cy="117" r="27" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <circle cx="136" cy="117" r="15" fill={accentHex} />
          <circle cx="136" cy="117" r="3.5" fill="#F5F5F3" />
          {/* Tonearm assembly */}
          <circle cx="222" cy="84" r="11" fill={darkTone} stroke={lineTone} strokeWidth="1.2" />
          <line x1="222" y1="84" x2="196" y2="146" stroke="#D4D4CE" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="190" y="142" width="11" height="16" rx="2" transform="rotate(22 195 150)" fill={accentHex} />
          {/* Knobs */}
          <circle cx="224" cy="148" r="7" fill={detailTone} />
          <circle cx="204" cy="154" r="4" fill={accentHex} />
        </g>
      );

    case 'synthesizer':
      return (
        <g>
          <rect x="52" y="156" width="216" height="16" rx="4" fill={side} />
          <rect x="52" y="72" width="216" height="92" rx="8" fill={body} stroke={lineTone} strokeWidth="1" />
          {/* OLED screen */}
          <rect x="68" y="84" width="66" height="30" rx="3" fill="#121211" />
          <path
            d="M74 99 Q82 88, 90 99 T106 99 T122 99 T128 99"
            fill="none"
            stroke={accentHex}
            strokeWidth="2"
          />
          {/* Encoders */}
          <circle cx="160" cy="99" r="11" fill={darkTone} stroke={lineTone} />
          <circle cx="160" cy="99" r="4" fill={accentHex} />
          <circle cx="192" cy="99" r="11" fill={darkTone} stroke={lineTone} />
          <circle cx="224" cy="99" r="11" fill={accentHex} />
          <circle cx="250" cy="99" r="5" fill={detailTone} />
          {/* Tactile keybed */}
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={i}
              x={68 + i * 15.5}
              y="128"
              width="12"
              height="24"
              rx="2"
              fill={i % 4 === 0 ? accentHex : '#FFFFFF'}
              stroke="rgba(17,17,16,0.14)"
              strokeWidth="0.8"
            />
          ))}
        </g>
      );

    case 'speaker':
      return (
        <g>
          <rect x="96" y="42" width="128" height="154" rx="10" fill={body} stroke={lineTone} strokeWidth="1.2" />
          <rect x="104" y="50" width="112" height="138" rx="6" fill="none" stroke={lineTone} strokeWidth="0.8" />
          {/* Tweeter waveguide */}
          <circle cx="160" cy="84" r="18" fill="#181817" />
          <circle cx="160" cy="84" r="7" fill={accentHex} />
          {/* Woofer cone */}
          <circle cx="160" cy="142" r="36" fill="#1B1B1A" stroke={darkTone} strokeWidth="3" />
          <circle cx="160" cy="142" r="24" fill="#262624" />
          <circle cx="160" cy="142" r="10" fill="#141413" />
          {/* Acoustic port */}
          <rect x="140" y="182" width="40" height="4" rx="2" fill={detailTone} opacity="0.55" />
        </g>
      );

    case 'headphones':
      return (
        <g>
          {/* Spring steel headband */}
          <path
            d="M94 134 C94 56, 226 56, 226 134"
            fill="none"
            stroke="#2B2B29"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M112 96 C128 70, 192 70, 208 96"
            fill="none"
            stroke={primaryHex}
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Ear cups */}
          <rect x="78" y="114" width="32" height="62" rx="14" fill="#1D1D1B" />
          <rect x="94" y="118" width="22" height="54" rx="10" fill={body} stroke={lineTone} />
          <circle cx="105" cy="145" r="8" fill={accentHex} />

          <rect x="210" y="114" width="32" height="62" rx="14" fill="#1D1D1B" />
          <rect x="204" y="118" width="22" height="54" rx="10" fill={body} stroke={lineTone} />
          <circle cx="215" cy="145" r="8" fill={accentHex} />
        </g>
      );

    case 'cantilever-lamp':
      return (
        <g>
          {/* Warm light cone */}
          <polygon points="184,82 248,82 276,188 156,188" fill="#FDE68A" opacity="0.22" />
          {/* Cast iron base */}
          <rect x="82" y="176" width="84" height="14" rx="3" fill={body} stroke={lineTone} />
          {/* Cantilever arms */}
          <line x1="118" y1="176" x2="96" y2="108" stroke={primaryHex} strokeWidth="7" strokeLinecap="round" />
          <circle cx="96" cy="108" r="7" fill={accentHex} />
          <line x1="96" y1="108" x2="212" y2="72" stroke={primaryHex} strokeWidth="6" strokeLinecap="round" />
          {/* Linear LED shade */}
          <rect x="178" y="66" width="68" height="14" rx="4" fill={body} stroke={lineTone} />
          <rect x="184" y="77" width="56" height="4" rx="2" fill="#FCD34D" />
        </g>
      );

    case 'monolith-lamp':
      return (
        <g>
          {/* Ambient glow halo */}
          <circle cx="160" cy="106" r="68" fill="#F59E0B" opacity="0.14" />
          {/* Terrazzo / metallic plinth */}
          <rect x="118" y="152" width="84" height="36" rx="4" fill="#2A2A28" />
          <circle cx="160" cy="170" r="6" fill="#C5A059" />
          {/* Opal glass cylinder */}
          <rect x="122" y="48" width="76" height="106" rx="16" fill={body} stroke={lineTone} />
          <ellipse cx="160" cy="102" rx="22" ry="38" fill="#FEF3C7" opacity="0.55" />
        </g>
      );

    case 'desk-clock':
      return (
        <g>
          <rect x="74" y="72" width="172" height="96" rx="10" fill={body} stroke={lineTone} strokeWidth="1.2" />
          {/* Flip cards */}
          <rect x="90" y="88" width="62" height="64" rx="5" fill="#161615" />
          <rect x="168" y="88" width="62" height="64" rx="5" fill="#161615" />
          <text
            x="121"
            y="132"
            textAnchor="middle"
            fill="#F5F5F3"
            fontSize="32"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            09
          </text>
          <text
            x="199"
            y="132"
            textAnchor="middle"
            fill={accentHex}
            fontSize="32"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            42
          </text>
          <line x1="90" y1="120" x2="152" y2="120" stroke="#2D2D2A" strokeWidth="1.5" />
          <line x1="168" y1="120" x2="230" y2="120" stroke="#2D2D2A" strokeWidth="1.5" />
        </g>
      );

    case 'mechanical-keypad':
      return (
        <g>
          <rect x="54" y="150" width="212" height="16" rx="4" fill={side} />
          <rect x="54" y="76" width="212" height="82" rx="7" fill={body} stroke={lineTone} />
          <rect x="64" y="85" width="192" height="64" rx="4" fill="#181817" />
          {/* Keycap rows */}
          {[0, 1, 2, 3].map((row) =>
            Array.from({ length: 10 }).map((_, col) => {
              const isAccent = (row === 0 && col === 0) || (row === 3 && col === 9);
              const isSpace = row === 3 && col >= 3 && col <= 6;
              if (row === 3 && col > 3 && col <= 6) return null;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={69 + col * 18.4}
                  y={90 + row * 14.5}
                  width={isSpace ? 71 : 15.5}
                  height="11.5"
                  rx="2"
                  fill={isAccent ? accentHex : col === 9 ? lightTone : '#F2F2EE'}
                />
              );
            })
          )}
        </g>
      );

    case 'machined-pen':
      return (
        <g transform="rotate(-28 160 120)">
          {/* Barrel */}
          <rect x="74" y="110" width="160" height="18" rx="3" fill={body} stroke={lineTone} />
          {/* Micro-grooved grip */}
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <line
              key={idx}
              x1={104 + idx * 6}
              y1="110"
              x2={104 + idx * 6}
              y2="128"
              stroke={lineTone}
              strokeWidth="1.2"
            />
          ))}
          {/* Tip cone */}
          <polygon points="74,110 50,119 74,128" fill="#181817" />
          {/* Bolt-action clip */}
          <rect x="184" y="105" width="44" height="5" rx="2" fill={accentHex} />
          <circle cx="212" cy="119" r="3.5" fill={accentHex} />
        </g>
      );

    case 'desk-mat':
      return (
        <g>
          {/* Isometric felt desk mat */}
          <polygon
            points="54,158 96,86 266,86 224,158"
            fill={body}
            stroke={lineTone}
            strokeWidth="1.2"
          />
          {/* Cork underside edge */}
          <polygon points="54,158 224,158 224,164 54,164" fill="#B48A5A" />
          <polygon points="224,158 266,86 266,92 224,164" fill="#9A7145" />
          {/* Stitched label tag */}
          <rect x="196" y="138" width="22" height="10" rx="1.5" fill={accentHex} />
        </g>
      );

    case 'pour-kettle':
      return (
        <g>
          {/* PID base */}
          <rect x="98" y="168" width="124" height="14" rx="3" fill="#191918" />
          <circle cx="196" cy="175" r="3" fill={accentHex} />
          {/* Gooseneck spout */}
          <path
            d="M116 150 C76 146, 86 84, 62 76"
            fill="none"
            stroke={primaryHex}
            strokeWidth="9"
            strokeLinecap="round"
          />
          {/* Kettle body */}
          <path d="M118 82 L194 82 L204 168 L108 168 Z" fill={body} stroke={lineTone} />
          {/* Lid + walnut knob */}
          <rect x="122" y="76" width="68" height="6" rx="2" fill={darkTone} />
          <circle cx="156" cy="70" r="7" fill="#7C4D2B" />
          {/* Walnut handle */}
          <path
            d="M196 96 C232 96, 232 148, 202 152"
            fill="none"
            stroke="#7C4D2B"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>
      );

    case 'ceramic-vessel':
      return (
        <g>
          {/* Vessel silhouette */}
          <path
            d="M134 54 L186 54 L192 86 C206 122, 198 182, 160 182 C122 182, 114 122, 128 86 Z"
            fill={body}
            stroke={lineTone}
            strokeWidth="1.2"
          />
          {/* Fluted stoneware ribs */}
          {[-20, -10, 0, 10, 20].map((offset) => (
            <path
              key={offset}
              d={`M${160 + offset * 0.7} 60 Q${160 + offset * 1.35} 122, ${160 + offset * 0.8} 178`}
              fill="none"
              stroke={lineTone}
              strokeWidth="1"
            />
          ))}
          <ellipse cx="160" cy="54" rx="26" ry="5" fill={darkTone} />
        </g>
      );

    case 'incense-tray':
      return (
        <g>
          {/* Smoke curl */}
          <path
            d="M114 78 C102 64, 124 52, 112 36"
            fill="none"
            stroke="#9E9E96"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Stone tray */}
          <rect x="64" y="136" width="192" height="22" rx="4" fill={body} stroke={lineTone} />
          <rect x="74" y="138" width="132" height="5" rx="2" fill={darkTone} opacity="0.5" />
          {/* Brass pin */}
          <circle cx="222" cy="136" r="10" fill={accentHex} />
          {/* Incense stick */}
          <line x1="222" y1="134" x2="116" y2="82" stroke="#574335" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="116" cy="82" r="2.2" fill="#E03E1A" />
        </g>
      );

    case 'carafe-set':
      return (
        <g>
          {/* Carafe body */}
          <path
            d="M134 84 L186 84 L200 176 C200 182, 120 182, 120 176 Z"
            fill={`url(#glassGrad-${uid})`}
            stroke="rgba(17,17,16,0.22)"
            strokeWidth="1.4"
          />
          {/* Water level */}
          <path
            d="M126 138 L194 138 L199 175 C199 180, 121 180, 121 175 Z"
            fill={primaryHex}
            opacity="0.28"
          />
          {/* Nested tumbler */}
          <rect
            x="132"
            y="48"
            width="56"
            height="46"
            rx="6"
            fill={`url(#glassGrad-${uid})`}
            stroke="rgba(17,17,16,0.28)"
            strokeWidth="1.4"
          />
          <line x1="142" y1="56" x2="142" y2="86" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>
      );
  }
}
