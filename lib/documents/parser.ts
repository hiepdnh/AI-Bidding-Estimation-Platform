import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import * as XLSX from 'xlsx';

export type SupportedFileType = 'pdf' | 'docx' | 'xlsx' | 'xls';

const EXTENSION_MAP: Record<string, SupportedFileType> = {
  '.pdf': 'pdf',
  '.docx': 'docx',
  '.xlsx': 'xlsx',
  '.xls': 'xls',
};

/** Returns the supported type for a file name, or null if the extension isn't PDF/DOCX/Excel (AC-006). */
export function detectFileType(fileName: string): SupportedFileType | null {
  const extension = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  return EXTENSION_MAP[extension] ?? null;
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

function extractExcelText(buffer: Buffer): string {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames.map((sheetName) => {
    const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
    return `--- Sheet: ${sheetName} ---\n${csv}`;
  }).join('\n\n');
}

/** Extracts plain text from an uploaded PDF/DOCX/XLSX/XLS buffer (Sprint 3 tasks 3.5-3.7). */
export async function extractText(fileType: SupportedFileType, buffer: Buffer): Promise<string> {
  switch (fileType) {
    case 'pdf':
      return extractPdfText(buffer);
    case 'docx':
      return extractDocxText(buffer);
    case 'xlsx':
    case 'xls':
      return extractExcelText(buffer);
  }
}
