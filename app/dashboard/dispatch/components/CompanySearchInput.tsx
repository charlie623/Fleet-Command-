'use client';

import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { CANONICAL_VENDORS } from '@/lib/data/vendors';

interface CompanySearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
}

export function CompanySearchInput({
  value,
  onChange,
  placeholder = 'Company name',
  id,
}: CompanySearchInputProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter vendors based on current input
  const filteredVendors = value.trim().length >= 1
    ? CANONICAL_VENDORS.filter(v =>
        v.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 12)
    : CANONICAL_VENDORS.slice(0, 12);

  const handleSelect = (vendor: string) => {
    onChange(vendor);
    setShowDropdown(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={containerRef} className="relative">
      <Input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setShowDropdown(true)}
        placeholder={placeholder}
      />

      {showDropdown && filteredVendors.length > 0 && (
        <div className="absolute z-20 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filteredVendors.map((vendor) => (
            <button
              key={vendor}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input blur before click registers
                handleSelect(vendor);
              }}
              className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted focus:bg-muted focus:outline-none"
            >
              {vendor}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
