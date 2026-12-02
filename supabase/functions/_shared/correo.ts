/**
 * Correos propios de Kipu (los de Auth los envía Supabase). Salen por el Gmail de Kipu (SMTP 465; los puertos 25 y 587
 * están bloqueados en las Edge Functions) con la contraseña de aplicación en el secreto SMTP_PASS.
 * Mismo diseño que supabase/templates/*.html.
 */
import nodemailer from 'npm:nodemailer@6.9.16'

const REMITENTE = 'kipuappsoporte@gmail.com'
const LOGO = 'https://fhiikgzkbvecmixbcbnd.supabase.co/storage/v1/object/public/marca/kipu-logo-correo.png'
/** Dirección de la app para los botones (secreto APP_URL; cambia al publicar en Vercel). */
const APP_URL = () => Deno.env.get('APP_URL') ?? 'http://localhost:5173'

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const P = 'margin:0 0 16px; font-size:16px; line-height:1.6;'
const NOTA = 'margin:0 0 6px; font-size:14px; line-height:1.6; color:#4B5B53;'

function boton(texto: string, url: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto 28px;"><tr>
<td align="center" bgcolor="#16E085" style="background:#16E085; border-radius:14px; box-shadow:0 6px 16px rgba(22,224,133,0.35);">
<a href="${url}" style="display:inline-block; padding:16px 34px; font-size:17px; font-weight:800; color:#064E3B; text-decoration:none; border-radius:14px;">${texto}</a>
</td></tr></table>`
}

function destacado(html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>
<td bgcolor="#ECFDF5" style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:14px; padding:14px 16px; font-size:15px; line-height:1.5; color:#064E3B;">${html}</td>
</tr></table>`
}

/** Encabezado menta con el logo, tarjeta blanca y pie (tablas y estilos en línea: Gmail y Outlook ignoran CSS externo). */
function plantilla(titulo: string, resumen: string, cuerpo: string) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${titulo}</title></head>
<body style="margin:0; padding:0; background:#EEF6F1;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0;">${resumen}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF6F1;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px; font-family:'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; color:#17211C;">
<tr><td align="center" bgcolor="#DBF3E7" style="background:#DBF3E7; background-image:linear-gradient(135deg, #DBF3E7 0%, #C9F7E1 55%, #A7F3D0 100%); border-radius:24px 24px 0 0; padding:34px 24px 30px;">
<img src="${LOGO}" width="168" height="69" alt="Kipu" style="display:block; border:0; width:168px; height:69px;">
</td></tr>
<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF; border-radius:0 0 24px 24px; padding:36px 32px 32px; box-shadow:0 12px 32px rgba(6,78,59,0.08);">
<h1 style="margin:0 0 18px; font-size:26px; line-height:1.25; font-weight:800; color:#064E3B;">${titulo}</h1>
${cuerpo}
</td></tr>
<tr><td align="center" style="padding:24px 16px 0; font-size:13px; line-height:1.6; color:#5B6B63;">
<strong style="color:#064E3B;">Kipu</strong> · Tu cuaderno de fiado, ahora digital<br>
<span style="font-size:12px; color:#7A8A82;">Este es un correo automático, por favor no respondas.</span>
</td></tr>
</table></td></tr></table>
</body></html>`
}

interface Postulante {
  nombres: string
  negocio: string
}

export function correoAceptada({ nombres, negocio }: Postulante) {
  const n = escapar(nombres)
  const t = escapar(negocio)
  return {
    asunto: '¡Tu negocio fue aprobado en Kipu!',
    html: plantilla(
      '¡Tu negocio fue aprobado!',
      `${t} ya está registrado en Kipu. Ya puedes ingresar con tu DNI.`,
      `<p style="${P}">Hola ${n},</p>
