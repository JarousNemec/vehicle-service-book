'use client';

import React, { useEffect } from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import styles from './Toast.module.scss';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
  duration?: number;
}

const toastConfig = {
  success: {
    icon: CheckCircle,
  },
  error: {
    icon: AlertCircle,
  },
  info: {
    icon: Info,
  },
  warning: {
    icon: AlertTriangle,
  },
};

export default function Toast({ message, type, onClose, duration = 4000 }: ToastProps) {
  const config = toastConfig[type];
  const Icon = config.icon;

  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const toastClasses = [
    styles.toast,
    styles[`toast--${type}`]
  ].join(' ');

  return (
    <div className={toastClasses}>
      <Icon className={styles.toast__icon} size={20} />
      <p className={styles.toast__message}>{message}</p>
      <button
        onClick={onClose}
        className={styles.toast__close}
        aria-label="Zavřít"
      >
        <X size={18} />
      </button>
    </div>
  );
}
