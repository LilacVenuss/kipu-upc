import { PurchaseList } from '@/features/shared-views'
import { useMisCompras } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'

export default function MisComprasPage() {
  const query = useMisCompras()
  return (
    <ScreenLayout title="Compras" large>
      <QueryView query={query}>{(compras) => <PurchaseList compras={compras} />}</QueryView>
    </ScreenLayout>
  )
}
