import React, { useEffect, useState } from 'react';

interface PortraitSpec {
  bg: string;
  bgDark: string;
  skin: string;
  skinShadow: string;
  hair: string;
  hairStyle:
    | 'short'
    | 'wavy'
    | 'curly'
    | 'swept'
    | 'silverSwept'
    | 'bald'
    | 'receding'
    | 'parted'
    | 'bob';
  outfit: string;
  outfitAccent: string;
  outfitStyle: 'blazer' | 'sweater' | 'turtleneck' | 'hoodie' | 'collar';
  glasses?: 'rect' | 'thin' | 'round' | 'none';
  beard?: 'none' | 'stubble' | 'neat' | 'mustache';
}

const LEADER_PORTRAIT_SPECS: Record<string, PortraitSpec> = {
  'Demis Hassabis': {
    bg: '#DCE5F0',
    bgDark: '#1E293B',
    skin: '#F1D6C4',
    skinShadow: '#DFBEA8',
    hair: '#2E2A28',
    hairStyle: 'swept',
    outfit: '#1E293B',
    outfitAccent: '#F8FAFC',
    outfitStyle: 'blazer',
    glasses: 'none',
    beard: 'stubble',
  },
  'Yann LeCun': {
    bg: '#EAE4DA',
    bgDark: '#26231F',
    skin: '#F2D5C2',
    skinShadow: '#DFBFA9',
    hair: '#CBD5E1',
    hairStyle: 'silverSwept',
    outfit: '#27272A',
    outfitAccent: '#E2E8F0',
    outfitStyle: 'sweater',
    glasses: 'none',
    beard: 'neat',
  },
  'Dario Amodei': {
    bg: '#DFE3EE',
    bgDark: '#1F2433',
    skin: '#F0D3C0',
    skinShadow: '#DCB9A3',
    hair: '#26211F',
    hairStyle: 'curly',
    outfit: '#1E2430',
    outfitAccent: '#334155',
    outfitStyle: 'turtleneck',
    glasses: 'none',
    beard: 'stubble',
  },
  'Satya Nadella': {
    bg: '#DCE7EE',
    bgDark: '#1B2834',
    skin: '#C89474',
    skinShadow: '#B27C5D',
    hair: '#334155',
    hairStyle: 'bald',
    outfit: '#1E293B',
    outfitAccent: '#E2E8F0',
    outfitStyle: 'sweater',
    glasses: 'rect',
    beard: 'none',
  },
  'Mark Zuckerberg': {
    bg: '#DDEAE7',
    bgDark: '#192A27',
    skin: '#F4DAC8',
    skinShadow: '#E2C3AE',
    hair: '#5A4132',
    hairStyle: 'curly',
    outfit: '#262930',
    outfitAccent: '#3F4552',
    outfitStyle: 'turtleneck',
    glasses: 'none',
    beard: 'none',
  },
  'Sundar Pichai': {
    bg: '#DCE4EE',
    bgDark: '#1C2533',
    skin: '#C6906F',
    skinShadow: '#B07958',
    hair: '#1F2328',
    hairStyle: 'parted',
    outfit: '#1E2A3A',
    outfitAccent: '#F1F5F9',
    outfitStyle: 'blazer',
    glasses: 'thin',
    beard: 'stubble',
  },
  'Ilya Sutskever': {
    bg: '#E3E0EE',
    bgDark: '#232033',
    skin: '#F3DAC8',
    skinShadow: '#DFC1AC',
    hair: '#352B25',
    hairStyle: 'receding',
    outfit: '#232730',
    outfitAccent: '#CBD5E1',
    outfitStyle: 'sweater',
    glasses: 'none',
    beard: 'none',
  },
  'Andrej Karpathy': {
    bg: '#DCE9EC',
    bgDark: '#1A2A2E',
    skin: '#F3D8C6',
    skinShadow: '#E0C0AA',
    hair: '#382E28',
    hairStyle: 'wavy',
    outfit: '#272D36',
    outfitAccent: '#475569',
    outfitStyle: 'hoodie',
    glasses: 'none',
    beard: 'none',
  },
  'Brett Adcock': {
    bg: '#E7E4DF',
    bgDark: '#262522',
    skin: '#F1D4BF',
    skinShadow: '#DEBCA4',
    hair: '#5A4638',
    hairStyle: 'short',
    outfit: '#26292E',
    outfitAccent: '#F8FAFC',
    outfitStyle: 'collar',
    glasses: 'none',
    beard: 'stubble',
  },
  'Amin Nasser': {
    bg: '#EAE5DC',
    bgDark: '#2A2620',
    skin: '#D6A686',
    skinShadow: '#C08E6D',
    hair: '#B8C1CC',
    hairStyle: 'short',
    outfit: '#1E242E',
    outfitAccent: '#F8FAFC',
    outfitStyle: 'blazer',
    glasses: 'none',
    beard: 'mustache',
  },
  'Patrick Pouyanné': {
    bg: '#E0E4EA',
    bgDark: '#1F242C',
    skin: '#F1D3C0',
    skinShadow: '#DCBAA4',
    hair: '#BFC7D1',
    hairStyle: 'silverSwept',
    outfit: '#1E293B',
    outfitAccent: '#F8FAFC',
    outfitStyle: 'blazer',
    glasses: 'thin',
    beard: 'none',
  },
  'Liang Wenfeng': {
    bg: '#E0E3F0',
    bgDark: '#1E2233',
    skin: '#F2D7C2',
    skinShadow: '#DFC0A8',
    hair: '#1B1F24',
    hairStyle: 'parted',
    outfit: '#222631',
    outfitAccent: '#E2E8F0',
    outfitStyle: 'sweater',
    glasses: 'thin',
    beard: 'none',
  },
  'Yoshua Bengio': {
    bg: '#DCE5F0',
    bgDark: '#1C2533',
    skin: '#F2D6C3',
    skinShadow: '#DFC0AA',
    hair: '#8E949E',
    hairStyle: 'wavy',
    outfit: '#343A40',
    outfitAccent: '#F1F5F9',
    outfitStyle: 'blazer',
    glasses: 'round',
    beard: 'neat',
  },
  'Kaiming He': {
    bg: '#DFE3F0',
    bgDark: '#1E2233',
    skin: '#F2D8C4',
    skinShadow: '#DFC1AA',
    hair: '#1D2126',
    hairStyle: 'short',
    outfit: '#1E293B',
    outfitAccent: '#F8FAFC',
    outfitStyle: 'blazer',
    glasses: 'rect',
    beard: 'none',
  },
};

