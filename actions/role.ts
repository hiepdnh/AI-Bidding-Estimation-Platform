'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { isRole, ROLE_COOKIE } from '@/lib/role';

/** AC-001: role selector — no auth, just a cookie flag, redirect to the matching layout. */
export async function selectRole(formData: FormData): Promise<void> {
  const role = formData.get('role');
  if (typeof role !== 'string' || !isRole(role)) {
    throw new Error('Invalid role');
  }
  cookies().set(ROLE_COOKIE, role, { path: '/', sameSite: 'lax' });
  redirect(role === 'admin' ? '/admin/parameters' : '/pm/bids');
}
