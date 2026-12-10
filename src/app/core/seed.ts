import { Product, StockMovement, Supplier, Unit } from './models';

const DAY = 86_400_000;

function createRandom(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SEED_SUPPLIERS: Supplier[] = [
  { id: 'f1', name: 'Distribuidora Norte Alimentos', cnpj: '12.345.678/0001-95', contact: 'Marcos Lima', email: 'vendas@nortealimentos.com.br', phone: '(91) 3222-1100', city: 'Belém/PA' },
  { id: 'f2', name: 'Bebidas Amazônia Ltda', cnpj: '23.456.789/0001-95', contact: 'Paula Reis', email: 'comercial@bebidasamazonia.com.br', phone: '(92) 3344-5500', city: 'Manaus/AM' },
  { id: 'f3', name: 'Hortifruti Pará', cnpj: '34.567.890/0001-30', contact: 'Jorge Ramos', email: 'pedidos@hortifrutipara.com.br', phone: '(91) 3255-7788', city: 'Castanhal/PA' },
  { id: 'f4', name: 'Frigorífico Boi Forte', cnpj: '45.678.901/0001-75', contact: 'Rita Souza', email: 'rita@boiforte.com.br', phone: '(94) 3321-9090', city: 'Marabá/PA' },
  { id: 'f5', name: 'Limpmax Produtos de Limpeza', cnpj: '56.789.012/0001-00', contact: 'André Costa', email: 'andre@limpmax.com.br', phone: '(11) 4002-8922', city: 'Cotia/SP' },
  { id: 'f6', name: 'Laticínios Vale Verde', cnpj: '67.890.123/0001-16', contact: 'Sônia Alves', email: 'contato@valeverde.com.br', phone: '(31) 3500-2211', city: 'Juiz de Fora/MG' },
];

interface Def {
  name: string;
  category: string;
  supplier: string;
  unit: Unit;
  cost: number;
  margin: number; // markup
  popularity: number; // 1-5
  low?: boolean;
}

const DEFS: Def[] = [
  { name: 'Arroz Agulhinha Tipo 1 5kg', category: 'Mercearia', supplier: 'f1', unit: 'fardo', cost: 21.5, margin: 0.28, popularity: 5 },
  { name: 'Feijão Carioca 1kg', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 5.9, margin: 0.35, popularity: 5, low: true },
  { name: 'Açúcar Refinado 1kg', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 3.4, margin: 0.3, popularity: 4 },
  { name: 'Óleo de Soja 900ml', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 6.2, margin: 0.32, popularity: 4 },
  { name: 'Macarrão Espaguete 500g', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 2.9, margin: 0.4, popularity: 3 },
  { name: 'Café Torrado e Moído 500g', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 14.8, margin: 0.3, popularity: 4, low: true },
  { name: 'Farinha de Mandioca 1kg', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 4.3, margin: 0.38, popularity: 3 },
  { name: 'Refrigerante Cola 2L', category: 'Bebidas', supplier: 'f2', unit: 'un', cost: 6.5, margin: 0.3, popularity: 5 },
  { name: 'Água Mineral 1,5L (fardo c/ 6)', category: 'Bebidas', supplier: 'f2', unit: 'fardo', cost: 9.9, margin: 0.4, popularity: 4 },
  { name: 'Cerveja Lata 350ml (cx c/ 12)', category: 'Bebidas', supplier: 'f2', unit: 'cx', cost: 36, margin: 0.22, popularity: 5, low: true },
  { name: 'Suco de Caju 1L', category: 'Bebidas', supplier: 'f2', unit: 'un', cost: 5.2, margin: 0.45, popularity: 2 },
  { name: 'Banana Prata', category: 'Hortifrúti', supplier: 'f3', unit: 'kg', cost: 3.8, margin: 0.55, popularity: 4 },
  { name: 'Tomate', category: 'Hortifrúti', supplier: 'f3', unit: 'kg', cost: 4.9, margin: 0.5, popularity: 4 },
  { name: 'Cebola', category: 'Hortifrúti', supplier: 'f3', unit: 'kg', cost: 3.2, margin: 0.5, popularity: 3, low: true },
  { name: 'Batata Inglesa', category: 'Hortifrúti', supplier: 'f3', unit: 'kg', cost: 4.1, margin: 0.48, popularity: 3 },
  { name: 'Peito de Frango Congelado 1kg', category: 'Congelados', supplier: 'f4', unit: 'kg', cost: 11.9, margin: 0.28, popularity: 5 },
  { name: 'Carne Moída Bovina', category: 'Açougue', supplier: 'f4', unit: 'kg', cost: 28.5, margin: 0.25, popularity: 4 },
  { name: 'Linguiça Toscana', category: 'Açougue', supplier: 'f4', unit: 'kg', cost: 16.9, margin: 0.33, popularity: 3, low: true },
  { name: 'Detergente Líquido 500ml', category: 'Limpeza', supplier: 'f5', unit: 'un', cost: 1.9, margin: 0.6, popularity: 4 },
  { name: 'Água Sanitária 2L', category: 'Limpeza', supplier: 'f5', unit: 'un', cost: 3.6, margin: 0.5, popularity: 3 },
  { name: 'Sabão em Pó 1,6kg', category: 'Limpeza', supplier: 'f5', unit: 'un', cost: 14.5, margin: 0.3, popularity: 3 },
  { name: 'Papel Higiênico (fardo c/ 12)', category: 'Higiene', supplier: 'f5', unit: 'fardo', cost: 12.8, margin: 0.4, popularity: 4 },
  { name: 'Sabonete 85g', category: 'Higiene', supplier: 'f5', unit: 'un', cost: 1.2, margin: 0.65, popularity: 3 },
  { name: 'Leite Integral 1L (cx c/ 12)', category: 'Laticínios', supplier: 'f6', unit: 'cx', cost: 54, margin: 0.2, popularity: 5 },
  { name: 'Queijo Mussarela', category: 'Laticínios', supplier: 'f6', unit: 'kg', cost: 32, margin: 0.28, popularity: 3 },
  { name: 'Iogurte Natural 170g', category: 'Laticínios', supplier: 'f6', unit: 'un', cost: 1.8, margin: 0.55, popularity: 2, low: true },
  { name: 'Manteiga 200g', category: 'Laticínios', supplier: 'f6', unit: 'un', cost: 9.4, margin: 0.35, popularity: 2 },
  { name: 'Pão de Forma 500g', category: 'Padaria', supplier: 'f1', unit: 'un', cost: 5.1, margin: 0.45, popularity: 3 },
  { name: 'Biscoito Recheado 130g', category: 'Mercearia', supplier: 'f1', unit: 'un', cost: 1.9, margin: 0.55, popularity: 3 },
];

const prefix: Record<string, string> = {
  Mercearia: 'MER', Bebidas: 'BEB', Hortifrúti: 'HOR', Açougue: 'ACO', Laticínios: 'LAT',
  Padaria: 'PAD', Congelados: 'CON', Limpeza: 'LIM', Higiene: 'HIG',
};

export function buildSeed(now = Date.now()): { products: Product[]; movements: StockMovement[] } {
  const rand = createRandom(2024);
  const counters: Record<string, number> = {};
  const products: Product[] = [];
  const movements: StockMovement[] = [];
  let movementSeq = 1;

  DEFS.forEach((def, index) => {
    const count = (counters[def.category] = (counters[def.category] ?? 0) + 1);
    const sku = `${prefix[def.category]}-${String(count).padStart(4, '0')}`;
    const id = `p${index + 1}`;
    const salePrice = Math.round(def.cost * (1 + def.margin) * 100) / 100;

    // Movimentações dos últimos 45 dias, em ordem cronológica.
    const events: { when: number; type: 'entrada' | 'saida' | 'ajuste'; qty: number; reason: string }[] = [];
    const opening = Math.round((40 + rand() * 160) * def.popularity * 0.6);
    events.push({ when: now - 45 * DAY, type: 'entrada', qty: opening, reason: 'Estoque inicial' });
    const sales = 10 + def.popularity * 4;
    for (let i = 0; i < sales; i++) {
      const when = now - Math.floor(rand() * 44) * DAY - Math.floor(rand() * DAY);
      events.push({ when, type: 'saida', qty: Math.max(1, Math.round((2 + rand() * 12) * (def.popularity / 3))), reason: 'Venda no PDV' });
    }
    const receipts = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < receipts; i++) {
      const when = now - Math.floor(rand() * 40) * DAY - Math.floor(rand() * DAY);
      events.push({ when, type: 'entrada', qty: Math.round((30 + rand() * 90) * (def.popularity / 3)), reason: 'Compra de reposição' });
    }
    if (index % 5 === 2) {
      // Ajuste de inventário: qty guarda a variação encontrada na contagem.
      const found = rand() < 0.7 ? -(1 + Math.floor(rand() * 3)) : 1 + Math.floor(rand() * 3);
      events.push({ when: now - (3 + Math.floor(rand() * 20)) * DAY, type: 'ajuste', qty: found, reason: found < 0 ? 'Quebra / avaria' : 'Contagem de inventário' });
    }
    events.sort((a, b) => a.when - b.when);

    let balance = 0;
    const own: StockMovement[] = [];
    for (const ev of events) {
      let qty = ev.qty;
      let type = ev.type;
      if (type === 'ajuste') {
        const counted = Math.max(0, balance + ev.qty);
        const adjDelta = counted - balance;
        balance = counted;
        own.push({
          id: `m${movementSeq++}`,
          productId: id,
          productName: def.name,
          productSku: sku,
          type,
          quantity: counted,
          delta: adjDelta,
          balanceAfter: balance,
          reason: ev.reason,
          createdAt: new Date(ev.when).toISOString(),
        });
        continue;
      }
      if (type === 'saida' && qty > balance) {
        if (balance <= 0) {
          type = 'entrada';
          qty = Math.max(qty, 20);
        } else {
          qty = balance;
        }
      }
      const delta = type === 'entrada' ? qty : -qty;
      balance += delta;
      own.push({
        id: `m${movementSeq++}`,
        productId: id,
        productName: def.name,
        productSku: sku,
        type,
        quantity: qty,
        delta,
        balanceAfter: balance,
        reason: type === 'entrada' && ev.type === 'saida' ? 'Compra de reposição' : ev.reason,
        createdAt: new Date(ev.when).toISOString(),
      });
    }

    const minStock = def.low ? Math.round(balance * (1.4 + rand())) + 5 : Math.max(5, Math.round(balance * (0.2 + rand() * 0.3)));

    products.push({
      id,
      sku,
      name: def.name,
      category: def.category,
      supplierId: def.supplier,
      unit: def.unit,
      costPrice: def.cost,
      salePrice,
      stock: balance,
      minStock,
      createdAt: new Date(now - 60 * DAY).toISOString(),
    });
    movements.push(...own);
  });

  movements.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  movements.forEach((m, i) => (m.id = `m${i + 1}`));
  return { products, movements };
}
