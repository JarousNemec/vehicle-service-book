'use client';

import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import styles from './VehicleSearchBar.module.scss';

interface VehicleSearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}

export default function VehicleSearchBar({
  onSearch,
  placeholder = 'Hledat vozidlo...',
}: VehicleSearchBarProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, 300); // Debounce delay

    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
    <div className={styles.searchBar}>
      <Search className={styles.searchBar__icon} size={20} />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className={styles.searchBar__input}
      />
    </div>
  );
}
