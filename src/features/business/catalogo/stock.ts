/** Por debajo de este número de unidades un producto se marca con "Poco stock". */
export const STOCK_BAJO = 10

export function estadoStock(stock: number): 'SIN_STOCK' | 'POCO_STOCK' | null {
  if (stock <= 0) return 'SIN_STOCK'
  if (stock < STOCK_BAJO) return 'POCO_STOCK'
  return null
}
