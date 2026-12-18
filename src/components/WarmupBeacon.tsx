'use client';

import { useEffect } from 'react';

export function WarmupBeacon() {
  useEffect(() => {
    fetch('/api/ai/warmup', { cache: 'no-store' }).catch(() => {});
  }, []);
  return null;
}
