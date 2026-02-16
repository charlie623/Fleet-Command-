import React from 'react';

interface IconButtonProps {
  children: React.ReactNode;
  onClick?: (e?: React.MouseEvent) => void;
  onMouseDown?: (e?: React.MouseEvent) => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
}

export default function IconButton({ 
  children, 
  onClick, 
  onMouseDown,
  size = 'md',
  variant = 'light',
  disabled = false,
  type = 'button',
  className = ''
}: IconButtonProps) {
  const baseClasses = 'transition-colors';
  
  const sizeClasses = {
    sm: 'p-1',
    md: 'p-2', 
    lg: 'p-3'
  };

  const variantClasses = {
    light: 'text-gray-400 hover:text-gray-600',
    dark: 'text-gray-100 hover:text-gray-300'
  };

  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : '';

  return (
    <button
      type={type}
      onClick={onClick}
      onMouseDown={onMouseDown}
      disabled={disabled}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${disabledClasses} ${className}`}
    >
      {children}
    </button>
  );
} 