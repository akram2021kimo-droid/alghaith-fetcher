import type {DownloadedFileRecord, Product, SallaItem} from '../types';

export function formatProductClipboardText(product: Product): string {
  const lines = [`اسم المنتج: ${product.name}`, `السعر: ${product.price} ${product.currency}`];
  if (product.previousPrice !== undefined && product.previousPrice !== null) {
    lines.push(`السعر السابق: ${product.previousPrice} ${product.currency}`);
  }
  if (product.salePrice !== undefined && product.salePrice !== null) {
    lines.push(`سعر التخفيض: ${product.salePrice} ${product.currency}`);
  }
  lines.push(`المتجر: ${product.storeName}`);
  lines.push(`القسم: ${product.categoryName}`);
  lines.push(`التفاصيل:\n${product.description}`);
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateSallaCsvContent(items: SallaItem[]): string {
  const headers = [
    'أسم المنتج',
    'تصنيف المنتج',
    'سعر المنتج',
    'السعر قبل التخفيض',
    'الوصف',
    'المتجر المصدر',
    'روابط الصور',
  ];

  const rows = items.map((item) => [
    escapeCsvCell(item.name),
    escapeCsvCell(item.categoryName),
    escapeCsvCell(item.price),
    escapeCsvCell(item.previousPrice),
    escapeCsvCell(item.description),
    escapeCsvCell(item.storeName),
    escapeCsvCell(item.images.join(' | ')),
  ]);

  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function downloadSallaCsv(items: SallaItem[]): DownloadedFileRecord {
  const csv = generateSallaCsvContent(items);
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `alghaith-salla-products-${dateTag}.csv`;
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2500);

  const dataUrl = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;

  return {
    id: `csv-${Date.now()}`,
    fileName,
    fileType: 'csv',
    productName: `ملف سلة (${items.length} منتج)`,
    qualityLabel: 'CSV / Excel',
    previewDataUrl: dataUrl,
    downloadedAt: new Date().toISOString(),
  };
}

export function formatSallaQueueClipboard(items: SallaItem[]): string {
  return items
    .map((item, index) => {
      const parts = [
        `--- منتج ${index + 1} ---`,
        `الاسم: ${item.name}`,
        `التصنيف: ${item.categoryName}`,
        `السعر: ${item.price} ر.س`,
      ];
      if (item.previousPrice.trim()) {
        parts.push(`السعر السابق: ${item.previousPrice} ر.س`);
      }
      parts.push(`الوصف: ${item.description}`);
      return parts.join('\n');
    })
    .join('\n\n');
}
