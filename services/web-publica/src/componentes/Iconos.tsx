import type { SVGProps } from 'react';
import type { Reino } from '../api/tipos';

type Props = SVGProps<SVGSVGElement>;

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function HojaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M20 4c0 8-5.5 13-12 13H4c0-8 5.5-13 12-13h4Z" />
      <path d="M4 21c1.5-6 5.5-10 11-13" />
    </svg>
  );
}

export function BuscarIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

export function CerrarIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function FlechaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function DadoIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="9" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArbolIcono(props: Props) {
  return (
    <svg {...base} strokeWidth={1.5} {...props}>
      <path d="M12 3 6.5 10h3L5 16h14l-4.5-6h3L12 3Z" />
      <path d="M12 16v5M9 21h6" />
    </svg>
  );
}

export function AguaIcono(props: Props) {
  return (
    <svg {...base} strokeWidth={1.5} {...props}>
      <path d="M12 3c3 3.8 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 9 6.8 12 3Z" />
      <path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5" />
    </svg>
  );
}

export function OlaIcono(props: Props) {
  return (
    <svg {...base} strokeWidth={1.5} {...props}>
      <path d="M3 9c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1.5 3-1.5" />
      <path d="M3 14c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1.5 3-1.5" />
      <path d="M3 19c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1.5 3-1.5" />
    </svg>
  );
}

export function PinIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function BrilloIcono(props: Props) {
  return (
    <svg {...base} strokeWidth={1.6} {...props}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

export function MenuIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CorazonIcono({ relleno = false, ...props }: Props & { relleno?: boolean }) {
  return (
    <svg {...base} fill={relleno ? 'currentColor' : 'none'} {...props}>
      <path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z" />
    </svg>
  );
}

export function MarcadorIcono({ relleno = false, ...props }: Props & { relleno?: boolean }) {
  return (
    <svg {...base} fill={relleno ? 'currentColor' : 'none'} {...props}>
      <path d="M6 3h12v18l-6-4.5L6 21V3Z" />
    </svg>
  );
}

export function BrujulaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </svg>
  );
}

export function PersonasIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.9M18 14.8c2 .7 3 2.4 3 4.2" />
    </svg>
  );
}

export function CalendarioIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <rect x="3.5" y="5" width="17" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

export function EnlaceExternoIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M14 4h6v6M20 4l-8.5 8.5" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </svg>
  );
}

export function ChevronIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function LibroIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
    </svg>
  );
}

export function CamaraIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7h3l2-3h6l2 3h3v13H4V7Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function HuellaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M8.5 9.5c0 2-1.5 3.5-2.5 3.5S4 12 4 10s1-4 2.5-4 2 1.5 2 3.5Z" />
      <path d="M20 9.5c0 2-1 3.5-2.5 3.5S15 11.5 15 9.5s.5-3.5 2-3.5S20 7.5 20 9.5Z" />
      <path d="M14.5 4.5C14.5 6 13.5 7 12 7s-2.5-1-2.5-2.5S10.5 2 12 2s2.5 1 2.5 2.5Z" />
      <path d="M12 13c3 0 5.5 2 5.5 4.5S15.5 22 12 22s-5.5-2-5.5-4.5S9 13 12 13Z" />
    </svg>
  );
}

export function SetaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 12a8 8 0 0 1 16 0H4Z" />
      <path d="M9 12c0 4 0 7 3 7s3-3 3-7" />
    </svg>
  );
}

export function GotaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3Z" />
      <path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5" />
    </svg>
  );
}

export function BacteriaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="9" r="4" />
      <circle cx="16" cy="15" r="3" />
      <circle cx="7" cy="17" r="2" />
      <path d="M13 6h2M18 9v2M5 12H3M18 20v1" />
    </svg>
  );
}

export function IconoReino({ reino, ...props }: Props & { reino: Reino }) {
  switch (reino) {
    case 'animalia':
      return <HuellaIcono {...props} />;
    case 'plantae':
      return <HojaIcono {...props} />;
    case 'fungi':
      return <SetaIcono {...props} />;
    case 'protista':
      return <GotaIcono {...props} />;
    case 'monera':
      return <BacteriaIcono {...props} />;
  }
}
