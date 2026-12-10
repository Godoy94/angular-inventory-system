import { Product, StockStatus } from './models';

export function stockStatus(product: Pick<Product, 'stock' | 'minStock'>): StockStatus {
  if (product.stock <= 0) return 'ruptura';
  if (product.stock <= product.minStock) return 'baixo';
  return 'ok';
}

export const STATUS_LABELS: Record<StockStatus, string> = {
  ok: 'Normal',
  baixo: 'Estoque baixo',
  ruptura: 'Ruptura',
};

/** Margem sobre o preço de venda, em percentual (ex.: 25 = 25%). */
export function marginPercent(costPrice: number, salePrice: number): number {
  if (!salePrice || salePrice <= 0) return 0;
  return ((salePrice - costPrice) / salePrice) * 100;
}

/** Markup sobre o custo, em percentual. */
export function markupPercent(costPrice: number, salePrice: number): number {
  if (!costPrice || costPrice <= 0) return 0;
  return ((salePrice - costPrice) / costPrice) * 100;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
