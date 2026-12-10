import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';
import { ApiService } from './api.service';

/** Preço de venda precisa ser maior que o custo. Aplicar no FormGroup. */
export function salePriceAboveCost(costKey = 'costPrice', saleKey = 'salePrice'): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const cost = Number(group.get(costKey)?.value);
    const sale = Number(group.get(saleKey)?.value);
    if (!Number.isFinite(cost) || !Number.isFinite(sale) || group.get(saleKey)?.value === null || group.get(saleKey)?.value === '') {
      return null;
    }
    return sale > cost ? null : { salePriceBelowCost: { cost, sale } };
  };
}

/** SKU: letras maiúsculas, números e hífen, de 3 a 20 caracteres. */
export const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{2,19}$/;

/**
 * Validador assíncrono de SKU único. Usa debounce para não consultar a API a cada tecla.
 * `excludeId` permite editar um produto sem conflitar com o próprio SKU.
 */
export function uniqueSkuValidator(api: Pick<ApiService, 'skuExists'>, excludeId: () => string | null, debounceMs = 350): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = String(control.value ?? '').trim();
    if (!value || !SKU_PATTERN.test(value)) return of(null);
    return timer(debounceMs).pipe(
      switchMap(() => api.skuExists(value, excludeId() ?? undefined)),
      map(({ exists }) => (exists ? { skuTaken: true } : null)),
      catchError(() => of(null)),
    );
  };
}

/** Quantidade inteira ou decimal positivo (aceita 0 se `allowZero`). */
export function positiveNumber(allowZero = false): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === '' || raw === undefined) return null;
    const n = Number(raw);
    if (!Number.isFinite(n)) return { number: true };
    return n > 0 || (allowZero && n === 0) ? null : { positive: true };
  };
}

/** CNPJ com 14 dígitos e dígitos verificadores válidos (aceita máscara). */
export function cnpjValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control.value ?? '');
    if (!raw.trim()) return null;
    return isValidCnpj(raw) ? null : { cnpj: true };
  };
}

export function isValidCnpj(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 14 || /^(\d)\1+$/.test(digits)) return false;
  const calc = (base: string) => {
    const weights = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = base.split('').reduce((acc, d, i) => acc + Number(d) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  const d1 = calc(digits.slice(0, 12));
  const d2 = calc(digits.slice(0, 12) + d1);
  return digits.endsWith(`${d1}${d2}`);
}
