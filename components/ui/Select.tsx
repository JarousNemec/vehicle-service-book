import React from 'react';
import styles from './Select.module.scss';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  label: string;
  error?: string;
  options: SelectOption[];
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

export default function Select({
  label,
  error,
  options,
  className = '',
  ...props
}: SelectProps) {
  const selectClasses = [
    styles.select__input,
    error ? styles['select__input--error'] : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={styles.select}>
      <label className={styles.select__label}>
        {label}
        {props.required && <span className={styles.select__required}>*</span>}
      </label>
      <select className={selectClasses} {...props}>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className={styles.select__error}>{error}</span>}
    </div>
  );
}
