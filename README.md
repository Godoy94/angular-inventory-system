# Estoque Atacarejo — Sistema de Controle de Estoque

[![CI](https://github.com/Godoy94/angular-inventory-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/angular-inventory-system/actions/workflows/ci.yml)

Sistema de gestão de estoque para varejo/atacarejo feito com **Angular 22**, **Signals** e **standalone components**. Cadastro de produtos com margem de lucro, controle de estoque mínimo com alertas, movimentações (entrada, saída e ajuste) com histórico, fornecedores e um dashboard com indicadores e gráfico.

Não há backend real: uma API simulada roda dentro do navegador por meio de um **interceptor do `HttpClient`**, com latência artificial para exercitar estados de carregamento e erro.

![Dashboard](docs/screenshot.png)

| Produtos | Mobile |
| --- | --- |
| ![Produtos](docs/produtos.png) | ![Dashboard no celular](docs/mobile.png) |

## Funcionalidades

- **Dashboard**: valor do estoque (custo e venda), lucro potencial, produtos abaixo do mínimo, gráfico de entradas e saídas dos últimos 14 dias, valor por categoria, produtos mais vendidos e lista de reposição.
- **Produtos**: CRUD com SKU, categoria, fornecedor, unidade, preço de custo/venda e **margem calculada em tempo real**; tabela com busca, filtros (categoria, fornecedor, situação), ordenação e paginação.
- **Alertas de estoque mínimo**: situação *Normal*, *Estoque baixo* ou *Ruptura* em cada produto, contador no menu e atalho "Repor".
- **Movimentações**: entrada, saída e ajuste de inventário com prévia do saldo, bloqueio de saída acima do saldo e histórico completo filtrável.
- **Fornecedores**: CRUD com validação de CNPJ, contagem de produtos por fornecedor e bloqueio de exclusão quando há produtos vinculados.
- **Formulários reativos** com validadores customizados:
  - SKU único (validador assíncrono com *debounce*, que ignora o próprio produto na edição);
  - preço de venda maior que o custo (validador de `FormGroup`);
  - números positivos e CNPJ com dígitos verificadores.
- **Acessibilidade e responsividade**: layout adaptável (tabelas viram cartões no celular), `<dialog>` nativo para modais, `aria-sort`, `aria-live`, foco visível e link "pular para o conteúdo".

## Stack

- Angular 22 (standalone components, Signals, `@if`/`@for`, `inject()`, `OnPush`, zoneless)
- TypeScript em modo `strict`
- Angular Router com rotas *lazy* (`loadComponent`) e *component input binding*
- Reactive Forms e `HttpClient` com interceptor funcional
- SCSS puro e gráfico em SVG sem dependências
- Vitest (via `@angular/build:unit-test`) e ESLint (`angular-eslint`)
- GitHub Actions (lint, testes e build)

## Arquitetura

- `MockBackend` é uma classe TypeScript pura que concentra as regras de negócio (SKU único, preço > custo, saldo não negativo, fornecedor com produtos não pode ser excluído). Ela é testada sem Angular.
- `mockApiInterceptor` traduz chamadas `HttpClient` para `/api/*` em chamadas ao `MockBackend` e aplica a latência (`API_LATENCY`). Nos testes a latência é zerada e cada teste recebe um backend novo (`MOCK_BACKEND`).
- `InventoryStore` guarda o estado em `signal()` e expõe KPIs como `computed()`.
- `TableState<T>` é um estado de tabela reutilizável (busca, filtro, ordenação e paginação) feito com Signals.

## Estrutura de pastas

```
src/app/
├── core/               # modelos, backend simulado, interceptor, ApiService, store, validadores
│   ├── mock-backend.ts
│   ├── mock-api.interceptor.ts
│   ├── inventory.store.ts
│   └── validators.ts
├── shared/             # TableState, paginador, ordenação, gráfico SVG, modal, badge
├── features/
│   ├── dashboard/
│   ├── products/       # listagem e formulário
│   ├── movements/      # histórico e formulário
│   └── suppliers/
├── testing/            # providers e helpers de teste
├── app.ts              # shell (menu, toasts)
├── app.routes.ts       # rotas lazy
└── app.config.ts
```

## Como executar

Requer **Node.js 22.22+** (ou 24.15+), exigência do Angular 22.

```bash
npm install
npm start          # ng serve em http://localhost:4200
npm test           # testes unitários (Vitest, sem watch)
npm run lint       # ESLint
npm run build      # ng build (saída em dist/)
```

Os dados são gerados em memória a cada carregamento da página; recarregar reinicia o sistema.

## Testes

Cobrem o backend simulado (regras de negócio), `ApiService` via `HttpClient`, `InventoryStore` (KPIs e atualização de estado), validadores customizados (incluindo o assíncrono com *debounce*), `TableState` e os principais componentes: dashboard, produtos (busca, filtros, ordenação, paginação, exclusão), formulário de produto, movimentações, fornecedores e shell.

## Licença

Projeto de portfólio, uso livre para estudo.
