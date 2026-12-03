/** Brands recently added to the site. Remove a name once it's no longer new. */
const NEW_BRANDS = new Set(['Trampolines Direct']);

export function isNewBrand(name: string): boolean {
  return NEW_BRANDS.has(name);
}

export default function NewBadge({ className = '', large = false }: { className?: string; large?: boolean }) {
  const size = large ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';
  return (
    <span className={`inline-block rounded-full bg-[#ffc93c] ${size} align-middle font-bold uppercase leading-4 tracking-wide text-black ${className}`}>
      New
    </span>
  );
}
