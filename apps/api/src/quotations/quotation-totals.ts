export type PriceItem = {
  quantity: number;
  unitPrice: number;
  taxRate: number;
};

export function calculateQuotationTotals<T extends PriceItem>(items: T[]) {
  const calculatedItems = items.map((item) => {
    const lineSubtotal = roundMoney(item.quantity * item.unitPrice);
    const lineTax = roundMoney(lineSubtotal * (item.taxRate / 100));
    return { ...item, lineSubtotal, lineTax, lineTotal: roundMoney(lineSubtotal + lineTax) };
  });
  const subtotal = roundMoney(calculatedItems.reduce((sum, item) => sum + item.lineSubtotal, 0));
  const taxTotal = roundMoney(calculatedItems.reduce((sum, item) => sum + item.lineTax, 0));
  return { items: calculatedItems, subtotal, taxTotal, grandTotal: roundMoney(subtotal + taxTotal) };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
