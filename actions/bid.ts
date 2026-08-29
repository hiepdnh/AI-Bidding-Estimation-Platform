'use server';

import { redirect } from 'next/navigation';

import { db } from '@/lib/db';
import { bids } from '@/lib/db/schema';

function stringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

/** US-006/AC-005: create a bid from the new-bid form, then redirect into its workspace. */
export async function createBid(formData: FormData): Promise<void> {
  const title = stringField(formData, 'title');
  if (!title) throw new Error('Tên bid là bắt buộc');

  const [created] = await db
    .insert(bids)
    .values({
      title,
      documentCode: stringField(formData, 'documentCode'),
      version: stringField(formData, 'version') || '1.0',
      effectiveDate: stringField(formData, 'effectiveDate'),
      pic: stringField(formData, 'pic'),
      reviewer: stringField(formData, 'reviewer'),
    })
    .returning();

  redirect(`/pm/bids/${created.id}`);
}
