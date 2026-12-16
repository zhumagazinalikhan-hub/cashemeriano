'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS: { href: string; label: string; soon?: boolean }[] = [
  { href: '/', label: 'Обзор' },
  { href: '/products', label: 'Товары' },
  { href: '/content', label: 'Контент сайта' },
  { href: '/team', label: 'Команда' },
  { href: '#', label: 'Заказы', soon: true },
  { href: '#', label: 'Партнёры B2B', soon: true },
  { href: '#', label: 'Поддержка', soon: true },
];

export default function Nav() {
  const path = usePathname();
  return (
    <>
      {ITEMS.map((i) => {
        const active = i.href === '/' ? path === '/' : i.href !== '#' && path.startsWith(i.href);
        return i.soon ? (
          <span key={i.label} className="nav" aria-disabled="true">
            {i.label} <span className="soon">скоро</span>
          </span>
        ) : (
          <Link key={i.label} href={i.href} className="nav" aria-current={active ? 'page' : undefined}>
            {i.label}
          </Link>
        );
      })}
    </>
  );
}
