import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Dashboard · Estoque',
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'produtos',
    title: 'Produtos · Estoque',
    loadComponent: () => import('./features/products/products-page').then((m) => m.ProductsPage),
  },
  {
    path: 'produtos/novo',
    title: 'Novo produto · Estoque',
    loadComponent: () => import('./features/products/product-form-page').then((m) => m.ProductFormPage),
  },
  {
    path: 'produtos/:id/editar',
    title: 'Editar produto · Estoque',
    loadComponent: () => import('./features/products/product-form-page').then((m) => m.ProductFormPage),
  },
  {
    path: 'movimentacoes',
    title: 'Movimentações · Estoque',
    loadComponent: () => import('./features/movements/movements-page').then((m) => m.MovementsPage),
  },
  {
    path: 'movimentacoes/nova',
    title: 'Nova movimentação · Estoque',
    loadComponent: () => import('./features/movements/movement-form-page').then((m) => m.MovementFormPage),
  },
  {
    path: 'fornecedores',
    title: 'Fornecedores · Estoque',
    loadComponent: () => import('./features/suppliers/suppliers-page').then((m) => m.SuppliersPage),
  },
  {
    path: '**',
    title: 'Página não encontrada',
    loadComponent: () => import('./features/not-found-page').then((m) => m.NotFoundPage),
  },
];