<p style="${P}">Revisamos tu solicitud y <strong>${t}</strong> ya forma parte de Kipu. Desde tu cuenta podrás registrar tus productos, tus clientes y sus compras a crédito.</p>
${destacado('🔑&nbsp; Ingresa con tu <strong>DNI</strong> y la <strong>contraseña</strong> que elegiste al enviar la solicitud. Te sirve para entrar como negocio y como cliente.')}
${boton('Ingresar a Kipu', `${APP_URL()}/login`)}
<p style="${NOTA}">¿Olvidaste tu contraseña? Puedes crear una nueva desde la pantalla de ingreso.</p>`,
    ),
  }
}

/** `motivo`: lo que escribió el Admin Sistema al denegar (se respetan sus saltos de línea). */
export function correoDenegada({ nombres, negocio, motivo }: Postulante & { motivo: string }) {
  const n = escapar(nombres)
  const t = escapar(negocio)
  return {
    asunto: 'Sobre tu solicitud en Kipu',
    html: plantilla(
      'Sobre tu solicitud',
      `Revisamos la solicitud de registro de ${t}.`,
      `<p style="${P}">Hola ${n},</p>
<p style="${P}">Revisamos la solicitud de registro de <strong>${t}</strong> y por ahora no pudimos aprobarla.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>
<td bgcolor="#FFF7ED" style="background:#FFF7ED; border:1px solid #FED7AA; border-left:4px solid #EA580C; border-radius:14px; padding:14px 16px;">
<div style="font-size:13px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#9A3412; margin-bottom:6px;">Motivo</div>
<div style="font-size:15px; line-height:1.6; color:#17211C;">${escapar(motivo).replace(/\r?\n/g, '<br>')}</div>
</td></tr></table>
<p style="${P}">Si quieres, corrige lo indicado y envía una nueva solicitud desde Kipu.</p>
${boton('Enviar una nueva solicitud', `${APP_URL()}/registro/negocio`)}
<p style="${NOTA}">Gracias por tu interés en Kipu.</p>`,
    ),
  }
}

/** Segundo paso del ingreso (login-dni). Mismo recuadro del código que supabase/templates/confirmar.html. */
export function correoCodigoIngreso({ nombres, codigo }: { nombres: string; codigo: string }) {
  return {
    asunto: `Tu código para ingresar a Kipu: ${codigo}`,
    html: plantilla(
      'Tu código para ingresar',
      `Usa el código ${codigo} para terminar de ingresar a Kipu.`,
      `<p style="${P}">Hola ${escapar(nombres)},</p>
<p style="${P}">Ingresa este código en Kipu para terminar de iniciar sesión:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>
<td align="center" bgcolor="#ECFDF5" style="background:#ECFDF5; border:2px dashed #34D399; border-radius:18px; padding:22px 12px;">
<div style="font-size:13px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:#047857; margin-bottom:8px;">Tu código</div>
<div style="font-family:'Courier New', Consolas, monospace; font-size:40px; line-height:1.1; font-weight:800; letter-spacing:12px; color:#064E3B; padding-left:12px;">${codigo}</div>
</td></tr></table>
${destacado('⏱️&nbsp; El código vence en <strong>10 minutos</strong> y sirve una sola vez.')}
<p style="${NOTA}">¿No intentaste ingresar? Alguien conoce tu contraseña: cámbiala desde "¿Olvidaste tu contraseña?" en la pantalla de ingreso.</p>`,
    ),
  }
}

/**
 * Envía sin romper la operación: si el correo falla solo se registra (la tienda ya se creó o la solicitud ya se borró).
 * Devuelve si se envió.
 */
export async function enviarCorreo(para: string, { asunto, html }: { asunto: string; html: string }) {
  try {
    const pass = Deno.env.get('SMTP_PASS')
    if (!pass) throw new Error('Falta el secreto SMTP_PASS')
    const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: REMITENTE, pass } })
    await t.sendMail({ from: `"Kipu" <${REMITENTE}>`, to: para, subject: asunto, html })
    return true
  } catch (e) {
    console.error('correo', para, e instanceof Error ? e.message : e)
    return false
  }
}
