'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import styles from './BackButton.module.scss';

interface BackButtonProps {
  label?: string;
  className?: string;
}

export default function BackButton({ label = 'Zpět', className = '' }: BackButtonProps) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      className={`${styles['back-button']} ${className}`}
    >
      <span className={styles['back-button__icon']}>
        <ArrowLeft size={20} />
      </span>
      {label}
    </button>
  );
}
