import React from 'react';

interface SpaLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

const BASE = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');

export const toCanonicalHref = (to: string): string => {
  const isGhPages = typeof window !== 'undefined' && window.location.pathname.startsWith('/Onearth');
  const prefix = isGhPages ? '/Onearth' : (BASE || '');
  let clean = to.startsWith('/') ? to : `/${to}`;
  if (clean !== '/' && !clean.includes('?') && !clean.includes('#') && !clean.endsWith('/') && !/\.[a-z0-9]+$/i.test(clean)) {
    clean += '/';
  }
  return `${prefix}${clean}`;
};

/**
 * Semantic <a href="..."> link for SEO crawlers + instant SPA navigation on normal left click.
 * Supports Ctrl/Cmd+Click, middle click, and right-click "Open in new tab" natively.
 */
export const SpaLink: React.FC<SpaLinkProps> = ({ to, onNavigate, onClick, children, ...rest }) => {
  const href = toCanonicalHref(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
