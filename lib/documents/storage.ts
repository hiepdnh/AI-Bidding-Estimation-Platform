import fs from 'node:fs/promises';
import path from 'node:path';

const UPLOAD_ROOT = process.env.UPLOAD_DIR ?? './data/uploads';

/** Saves an uploaded file under data/uploads/{bidId}/ and returns the path relative to the repo root. */
export async function saveUploadedFile(bidId: string, originalFileName: string, buffer: Buffer): Promise<string> {
  const bidDir = path.join(UPLOAD_ROOT, bidId);
  await fs.mkdir(bidDir, { recursive: true });
  const safeName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = path.join(bidDir, `${Date.now()}-${safeName}`);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

export async function readUploadedFile(filePath: string): Promise<Buffer> {
  return fs.readFile(filePath);
}

export async function deleteUploadedFile(filePath: string): Promise<void> {
  await fs.rm(filePath, { force: true });
}
