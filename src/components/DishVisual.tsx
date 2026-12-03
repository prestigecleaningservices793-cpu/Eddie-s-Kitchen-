import { useState } from 'react';
import { Utensils } from 'lucide-react';
import type { IllustrationKey } from '../types';

interface DishVisualProps {
  imageUrl?: string;
  illustrationKey?: IllustrationKey;
  name: string;
  className?: string;
}

function DishSvgIllustration({
  illustrationKey,
  name,
}: {
  illustrationKey: IllustrationKey;
  name: string;
}) {
  if (illustrationKey === 'beans') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#EFE8D8] p-6">
        <svg
          viewBox="0 0 240 180"
          className="h-36 w-48 drop-shadow-sm"
          role="img"
          aria-label={`${name} illustration`}
        >
          <ellipse cx="120" cy="104" rx="82" ry="44" fill="#14452F" />
          <ellipse cx="120" cy="96" rx="76" ry="38" fill="#FAF7F0" stroke="#C5962C" strokeWidth="2.5" />
          <ellipse cx="120" cy="96" rx="64" ry="30" fill="#B84B28" opacity="0.92" />
          <ellipse cx="94" cy="92" rx="9" ry="5.5" transform="rotate(-18 94 92)" fill="#F3E5D0" />
          <ellipse cx="116" cy="84" rx="9" ry="5.5" transform="rotate(14 116 84)" fill="#EAD5B8" />
          <ellipse cx="142" cy="94" rx="9" ry="5.5" transform="rotate(-10 142 94)" fill="#F3E5D0" />
          <ellipse cx="106" cy="105" rx="9" ry="5.5" transform="rotate(22 106 105)" fill="#EAD5B8" />
          <ellipse cx="131" cy="106" rx="9" ry="5.5" transform="rotate(-24 131 106)" fill="#F3E5D0" />
          <circle cx="122" cy="95" r="4" fill="#14452F" />
          <circle cx="152" cy="89" r="3" fill="#C5962C" />
          <circle cx="88" cy="102" r="3" fill="#C5962C" />
        </svg>
        <span className="mt-1 text-xs font-medium tracking-wide text-[#52635A]">
          Traditional Honey Beans
        </span>
      </div>
    );
  }

  if (illustrationKey === 'swallow') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#EFE8D8] p-6">
        <svg
          viewBox="0 0 240 180"
          className="h-36 w-48 drop-shadow-sm"
          role="img"
          aria-label={`${name} illustration`}
        >
          <ellipse cx="120" cy="112" rx="84" ry="38" fill="#FAF7F0" stroke="#D9CFB8" strokeWidth="2" />
          <ellipse cx="120" cy="108" rx="68" ry="29" fill="#F2ECE0" />
          {/* Semolina mound */}
          <ellipse cx="98" cy="96" rx="34" ry="26" fill="#FDFBF7" stroke="#E4DCC8" strokeWidth="1.5" />
          <path d="M72 95 Q98 76 124 95" fill="none" stroke="#EAE3D2" strokeWidth="2" />
          {/* Golden Eba mound */}
          <ellipse cx="144" cy="101" rx="31" ry="23" fill="#E8C66D" stroke="#C5962C" strokeWidth="1.5" />
          <path d="M122 100 Q144 84 166 100" fill="none" stroke="#D3A73D" strokeWidth="2" />
          {/* Leaf garnish */}
          <path d="M116 74 Q124 62 132 74 Q124 80 116 74Z" fill="#14452F" />
        </svg>
        <span className="mt-1 text-xs font-medium tracking-wide text-[#52635A]">
          Hand-Turned Semolina &amp; Eba
        </span>
      </div>
    );
  }

  if (illustrationKey === 'spaghetti') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#EFE8D8] p-6">
        <svg
          viewBox="0 0 240 180"
          className="h-36 w-48 drop-shadow-sm"
          role="img"
          aria-label={`${name} illustration`}
        >
          <ellipse cx="120" cy="112" rx="84" ry="40" fill="#14452F" />
          <ellipse cx="120" cy="104" rx="76" ry="34" fill="#FAF7F0" stroke="#C5962C" strokeWidth="2.5" />
          <path
            d="M72 104 C86 80, 154 80, 168 104 C150 120, 90 120, 72 104 Z"
            fill="#D85B2B"
            opacity="0.9"
          />
          <path d="M80 100 Q120 84 160 100" fill="none" stroke="#F4B942" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M85 107 Q122 92 155 107" fill="none" stroke="#F4B942" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M92 94 Q120 82 148 94" fill="none" stroke="#F7CE68" strokeWidth="3" strokeLinecap="round" />
          <circle cx="105" cy="95" r="3.5" fill="#14452F" />
          <circle cx="136" cy="100" r="3.5" fill="#14452F" />
          <circle cx="120" cy="89" r="3" fill="#B91C1C" />
        </svg>
        <span className="mt-1 text-xs font-medium tracking-wide text-[#52635A]">
          Spiced Nigerian Spaghetti
        </span>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#EFE8D8] p-6 text-[#14452F]">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C5962C]/40 bg-[#FAF7F0]">
        <Utensils className="h-6 w-6 text-[#14452F]" />
      </div>
      <span className="mt-3 text-sm font-medium text-[#13241B]">{name}</span>
    </div>
  );
}

export function DishVisual({ imageUrl, illustrationKey = 'default', name, className = '' }: DishVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(imageUrl && !imgFailed);

  return (
    <div className={`relative overflow-hidden bg-[#EFE8D8] ${className}`}>
      {showPhoto ? (
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <DishSvgIllustration illustrationKey={illustrationKey} name={name} />
      )}
    </div>
  );
}
