/** The receiving card takes on both the transferred debt and the rounded fee. */
export function calculateTransfer(sourceBalance: number, destinationRoom: number, requested: number, feePercent: number) {
  const rate = Math.max(0, feePercent) / 100;
  const amount = Math.max(0, Math.floor(Math.min(requested, sourceBalance, Math.max(0, destinationRoom) / (1 + rate)) * 100) / 100);
  const feeAmount = Math.round(amount * rate * 100) / 100;
  return { amount, feeAmount, totalDebtChange: feeAmount };
}
