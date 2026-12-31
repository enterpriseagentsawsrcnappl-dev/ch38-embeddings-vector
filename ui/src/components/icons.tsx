// Small inline SVG icons. No external icon font or CDN.
import type { SVGProps } from 'react';

export type IconName = 'overview' | 'api' | 'glossary' | 'about' | 'tools' | 'code' | 'learn' | 'menu' | 'knowledge';

const PATHS: Record<IconName, string> = {
  overview: 'M3 12l9-8 9 8M5 10v10h14V10',
  api: 'M8 6l-5 6 5 6M16 6l5 6-5 6M14 4l-4 16',
  knowledge: 'M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2zM4 19h14',
  glossary: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM8 8h6M8 12h6',
  about: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5v.5',
  tools: 'M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.6-.6-.6-2.6z',
  code: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14',
  learn: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  menu: 'M4 7h16M4 12h16M4 17h16',
};

export function Icon({ name, size = 18, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="icon" {...rest}>
      <path d={PATHS[name]} />
    </svg>
  );
}
