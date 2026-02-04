import React, { useRef, useEffect } from 'react';
import styles from './Textarea.module.scss';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  autoResize?: boolean;
}

export default function Textarea({
  label,
  error,
  autoResize = true,
  className = '',
  id,
  ...props
}: TextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputId = id || `textarea-${label.toLowerCase().replace(/\s+/g, '-')}`;

  useEffect(() => {
    if (autoResize && textareaRef.current) {
      const textarea = textareaRef.current;
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [props.value, autoResize]);

  const textareaClasses = [
    styles.textarea,
    error ? styles['textarea--error'] : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
        {props.required && <span className={styles.required}>*</span>}
      </label>
      <textarea
        ref={textareaRef}
        id={inputId}
        className={textareaClasses}
        rows={3}
        {...props}
      />
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
}
