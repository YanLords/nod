import { productName } from '../../shared/brand.ts';

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand-glyph ${small ? 'brand-glyph-small' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1" />
        <circle cx="25" cy="7" r="2" fill="currentColor" />
      </svg>
    </span>
  );
}

export function BrandLogo() {
  return <img src="/logo-symbol.svg" alt={productName} className="brand-logo" />;
}