const FALLBACK_PALETTES: Array<Pick<PortraitSpec, 'bg' | 'bgDark' | 'outfit' | 'hair' | 'skin' | 'skinShadow'>> = [
  { bg: '#E1E6EE', bgDark: '#1F2530', outfit: '#1E293B', hair: '#27272A', skin: '#F2D7C4', skinShadow: '#DFC0AA' },
  { bg: '#DDEAE7', bgDark: '#1A2A27', outfit: '#243038', hair: '#3B2F27', skin: '#EECFB9', skinShadow: '#DAB79E' },
  { bg: '#EAE4DB', bgDark: '#292520', outfit: '#2B2B30', hair: '#4A4E57', skin: '#DDA988', skinShadow: '#C89270' },
  { bg: '#E2E0EE', bgDark: '#232032', outfit: '#222638', hair: '#1F2328', skin: '#F1D6C2', skinShadow: '#DEBEA6' },
];

function getPortraitSpec(name?: string, initials?: string): PortraitSpec {
  if (name && LEADER_PORTRAIT_SPECS[name]) {
    return LEADER_PORTRAIT_SPECS[name];
  }
  const seedStr = (name || initials || 'LD').trim();
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const pal = FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
  const hairStyles: PortraitSpec['hairStyle'][] = ['short', 'parted', 'wavy', 'swept'];
  const outfitStyles: PortraitSpec['outfitStyle'][] = ['blazer', 'sweater', 'collar', 'turtleneck'];
  return {
    ...pal,
    hairStyle: hairStyles[hash % hairStyles.length],
    outfitAccent: '#F8FAFC',
    outfitStyle: outfitStyles[(hash >> 2) % outfitStyles.length],
    glasses: hash % 3 === 0 ? 'thin' : 'none',
    beard: hash % 4 === 0 ? 'stubble' : 'none',
  };
}

