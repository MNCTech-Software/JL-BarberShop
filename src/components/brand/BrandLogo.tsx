import { useId } from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Emblema circular da João Barbershop:
 * Fundo #121212, anel com "JOÃO BARBERSHOP", pontos laterais em #F5B800
 * e monograma central em formato de navalha estilizada em J (cabo branco + lâmina #F5B800).
 */
export function BrandLogo({ size = 48, className = "" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const topArcId = `jb-top-arc-${uid}`;
  const bottomArcId = `jb-bot-arc-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logo João Barbershop"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <path id={topArcId} d="M 22,60 A 38,38 0 1,1 98,60" />
        <path id={bottomArcId} d="M 19,60 A 41,41 0 1,0 101,60" />
      </defs>

      {/* Círculo escuro de contraste */}
      <circle cx="60" cy="60" r="58" fill="#121212" />
      <circle cx="60" cy="60" r="54.5" stroke="#F5B800" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="33" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1" />

      {/* Pontos laterais em amarelo-ouro */}
      <circle cx="17.5" cy="60" r="2.7" fill="#F5B800" />
      <circle cx="102.5" cy="60" r="2.7" fill="#F5B800" />

      {/* Texto circular JOÃO / BARBERSHOP */}
      <text
        fill="#FFFFFF"
        fontSize="10.2"
        fontWeight="800"
        letterSpacing="2.4"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          JOÃO
        </textPath>
      </text>
      <text
        fill="#E5E7EB"
        fontSize="8.8"
        fontWeight="700"
        letterSpacing="1.8"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          BARBERSHOP
        </textPath>
      </text>

      {/* Lâmina da navalha em amarelo-ouro (#F5B800) */}
      <path
        d="M 38 48.5 L 72 40.5 L 74.2 46.8 L 41.5 55.2 C 39.2 55.8 37.3 53.8 37.5 51.3 Z"
        fill="#F5B800"
      />
      <path d="M 41 53.4 L 72.5 45.6" stroke="#FEF08A" strokeWidth="1" strokeLinecap="round" />

      {/* Cabo branco estilizado em formato J */}
      <path
        d="M 67.5 43.5 L 67.5 67.5 C 67.5 76.2 61.5 81.5 53.2 81.5 C 45.8 81.5 41 76.8 41 70.2"
        stroke="#FFFFFF"
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Pino de articulação da navalha */}
      <circle cx="67.5" cy="44.2" r="3.4" fill="#121212" />
      <circle cx="67.5" cy="44.2" r="1.8" fill="#F5B800" />
    </svg>
  );
}
