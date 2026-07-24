import { calculateQuotationTotals } from './quotation-totals';

describe('calculateQuotationTotals', () => {
  it('calculates subtotal, tax and grand total', () => {
    const result = calculateQuotationTotals([
      { quantity: 2, unitPrice: 100, taxRate: 15 },
      { quantity: 1, unitPrice: 50, taxRate: 0 },
    ]);
    expect(result.subtotal).toBe(250);
    expect(result.taxTotal).toBe(30);
    expect(result.grandTotal).toBe(280);
    expect(result.items[0]!.lineTotal).toBe(230);
  });

  it('rounds currency values to two decimal places', () => {
    const result = calculateQuotationTotals([
      { quantity: 3, unitPrice: 10.005, taxRate: 15 },
    ]);
    expect(result.subtotal).toBe(30.02);
    expect(result.taxTotal).toBe(4.5);
    expect(result.grandTotal).toBe(34.52);
  });

  it('returns zero totals for an empty quotation', () => {
    expect(calculateQuotationTotals([])).toEqual({
      items: [],
      subtotal: 0,
      taxTotal: 0,
      grandTotal: 0,
    });
  });
});
