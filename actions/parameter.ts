'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { complexityLevels, effortDistributionItems, onsiteOffshoreItems } from '@/lib/db/schema';
import { sumsTo100 } from '@/lib/estimation/validation';
import { getOrCreateGlobalParameters } from '@/lib/queries/parameters';

function requiredString(formData: FormData, key: string): string {
  const raw = formData.get(key);
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new Error(`"${key}" không được để trống`);
  }
  return raw.trim();
}

function requiredNumber(formData: FormData, key: string): number {
  const raw = formData.get(key);
  const value = Number(raw);
  if (raw === null || raw === '' || Number.isNaN(value)) {
    throw new Error(`"${key}" phải là một số hợp lệ`);
  }
  return value;
}

function nextIndex(items: Array<{ index: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.index), 0) + 1;
}

// ---------------------------------------------------------------------------
// Complexity Levels (US-001, AC-004: WBS Point must be > 0)
// ---------------------------------------------------------------------------

export async function addComplexityLevel(formData: FormData): Promise<void> {
  const name = requiredString(formData, 'name');
  const wbsPoint = requiredNumber(formData, 'wbsPoint');
  if (wbsPoint <= 0) throw new Error('WBS Point phải lớn hơn 0');

  const parameters = await getOrCreateGlobalParameters();

  await db.insert(complexityLevels).values({
    parameterId: parameters.id,
    index: nextIndex(parameters.complexityLevels),
    name,
    wbsPoint,
  });

  revalidatePath('/admin/parameters');
}

export async function updateComplexityLevel(id: string, formData: FormData): Promise<void> {
  const name = requiredString(formData, 'name');
  const wbsPoint = requiredNumber(formData, 'wbsPoint');
  if (wbsPoint <= 0) throw new Error('WBS Point phải lớn hơn 0');

  await db.update(complexityLevels).set({ name, wbsPoint }).where(eq(complexityLevels.id, id));

  revalidatePath('/admin/parameters');
}

export async function deleteComplexityLevel(id: string): Promise<void> {
  await db.delete(complexityLevels).where(eq(complexityLevels.id, id));

  revalidatePath('/admin/parameters');
}

// ---------------------------------------------------------------------------
// Effort Distribution (US-002, BR-005: percentages must sum to 100)
// ---------------------------------------------------------------------------

export async function addEffortDistributionItem(formData: FormData): Promise<void> {
  const process = requiredString(formData, 'process');
  const percentage = requiredNumber(formData, 'percentage');

  const parameters = await getOrCreateGlobalParameters();
  const nextPercentages = [...parameters.effortDistributionItems.map((item) => item.percentage), percentage];
  if (!sumsTo100(nextPercentages)) {
    throw new Error('Tổng phần trăm phân bổ effort phải bằng 100%');
  }

  await db.insert(effortDistributionItems).values({
    parameterId: parameters.id,
    index: nextIndex(parameters.effortDistributionItems),
    process,
    percentage,
  });

  revalidatePath('/admin/parameters');
}

export async function updateEffortDistributionItem(id: string, formData: FormData): Promise<void> {
  const process = requiredString(formData, 'process');
  const percentage = requiredNumber(formData, 'percentage');

  const parameters = await getOrCreateGlobalParameters();
  const nextPercentages = parameters.effortDistributionItems.map((item) => (item.id === id ? percentage : item.percentage));
  if (!sumsTo100(nextPercentages)) {
    throw new Error('Tổng phần trăm phân bổ effort phải bằng 100%');
  }

  await db.update(effortDistributionItems).set({ process, percentage }).where(eq(effortDistributionItems.id, id));

  revalidatePath('/admin/parameters');
}

export async function deleteEffortDistributionItem(id: string): Promise<void> {
  const parameters = await getOrCreateGlobalParameters();
  const remaining = parameters.effortDistributionItems.filter((item) => item.id !== id);
  if (remaining.length > 0 && !sumsTo100(remaining.map((item) => item.percentage))) {
    throw new Error('Tổng phần trăm phân bổ effort phải bằng 100% sau khi xoá');
  }

  await db.delete(effortDistributionItems).where(eq(effortDistributionItems.id, id));

  revalidatePath('/admin/parameters');
}

// ---------------------------------------------------------------------------
// Onsite/Offshore (US-003, BR-006: percentages must sum to 100)
// ---------------------------------------------------------------------------

export async function addOnsiteOffshoreItem(formData: FormData): Promise<void> {
  const site = requiredString(formData, 'site');
  const value = requiredNumber(formData, 'value');
  const remarksRaw = formData.get('remarks');
  const remarks = typeof remarksRaw === 'string' ? remarksRaw.trim() : '';

  const parameters = await getOrCreateGlobalParameters();
  const nextValues = [...parameters.onsiteOffshoreItems.map((item) => item.value), value];
  if (!sumsTo100(nextValues)) {
    throw new Error('Tổng phần trăm onsite/offshore phải bằng 100%');
  }

  await db.insert(onsiteOffshoreItems).values({
    parameterId: parameters.id,
    index: nextIndex(parameters.onsiteOffshoreItems),
    site,
    value,
    remarks,
  });

  revalidatePath('/admin/parameters');
}

export async function updateOnsiteOffshoreItem(id: string, formData: FormData): Promise<void> {
  const site = requiredString(formData, 'site');
  const value = requiredNumber(formData, 'value');
  const remarksRaw = formData.get('remarks');
  const remarks = typeof remarksRaw === 'string' ? remarksRaw.trim() : '';

  const parameters = await getOrCreateGlobalParameters();
  const nextValues = parameters.onsiteOffshoreItems.map((item) => (item.id === id ? value : item.value));
  if (!sumsTo100(nextValues)) {
    throw new Error('Tổng phần trăm onsite/offshore phải bằng 100%');
  }

  await db.update(onsiteOffshoreItems).set({ site, value, remarks }).where(eq(onsiteOffshoreItems.id, id));

  revalidatePath('/admin/parameters');
}

export async function deleteOnsiteOffshoreItem(id: string): Promise<void> {
  const parameters = await getOrCreateGlobalParameters();
  const remaining = parameters.onsiteOffshoreItems.filter((item) => item.id !== id);
  if (remaining.length > 0 && !sumsTo100(remaining.map((item) => item.value))) {
    throw new Error('Tổng phần trăm onsite/offshore phải bằng 100% sau khi xoá');
  }

  await db.delete(onsiteOffshoreItems).where(eq(onsiteOffshoreItems.id, id));

  revalidatePath('/admin/parameters');
}
