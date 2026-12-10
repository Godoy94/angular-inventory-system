import { MovementInput, MovementResult, Product, ProductInput, StockMovement, Supplier, SupplierInput } from './models';
import { buildSeed, SEED_SUPPLIERS } from './seed';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface ApiResult {
  status: number;
  body: unknown;
}

const normalize = (v: string) => v.trim().toUpperCase();

/**
 * Backend simulado em memória. É uma classe pura (sem Angular) para facilitar os testes;
 * o interceptor HTTP apenas traduz requisições em chamadas a `handle`.
 */
export class MockBackend {
  products: Product[];
  suppliers: Supplier[];
  movements: StockMovement[];
  private seq = 1000;

  constructor(now = Date.now()) {
    const seed = buildSeed(now);
    this.products = seed.products;
    this.movements = seed.movements;
    this.suppliers = structuredClone(SEED_SUPPLIERS);
  }

  private id(prefix: string) {
    return `${prefix}${Date.now().toString(36)}${this.seq++}`;
  }

  handle(method: string, path: string, query: URLSearchParams, body: unknown): ApiResult {
    const segments = path.replace(/^\/api\//, '').split('/').filter(Boolean);
    const [resource, id, action] = segments;

    switch (resource) {
      case 'products':
        return this.products_(method, id, action, query, body);
      case 'suppliers':
        return this.suppliers_(method, id, body);
      case 'movements':
        return this.movements_(method, query, body);
      default:
        throw new ApiError(404, 'Recurso não encontrado');
    }
  }

  // ---------- Produtos ----------

  private products_(method: string, id: string | undefined, action: string | undefined, query: URLSearchParams, body: unknown): ApiResult {
    if (method === 'GET' && id === 'sku-exists') {
      const sku = normalize(query.get('sku') ?? '');
      const exclude = query.get('excludeId');
      const exists = this.products.some((p) => normalize(p.sku) === sku && p.id !== exclude);
      return { status: 200, body: { exists } };
    }
    if (method === 'GET' && !id) return { status: 200, body: this.products };
    if (method === 'GET' && id && !action) return { status: 200, body: this.findProduct(id) };
    if (method === 'POST' && !id) return { status: 201, body: this.createProduct(body as ProductInput) };
    if (method === 'PUT' && id) return { status: 200, body: this.updateProduct(id, body as ProductInput) };
    if (method === 'DELETE' && id) {
      this.findProduct(id);
      this.products = this.products.filter((p) => p.id !== id);
      return { status: 204, body: null };
    }
    throw new ApiError(405, 'Método não permitido');
  }

  private findProduct(id: string): Product {
    const found = this.products.find((p) => p.id === id);
    if (!found) throw new ApiError(404, 'Produto não encontrado');
    return found;
  }

  private validateProduct(input: ProductInput, excludeId?: string) {
    if (!input.name?.trim()) throw new ApiError(422, 'Informe o nome do produto');
    if (!input.sku?.trim()) throw new ApiError(422, 'Informe o SKU');
    if (this.products.some((p) => normalize(p.sku) === normalize(input.sku) && p.id !== excludeId)) {
      throw new ApiError(409, `Já existe um produto com o SKU ${normalize(input.sku)}`);
    }
    if (!this.suppliers.some((s) => s.id === input.supplierId)) throw new ApiError(422, 'Fornecedor inválido');
    if (!(input.salePrice > input.costPrice)) throw new ApiError(422, 'O preço de venda deve ser maior que o custo');
    if (input.stock < 0 || input.minStock < 0) throw new ApiError(422, 'Estoque não pode ser negativo');
  }

  private createProduct(input: ProductInput): Product {
    this.validateProduct(input);
    const product: Product = {
      ...input,
      sku: normalize(input.sku),
      name: input.name.trim(),
      id: this.id('p'),
      createdAt: new Date().toISOString(),
    };
    this.products = [product, ...this.products];
    if (product.stock > 0) {
      this.pushMovement(product, 'entrada', product.stock, product.stock, 'Estoque inicial');
    }
    return product;
  }

  private updateProduct(id: string, input: ProductInput): Product {
    const current = this.findProduct(id);
    this.validateProduct(input, id);
    // O saldo só muda por movimentações; edição não altera o estoque.
    const updated: Product = { ...current, ...input, sku: normalize(input.sku), name: input.name.trim(), stock: current.stock };
    this.products = this.products.map((p) => (p.id === id ? updated : p));
    return updated;
  }

  // ---------- Fornecedores ----------

  private suppliers_(method: string, id: string | undefined, body: unknown): ApiResult {
    if (method === 'GET') return { status: 200, body: this.suppliers };
    if (method === 'POST') {
      const input = this.validateSupplier(body as SupplierInput);
      const supplier: Supplier = { ...input, id: this.id('f') };
      this.suppliers = [...this.suppliers, supplier];
      return { status: 201, body: supplier };
    }
    if (method === 'PUT' && id) {
      if (!this.suppliers.some((s) => s.id === id)) throw new ApiError(404, 'Fornecedor não encontrado');
      const input = this.validateSupplier(body as SupplierInput);
      const updated = { ...input, id };
      this.suppliers = this.suppliers.map((s) => (s.id === id ? updated : s));
      return { status: 200, body: updated };
    }
    if (method === 'DELETE' && id) {
      if (this.products.some((p) => p.supplierId === id)) {
        throw new ApiError(409, 'Não é possível excluir um fornecedor com produtos vinculados');
      }
      this.suppliers = this.suppliers.filter((s) => s.id !== id);
      return { status: 204, body: null };
    }
    throw new ApiError(405, 'Método não permitido');
  }

  private validateSupplier(input: SupplierInput): SupplierInput {
    if (!input.name?.trim()) throw new ApiError(422, 'Informe o nome do fornecedor');
    return { ...input, name: input.name.trim() };
  }

  // ---------- Movimentações ----------

  private movements_(method: string, query: URLSearchParams, body: unknown): ApiResult {
    if (method === 'GET') {
      const productId = query.get('productId');
      const list = productId ? this.movements.filter((m) => m.productId === productId) : this.movements;
      return { status: 200, body: list };
    }
    if (method === 'POST') return { status: 201, body: this.registerMovement(body as MovementInput) };
    throw new ApiError(405, 'Método não permitido');
  }

  private registerMovement(input: MovementInput): MovementResult {
    const product = this.findProduct(input.productId);
    const quantity = Number(input.quantity);
    if (!Number.isFinite(quantity) || quantity < 0 || (input.type !== 'ajuste' && quantity === 0)) {
      throw new ApiError(422, 'Informe uma quantidade válida');
    }
    let delta: number;
    switch (input.type) {
      case 'entrada':
        delta = quantity;
        break;
      case 'saida':
        if (quantity > product.stock) {
          throw new ApiError(422, `Saldo insuficiente: disponível ${product.stock} ${product.unit}`);
        }
        delta = -quantity;
        break;
      case 'ajuste':
        delta = quantity - product.stock;
        break;
      default:
        throw new ApiError(422, 'Tipo de movimentação inválido');
    }
    const updated: Product = { ...product, stock: product.stock + delta };
    this.products = this.products.map((p) => (p.id === product.id ? updated : p));
    const movement = this.pushMovement(updated, input.type, quantity, delta, input.reason?.trim() || this.defaultReason(input.type));
    return { movement, product: updated };
  }

  private defaultReason(type: MovementInput['type']) {
    return type === 'entrada' ? 'Entrada de mercadoria' : type === 'saida' ? 'Saída de mercadoria' : 'Ajuste de inventário';
  }

  private pushMovement(product: Product, type: MovementInput['type'], quantity: number, delta: number, reason: string): StockMovement {
    const movement: StockMovement = {
      id: this.id('m'),
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      type,
      quantity,
      delta,
      balanceAfter: product.stock,
      reason,
      createdAt: new Date().toISOString(),
    };
    this.movements = [...this.movements, movement];
    return movement;
  }
}
