import { FormControl, FormGroup } from '@angular/forms';
import { of } from 'rxjs';
import { cnpjValidator, isValidCnpj, positiveNumber, salePriceAboveCost, uniqueSkuValidator } from './validators';

describe('validators', () => {
  describe('salePriceAboveCost', () => {
    const build = (cost: number | null, sale: number | null) =>
      new FormGroup({ costPrice: new FormControl(cost), salePrice: new FormControl(sale) }, { validators: [salePriceAboveCost()] });

    it('accepts a sale price above cost', () => {
      expect(build(10, 15).valid).toBe(true);
    });
    it('rejects equal or lower sale price', () => {
      expect(build(10, 10).hasError('salePriceBelowCost')).toBe(true);
      expect(build(10, 7.5).hasError('salePriceBelowCost')).toBe(true);
    });
    it('stays quiet while a price is not filled in', () => {
      expect(build(10, null).valid).toBe(true);
      expect(build(null, 12).valid).toBe(true);
    });
    it('revalidates when the cost changes', () => {
      const group = build(10, 15);
      group.controls.costPrice.setValue(20);
      expect(group.hasError('salePriceBelowCost')).toBe(true);
    });
  });

  describe('positiveNumber', () => {
    it('rejects zero and negatives by default', () => {
      expect(positiveNumber()(new FormControl(0))).toEqual({ positive: true });
      expect(positiveNumber()(new FormControl(-3))).toEqual({ positive: true });
      expect(positiveNumber()(new FormControl(2.5))).toBeNull();
    });
    it('can allow zero', () => {
      expect(positiveNumber(true)(new FormControl(0))).toBeNull();
      expect(positiveNumber(true)(new FormControl(-1))).toEqual({ positive: true });
    });
    it('ignores empty values (required handles those)', () => {
      expect(positiveNumber()(new FormControl(null))).toBeNull();
      expect(positiveNumber()(new FormControl(''))).toBeNull();
    });
  });

  describe('cnpj', () => {
    it('validates check digits', () => {
      expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
      expect(isValidCnpj('11222333000181')).toBe(true);
      expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
      expect(isValidCnpj('00000000000000')).toBe(false);
      expect(isValidCnpj('123')).toBe(false);
    });
    it('works as a control validator', () => {
      expect(cnpjValidator()(new FormControl('11.222.333/0001-82'))).toEqual({ cnpj: true });
      expect(cnpjValidator()(new FormControl(''))).toBeNull();
    });
  });

  describe('uniqueSkuValidator', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('flags a taken SKU after the debounce', () => {
      const api = { skuExists: vi.fn(() => of({ exists: true })) };
      const control = new FormControl('MER-0001', { asyncValidators: [uniqueSkuValidator(api, () => null, 300)] });
      expect(control.pending).toBe(true);
      vi.advanceTimersByTime(299);
      expect(api.skuExists).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(control.hasError('skuTaken')).toBe(true);
    });

    it('passes the edited product id so it does not clash with itself', () => {
      const api = { skuExists: vi.fn(() => of({ exists: false })) };
      const control = new FormControl('MER-0001', { asyncValidators: [uniqueSkuValidator(api, () => 'p1', 0)] });
      vi.advanceTimersByTime(0);
      expect(api.skuExists).toHaveBeenCalledWith('MER-0001', 'p1');
      expect(control.valid).toBe(true);
    });

    it('skips the API call for empty or malformed SKUs', () => {
      const api = { skuExists: vi.fn(() => of({ exists: true })) };
      const control = new FormControl('!!', { asyncValidators: [uniqueSkuValidator(api, () => null, 0)] });
      vi.advanceTimersByTime(10);
      expect(api.skuExists).not.toHaveBeenCalled();
      expect(control.hasError('skuTaken')).toBe(false);
    });
  });
});
