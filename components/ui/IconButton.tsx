import React from 'react';
import styles from './IconButton.module.scss';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon: React.ReactNode;
  ariaLabel: string;
}

export default function IconButton({
  variant = 'secondary',
  size = 'md',
  icon,
  ariaLabel,
  className = '',
  disabled,
  ...props
}: IconButtonProps) {
  const buttonClasses = [
    styles.iconButton,
    styles[`iconButton--${variant}`],
    styles[`iconButton--${size}`],
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      className={buttonClasses}
      disabled={disabled}
      aria-label={ariaLabel}
      {...props}
    >
      {icon}
    </button>
  );
}
