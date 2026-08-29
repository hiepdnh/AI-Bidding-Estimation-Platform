export type Role = 'admin' | 'pm';

export const ROLE_COOKIE = 'role';

export function isRole(value: string | undefined): value is Role {
  return value === 'admin' || value === 'pm';
}
