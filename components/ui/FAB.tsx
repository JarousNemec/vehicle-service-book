'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import styles from './FAB.module.scss';

interface FABProps {
  icon: LucideIcon;
  onClick: () => void;
  label: string;
  variant?: 'primary' | 'success';
}

export default function FAB({ icon: Icon, onClick, label, variant = 'primary' }: FABProps) {
  const fabClasses = [
    styles.fab,
    styles[`fab--${variant}`]
  ].join(' ');

  return (
    <button
      onClick={onClick}
      className={fabClasses}
      aria-label={label}
      title={label}
    >
      <Icon size={28} strokeWidth={2.5} />
    </button>
  );
}
