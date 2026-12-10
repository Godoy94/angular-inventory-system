export type Unit = 'un' | 'kg' | 'cx' | 'fardo' | 'l';
export type MovementType = 'entrada' | 'saida' | 'ajuste';
export type StockStatus = 'ok' | 'baixo' | 'ruptura';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplierId: string;
  unit: Unit;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  createdAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt'>;

export interface Supplier {
  id: string;
  name: string;
  cnpj: string;
  contact: string;
  email: string;
  phone: string;
  city: string;
}

export type SupplierInput = Omit<Supplier, 'id'>;

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: MovementType;
  /** Quantidade informada (para ajuste, é o novo saldo contado). */
  quantity: number;
  /** Variação efetiva no estoque (positiva ou negativa). */
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface MovementInput {
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
}

export interface MovementResult {
  movement: StockMovement;
  product: Product;
}

export const CATEGORIES = [
  'Mercearia',
  'Bebidas',
  'Hortifrúti',
  'Açougue',
  'Laticínios',
  'Padaria',
  'Congelados',
  'Limpeza',
  'Higiene',
] as const;

export const UNITS: { value: Unit; label: string }[] = [
  { value: 'un', label: 'Unidade' },
  { value: 'kg', label: 'Quilo (kg)' },
  { value: 'l', label: 'Litro (L)' },
  { value: 'cx', label: 'Caixa' },
  { value: 'fardo', label: 'Fardo' },
];

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  entrada: 'Entrada',
  saida: 'Saída',
  ajuste: 'Ajuste',
};
