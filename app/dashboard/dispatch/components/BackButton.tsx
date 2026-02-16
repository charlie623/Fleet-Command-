'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function BackButton() {
  const router = useRouter();
  const [hasHistory, setHasHistory] = useState(false);

  useEffect(() => {
    // Check if there's meaningful history to go back to
    // history.length > 1 means there's at least one previous entry
    // We also check if the referrer is from our own domain
    const referrer = document.referrer;
    const isInternalReferrer = Boolean(referrer && new URL(referrer).origin === window.location.origin);
    setHasHistory(window.history.length > 1 && isInternalReferrer);
  }, []);

  const handleBack = () => {
    if (hasHistory) {
      router.back();
    } else {
      // Fallback to home if no valid history
      router.push('/');
    }
  };

  return (
    <button
      onClick={handleBack}
      className="fixed top-6 left-6 z-50 p-2 ios-fixed-bg backdrop-blur-sm rounded-full shadow-lg hover:bg-card transition-colors duration-200 border border-border"
      aria-label="Go back"
    >
      <ArrowLeft className="w-5 h-5 text-foreground" />
    </button>
  );
} 
