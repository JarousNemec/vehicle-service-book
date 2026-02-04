import React from 'react';
import styles from './Card.module.scss';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export default function Card({ children, className = '', onClick }: CardProps) {
  const Component = onClick ? 'button' : 'div';

  const cardClasses = [
    styles.card,
    onClick && styles['card--clickable'],
    className
  ].filter(Boolean).join(' ');

  return (
    <Component
      className={cardClasses}
      onClick={onClick}
    >
      {children}
    </Component>
  );
}
