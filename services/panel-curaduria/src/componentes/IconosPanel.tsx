import type { SVGProps } from 'react';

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

export function BandejaIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 13 6 5h12l2 8v6H4v-6Z" />
      <path d="M4 13h5l1 2h4l1-2h5" />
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

export function SalirIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 8 6 12l4 4M6 12h9" />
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

export function EscudoIcono(props: Props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
