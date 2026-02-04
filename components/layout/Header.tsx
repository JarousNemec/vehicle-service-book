'use client';

import Link from 'next/link';
import { Home } from 'lucide-react';
import styles from './Header.module.scss';

interface HeaderProps {
  title?: string;
  showHomeButton?: boolean;
}

export default function Header({ title = 'Kniha vozidel', showHomeButton = false }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles['header__container']}>
        <h1 className={styles['header__title']}>
          {showHomeButton && (
            <Link
              href="/"
              className={styles['header__home-button']}
              aria-label="Domů"
            >
              <Home size={24} />
            </Link>
          )}
          {title}
        </h1>
      </div>
    </header>
  );
}
