import { useId, useState, type InputHTMLAttributes, type Ref } from 'react'
import { Sheet } from '@/shared/ui/Sheet'

const TERMINOS = [
  'Al utilizar Kipu, el usuario acepta proporcionar información verdadera y mantener seguras sus credenciales de acceso.',
  'Kipu permite gestionar información relacionada con clientes, negocios, compras a crédito, cuotas, pagos y condiciones financieras registradas dentro de la plataforma.',
  'Cada usuario es responsable del uso que haga de su cuenta y de la información que registre. No está permitido utilizar la aplicación con fines fraudulentos, suplantar la identidad de otra persona ni acceder a información que no corresponda a su perfil.',
  'Los administradores de negocio son responsables de registrar correctamente los datos de sus clientes, productos, servicios y operaciones.',
  'El acceso a determinadas funciones depende del rol asignado dentro de Kipu.',
  'Kipu puede actualizar estos términos cuando sea necesario para mejorar el funcionamiento de la plataforma.',
]

const PRIVACIDAD = [
  'Kipu recopila únicamente la información necesaria para identificar a los usuarios y permitir el funcionamiento de la plataforma, como nombres, documento de identidad, teléfono, correo electrónico, datos del negocio e información relacionada con créditos y pagos.',
  'Los datos personales serán utilizados únicamente para gestionar el acceso, las relaciones entre clientes y negocios, las operaciones registradas y las funciones propias de Kipu.',
  'Kipu no divulgará ni compartirá información personal con terceros sin autorización del usuario, salvo cuando exista una obligación legal.',
  'La información será almacenada aplicando medidas de seguridad destinadas a evitar accesos no autorizados, alteraciones o pérdidas.',
  'Cada usuario podrá acceder únicamente a la información correspondiente a su rol y a las relaciones autorizadas dentro de la plataforma.',
]

const DOCS = {
  terminos: { titulo: 'Términos y Condiciones de Kipu', parrafos: TERMINOS },
  privacidad: { titulo: 'Política de Privacidad de Kipu', parrafos: PRIVACIDAD },
}

/** Casilla obligatoria de aceptación; los enlaces abren cada documento en un panel. */
export function AceptarTerminos({ error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { error?: string; ref?: Ref<HTMLInputElement> }) {
  const id = useId()
  const [abierto, setAbierto] = useState<keyof typeof DOCS | null>(null)
  const enlace = 'inline-block py-3 -my-3 font-semibold text-link underline underline-offset-2'

  return (
    <div>
      <div className="flex items-start gap-3 px-1">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 size-6 shrink-0 cursor-pointer accent-primary-strong"
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-nota`}
          {...rest}
        />
        <p className="text-[15px] leading-snug text-text">
          <label htmlFor={id} className="cursor-pointer">
            He leído y acepto los{' '}
          </label>
          <button type="button" className={enlace} onClick={() => setAbierto('terminos')}>
            Términos y Condiciones
          </button>{' '}
          <label htmlFor={id} className="cursor-pointer">
            y la{' '}
          </label>
          <button type="button" className={enlace} onClick={() => setAbierto('privacidad')}>
            Política de Privacidad
          </button>
          <label htmlFor={id} className="cursor-pointer">
            {' '}de Kipu.
          </label>
        </p>
      </div>
      <p id={`${id}-nota`} className="mt-2 px-1 text-xs leading-snug text-muted">
        Tus datos personales serán tratados de forma segura y no serán compartidos sin tu consentimiento, salvo cuando la ley lo requiera.
      </p>
      {error && <p className="mt-1.5 px-1 text-[13px] font-medium text-danger">{error}</p>}

      <Sheet open={abierto !== null} onClose={() => setAbierto(null)} title={abierto ? DOCS[abierto].titulo : ''}>
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto pb-2 text-[15px] leading-relaxed text-text/90">
          {abierto && DOCS[abierto].parrafos.map((p) => <p key={p}>{p}</p>)}
        </div>
      </Sheet>
    </div>
  )
}
