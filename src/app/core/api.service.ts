import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MovementInput, MovementResult, Product, ProductInput, StockMovement, Supplier, SupplierInput } from './models';

/** Extrai a mensagem amigável de um erro HTTP da API. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const message = (error.error as { message?: string } | null)?.message;
    return message ?? 'Não foi possível concluir a operação';
  }
  return error instanceof Error ? error.message : 'Erro inesperado';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  products(): Observable<Product[]> {
    return this.http.get<Product[]>('/api/products');
  }
  createProduct(input: ProductInput): Observable<Product> {
    return this.http.post<Product>('/api/products', input);
  }
  updateProduct(id: string, input: ProductInput): Observable<Product> {
    return this.http.put<Product>(`/api/products/${id}`, input);
  }
  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`/api/products/${id}`);
  }
  skuExists(sku: string, excludeId?: string): Observable<{ exists: boolean }> {
    let params = new HttpParams().set('sku', sku);
    if (excludeId) params = params.set('excludeId', excludeId);
    return this.http.get<{ exists: boolean }>('/api/products/sku-exists', { params });
  }

  suppliers(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>('/api/suppliers');
  }
  createSupplier(input: SupplierInput): Observable<Supplier> {
    return this.http.post<Supplier>('/api/suppliers', input);
  }
  updateSupplier(id: string, input: SupplierInput): Observable<Supplier> {
    return this.http.put<Supplier>(`/api/suppliers/${id}`, input);
  }
  deleteSupplier(id: string): Observable<void> {
    return this.http.delete<void>(`/api/suppliers/${id}`);
  }

  movements(): Observable<StockMovement[]> {
    return this.http.get<StockMovement[]>('/api/movements');
  }
  registerMovement(input: MovementInput): Observable<MovementResult> {
    return this.http.post<MovementResult>('/api/movements', input);
  }
}
