import { FavoriteDesignItem } from '../types/catalog';

const DEFAULT_WHATSAPP_NUMBER = '923218748873';

function getWhatsAppNumber(): string {
  const raw =
    import.meta.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    DEFAULT_WHATSAPP_NUMBER;
  return String(raw).replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_NUMBER;
}

function cleanField(value: string, maxLen = 120): string {
  return String(value || '')
    .replace(/[\r\n\t\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export interface WhatsAppDesignParams {
  category: string;
  catalog: string;
  color: string;
  designCode: string;
  width?: string;
  length?: string;
}

export function buildWhatsAppOrderUrl(params: WhatsAppDesignParams): string {
  const number = getWhatsAppNumber();
  const category = cleanField(params.category);
  const catalog = cleanField(params.catalog);
  const color = cleanField(params.color);
  const designCode = cleanField(params.designCode, 40);
  const measurementParts = [
    params.width ? `Width: ${cleanField(params.width, 60)}` : '',
    params.length ? `Length: ${cleanField(params.length, 40)}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const measureSuffix = measurementParts ? ` (${measurementParts})` : '';
  const message = `Hi, I'm interested in: Category: ${category}, Catalog: ${catalog}, Color: ${color}, Design: ${designCode}${measureSuffix}. Please share price and availability.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppSampleUrl(params: WhatsAppDesignParams): string {
  const number = getWhatsAppNumber();
  const category = cleanField(params.category);
  const catalog = cleanField(params.catalog);
  const color = cleanField(params.color);
  const designCode = cleanField(params.designCode, 40);
  const widthSuffix = params.width ? ` (Width: ${cleanField(params.width, 60)})` : '';
  const message = `Hi, I'd like to request a sample for: Category: ${category}, Catalog: ${catalog}, Color: ${color}, Design: ${designCode}${widthSuffix}. Please share sample availability and dispatch details.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppFavoritesUrl(favorites: FavoriteDesignItem[]): string {
  const number = getWhatsAppNumber();
  const lines = favorites.slice(0, 30).map(
    (item, index) =>
      `${index + 1}. Category: ${cleanField(item.categoryName)}, Catalog: ${cleanField(
        item.catalogName
      )}, Color: ${cleanField(item.colorName)}, Design: ${cleanField(item.designCode, 40)}`
  );
  const message = `Hi Samar Tex, I'm interested in the following saved designs:\n\n${lines.join(
    '\n'
  )}\n\nPlease share price and availability.`.slice(0, 2000);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppGeneralUrl(message: string): string {
  const number = getWhatsAppNumber();
  const safeMsg = cleanField(message, 600);
  return `https://wa.me/${number}?text=${encodeURIComponent(safeMsg)}`;
}
