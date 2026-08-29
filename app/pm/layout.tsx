import type { ReactNode } from 'react';

import { AppShell } from '@/components/app-shell';

export default function PMLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell roleLabel="PM" navLinks={[{ href: '/pm/bids', label: 'Bids' }]}>
      {children}
    </AppShell>
  );
}
