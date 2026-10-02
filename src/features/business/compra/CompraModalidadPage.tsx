import { CalendarClock, CalendarRange } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { draftTotal, useCompraDraft } from "@/app/stores/compraDraft";
import type { ModalidadCredito } from "@/models";
import { useCatalogo, useCliente } from "@/services/queries";
import { DataList, DataRow } from "@/shared/components/finance";
import { Money, Rate } from "@/shared/components/Money";
import { ScreenLayout } from "@/shared/layouts/ScreenLayout";
import { cicloDeCompra } from "@/shared/lib/credito";
import { Decimal, toMoney } from "@/shared/lib/decimal";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Card, SectionTitle } from "@/shared/ui/Card";
import { ChoiceCard, Field, SelectInput } from "@/shared/ui/inputs";
import { CancelarCompra, CompraStepper } from "./shared";

export default function CompraModalidadPage() {
  const draft = useCompraDraft();
  const navigate = useNavigate();
  const [modalidad, setModalidad] = useState<ModalidadCredito | null>(
    draft.modalidad,
  );
  const [plazo, setPlazo] = useState<number | null>(draft.plazoMeses);
  // Modalidades permitidas por los ítems elegidos
  const productos = useCatalogo({ tipo: "PRODUCTO", soloActivos: true });
  const servicios = useCatalogo({ tipo: "SERVICIO", soloActivos: true });
  // Crédito disponible actualizado desde el servicio
  const clienteQuery = useCliente(draft.clienteNuevo ? undefined : draft.cliente?.id);

  if (!draft.cliente) return <Navigate to="/negocio/compra/cliente" replace />;
  if (draft.items.length === 0)
    return <Navigate to="/negocio/compra/items" replace />;

  const cliente = clienteQuery.data ?? draft.cliente;
  const k = cliente.condiciones;
  const total = draftTotal(draft.items);
  const despues = toMoney(new Decimal(cliente.creditoDisponible).minus(total));
  const ciclo = cicloDeCompra(draft.fecha, k.diaCorte, k.diaPago);
  const catalogo = [...(productos.data ?? []), ...(servicios.data ?? [])];
  const permite = (m: ModalidadCredito) =>
    draft.items.every((it) => {
      const item = catalogo.find((c) => c.id === it.itemId);
      return !item || item.modalidades.includes(m);
    });
  const listo =
    modalidad === "AL_CORTE" || (modalidad === "EN_MESES" && plazo !== null);

  return (
    <ScreenLayout
      title="Modalidad"
      back="/negocio/compra/items"
      actions={<CancelarCompra />}
      header={<CompraStepper paso={2} />}
      footer={
        <Button
          disabled={!listo}
          onClick={() => {
            draft.setModalidad(
              modalidad!,
              modalidad === "EN_MESES" ? plazo : null,
            );
            navigate("/negocio/compra/simulacion");
          }}
        >
          Simular
        </Button>
      }
    >
      {/* Validación del límite a la vista: compra, disponible y lo que queda */}
      <Card className="py-2">
        <DataList>
          <DataRow label="Compra">
            <Money value={total} moneda={k.moneda} className="font-bold" />
          </DataRow>
          <DataRow label="Crédito disponible">
            <Money value={cliente.creditoDisponible} moneda={k.moneda} />
          </DataRow>
          <DataRow label="Disponible después" strong>
            <Money
              value={despues}
              moneda={k.moneda}
              className="font-bold text-kipu-dark"
            />
          </DataRow>
        </DataList>
      </Card>

      <SectionTitle>Modalidad de crédito</SectionTitle>
      <div
        className="space-y-3"
        role="radiogroup"
        aria-label="Modalidad de crédito"
      >
        <ChoiceCard
          checked={modalidad === "AL_CORTE"}
          onSelect={() => setModalidad("AL_CORTE")}
          disabled={!permite("AL_CORTE")}
          title="Pago al corte"
          detail={
            permite("AL_CORTE")
              ? "Un solo pago en la próxima fecha de pago, con interés por los días transcurridos"
              : "No disponible para estos ítems"
          }
          icon={
            <CalendarClock
              className="size-5.5"
              strokeWidth={1.75}
              aria-hidden
            />
          }
        />
        <ChoiceCard
          checked={modalidad === "EN_MESES"}
          onSelect={() => setModalidad("EN_MESES")}
          disabled={!permite("EN_MESES")}
          title="Pago en meses"
          detail={
            permite("EN_MESES")
              ? `Cuotas mensuales fijas, hasta ${k.maxMeses} ${k.maxMeses === 1 ? "mes" : "meses"}`
              : "No disponible para estos ítems"
          }
          icon={
            <CalendarRange
              className="size-5.5"
              strokeWidth={1.75}
              aria-hidden
            />
          }
        />
      </div>

      {modalidad === "EN_MESES" && (
        <div className="mt-4 space-y-1.5">
          <Field label="Número de meses">
            {(a) => (
              <SelectInput
                {...a}
                value={plazo ?? ""}
                onChange={(e) =>
                  setPlazo(e.target.value ? Number(e.target.value) : null)
                }
              >
                <option value="">Elige el plazo</option>
                {Array.from({ length: k.maxMeses }, (_, i) => i + 1).map(
                  (n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "mes" : "meses"}
                    </option>
                  ),
                )}
              </SelectInput>
            )}
          </Field>
          <p className="px-1 text-sm text-muted">
            Máximo permitido:{" "}
            <span className="num font-semibold text-text">{k.maxMeses}</span>{" "}
            {k.maxMeses === 1 ? "mes" : "meses"}
          </p>
        </div>
      )}

      {/* Condiciones del cliente en esta tienda: se heredan, no se editan en la compra */}
      <SectionTitle>Condiciones aplicadas</SectionTitle>
      <Card className="py-2">
        <DataList>
          <DataRow label="Fecha de compra">{formatDate(draft.fecha)}</DataRow>
          <DataRow
            label="Fecha de corte"
            info="Si la compra es posterior al día de corte del cliente, pasa al ciclo siguiente."
          >
            {formatDate(ciclo.fechaCorte)}
          </DataRow>
          <DataRow label="Fecha de pago">{formatDate(ciclo.fechaPago)}</DataRow>
          <DataRow label="Tasa">
            <Rate value={k.tasa} tipo={k.tipoTasa} periodo={k.periodoTasa} />
          </DataRow>
          <DataRow label="Moneda">
            {k.moneda === "PEN" ? "Soles" : "Dólares"}
          </DataRow>
        </DataList>
      </Card>
    </ScreenLayout>
  );
}
