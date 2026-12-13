import { WorkspaceLink as Link } from '@/components/layout/WorkspaceLink';
import { BrandMark } from './BrandMark';
import { BrandWordmark } from './BrandWordmark';

export function Brand({ href = '/' }: { href?: string }) {
  return <Link href={href} aria-label="Umbra, inicio" className="brand-link inline-flex min-h-11 items-center gap-2">
    <BrandMark />
    <BrandWordmark />
  </Link>;
}
