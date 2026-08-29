import type { ReactNode } from 'react';

import { AppShell } from '@/components/app-shell';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell roleLabel="Admin" navLinks={[{ href: '/admin/parameters', label: 'Parameters' }]}>
      {children}
    </AppShell>
  );
}