function EditorialSvgPortrait({ spec, title }: { spec: PortraitSpec; title: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-full h-full block"
      role="img"
      aria-label={title}
    >
      {/* Editorial Paper Backdrop */}
      <rect width="120" height="120" fill={spec.bg} />
      <circle cx="60" cy="48" r="46" fill="#FFFFFF" fillOpacity="0.22" />

      {/* Shoulders & Outfit */}
      <path
        d="M14 122 C16 93, 35 83, 60 83 C85 83, 104 93, 106 122 Z"
        fill={spec.outfit}
        stroke="#1E293B"
        strokeWidth="1.6"
      />

      {/* Collar / Shirt Detail */}
      {spec.outfitStyle === 'blazer' && (
        <>
          <path d="M47 84 L60 107 L73 84 Z" fill={spec.outfitAccent} />
          <path
            d="M46 84 L55 103 L42 108 L38 87 Z M74 84 L65 103 L78 108 L82 87 Z"
            fill="#0F172A"
            fillOpacity="0.28"
            stroke="#1E293B"
            strokeWidth="1.2"
          />
        </>
      )}
      {spec.outfitStyle === 'sweater' && (
        <path
          d="M46 84 C52 94, 68 94, 74 84 L68 97 C64 100, 56 100, 52 97 Z"
          fill={spec.outfitAccent}
          stroke="#1E293B"
          strokeWidth="1.1"
        />
      )}
      {spec.outfitStyle === 'collar' && (
        <path
          d="M47 83 L60 98 L73 83"
          fill="none"
          stroke={spec.outfitAccent}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      {spec.outfitStyle === 'hoodie' && (
        <path
          d="M43 86 C48 97, 72 97, 77 86 M60 95 L60 120"
          fill="none"
          stroke={spec.outfitAccent}
          strokeWidth="1.6"
        />
      )}

      {/* Neck */}
      <path
        d="M50 71 L50 86 C54 91, 66 91, 70 86 L70 71 Z"
        fill={spec.skinShadow}
        stroke="#1E293B"
        strokeWidth="1.4"
      />

      {/* Ears */}
      <ellipse cx="36" cy="54" rx="4.2" ry="6.5" fill={spec.skin} stroke="#1E293B" strokeWidth="1.4" />
      <ellipse cx="84" cy="54" rx="4.2" ry="6.5" fill={spec.skin} stroke="#1E293B" strokeWidth="1.4" />

      {/* Head / Face */}
      <path
        d="M38 47 C38 29, 82 29, 82 47 L81 60 C80 73, 70 80, 60 80 C50 80, 40 73, 39 60 Z"
        fill={spec.skin}
        stroke="#1E293B"
        strokeWidth="1.6"
      />
      {/* Subtle editorial cheekbone shading */}
      <path
        d="M73 48 C78 57, 76 69, 64 77 C73 76, 80 69, 80.5 59 Z"
        fill={spec.skinShadow}
        fillOpacity="0.65"
      />

      {/* Hair Styles */}
      {spec.hairStyle === 'short' && (
        <path
          d="M37 48 C36 30, 47 22, 60 22 C73 22, 84 30, 83 48 C81 40, 75 34, 60 34 C45 34, 39 40, 37 48 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'parted' && (
        <path
          d="M37 49 C35 30, 46 21, 61 21 C76 21, 85 30, 83 49 C80 41, 74 35, 65 34 C56 33, 47 36, 37 49 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'swept' && (
        <path
          d="M36 49 C34 29, 46 19, 62 20 C76 20, 86 29, 83 49 C80 39, 71 33, 59 33 C48 33, 40 38, 36 49 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'silverSwept' && (
        <path
          d="M35 49 C34 28, 45 19, 60 19 C76 19, 86 29, 84 49 C81 40, 74 32, 60 32 C46 32, 39 39, 35 49 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'wavy' && (
        <path
          d="M35 51 C33 30, 44 19, 60 20 C76 20, 87 30, 85 51 C82 42, 74 34, 62 34 C50 34, 41 39, 35 51 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'curly' && (
        <path
          d="M36 49 C32 37, 38 22, 51 20 C60 17, 72 19, 80 26 C86 33, 86 43, 83 49 C79 39, 70 34, 59 34 C48 34, 41 39, 36 49 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.5"
        />
      )}
      {spec.hairStyle === 'receding' && (
        <path
          d="M37 49 C36 37, 41 29, 48 27 C46 32, 43 37, 40 46 Z M83 49 C84 37, 79 29, 72 27 C74 32, 77 37, 80 46 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1.3"
        />
      )}

      {/* Eyebrows & Eyes */}
      <path
        d="M45 48 C48 46.5, 52 46.5, 55 48 M65 48 C68 46.5, 72 46.5, 75 48"
        fill="none"
        stroke="#1E293B"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="50" cy="53" r="1.9" fill="#1E293B" />
      <circle cx="70" cy="53" r="1.9" fill="#1E293B" />

      {/* Nose */}
      <path
        d="M60 51 L58.5 61 C59.5 62, 61.5 62, 62.5 61"
        fill="none"
        stroke="#1E293B"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Facial Hair */}
      {spec.beard === 'stubble' && (
        <path
          d="M41 62 C42 73, 50 79, 60 79 C70 79, 78 73, 79 62 C76 69, 69 73, 60 73 C51 73, 44 69, 41 62 Z"
          fill="#1E293B"
          fillOpacity="0.14"
        />
      )}
      {spec.beard === 'neat' && (
        <path
          d="M40 60 C41 74, 50 81, 60 81 C70 81, 79 74, 80 60 C76 66, 70 67, 60 66 C50 67, 44 66, 40 60 Z"
          fill={spec.hair}
          fillOpacity="0.88"
          stroke="#1E293B"
          strokeWidth="1.2"
        />
      )}
      {spec.beard === 'mustache' && (
        <path
          d="M52 65 C55 63.2, 65 63.2, 68 65 C65 66.8, 55 66.8, 52 65 Z"
          fill={spec.hair}
          stroke="#1E293B"
          strokeWidth="1"
        />
      )}

      {/* Mouth */}
      <path
        d="M54 68.5 C57 70.5, 63 70.5, 66 68.5"
        fill="none"
        stroke="#1E293B"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Glasses */}
      {spec.glasses === 'rect' && (
        <g fill="none" stroke="#1E293B" strokeWidth="1.6">
          <rect x="42.5" y="48.5" width="14.5" height="9" rx="2.5" />
          <rect x="63" y="48.5" width="14.5" height="9" rx="2.5" />
          <line x1="57" y1="52.5" x2="63" y2="52.5" />
          <line x1="38.5" y1="52" x2="42.5" y2="52" />
          <line x1="77.5" y1="52" x2="81.5" y2="52" />
        </g>
      )}
      {spec.glasses === 'thin' && (
        <g fill="none" stroke="#334155" strokeWidth="1.25">
          <rect x="43" y="49" width="14" height="8.5" rx="3" />
          <rect x="63" y="49" width="14" height="8.5" rx="3" />
          <line x1="57" y1="53" x2="63" y2="53" />
        </g>
      )}
      {spec.glasses === 'round' && (
        <g fill="none" stroke="#1E293B" strokeWidth="1.4">
          <circle cx="50" cy="53" r="6.8" />
          <circle cx="70" cy="53" r="6.8" />
          <line x1="56.8" y1="53" x2="63.2" y2="53" />
        </g>
      )}
    </svg>
  );
}

export function LeaderAvatar({
  initials,
  tone,
  name,
  avatarUrl,
  size = 'md',
}: {
  initials: string;
  tone: string;
  name?: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const sizeClass =
    size === 'xs'
      ? 'w-6 h-6 rounded'
      : size === 'sm'
        ? 'w-8 h-8 rounded-md'
        : size === 'lg'
          ? 'w-14 h-14 rounded-lg'
          : 'w-10 h-10 rounded-md';

  const hasValidUrl = Boolean(avatarUrl && avatarUrl.trim().length > 0 && !imgError);
  const spec = getPortraitSpec(name, initials);

  return (
    <div
      className={`${sizeClass} relative overflow-hidden shrink-0 select-none border border-slate-200/90 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-800`}
      data-tone={tone}
    >
      {hasValidUrl ? (
        <img
          src={avatarUrl!}
          alt={name ? `${name} 头像` : initials}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <EditorialSvgPortrait spec={spec} title={name ? `${name} 肖像` : initials} />
      )}
    </div>
  );
}
