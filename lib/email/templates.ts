import type { UmbraEmailContent, UmbraEmailKind, UmbraEmailOptions } from '@/types';

// Shared by actual Resend messages and the generated Supabase Auth templates.
// No questionnaire answers, profiles or model outputs belong in an email.
const COPY: Record<UmbraEmailKind, { eyebrow: string; subject: string; titleLight: string; titleBold: string; body: string; action?: string; note: string }> = {
  welcome: {
    eyebrow: 'Bienvenida',
    subject: 'umbra — tu cuenta está lista',
    titleLight: 'Tu cabeza,\n',
    titleBold: 'en palabras.',
    body: 'Tu cuenta ya está creada. Podés empezar con una situación que te esté dando vueltas, responder las preguntas a tu ritmo y elegir una actividad concreta para llevarte a tu día.',
    action: 'Empezar en umbra',
    note: 'Podés avanzar a tu ritmo. El cuestionario de 30 frases es opcional y en el chat elegís en cada mensaje si viaja tu historia.',
  },
  confirmation: {
    eyebrow: 'Confirmación',
    subject: 'umbra — confirmá tu email y empezamos',
    titleLight: 'Un clic\n',
    titleBold: 'y empezamos.',
    body: 'Te damos la bienvenida a umbra. Confirmá que este email es tuyo para activar tu cuenta y empezar a escribir con tus propias palabras.',
    action: 'Confirmar mi email',
    note: 'Si no creaste esta cuenta, podés ignorar este mensaje. No hace falta que hagas nada.',
  },
  invite: {
    eyebrow: 'Invitación',
    subject: 'umbra — te invitaron a entrar',
    titleLight: 'Tenés una\n',
    titleBold: 'invitación.',
    body: 'Te invitaron a crear una cuenta en umbra: un espacio para poner en palabras lo que te pasa, leer otra perspectiva con sus fuentes a la vista y elegir algo concreto para probar.',
    action: 'Aceptar invitación',
    note: 'Aceptar la invitación no implica autorizar el uso de tus datos para investigación. Esa decisión es aparte y siempre opcional.',
  },
  recovery: {
    eyebrow: 'Acceso y seguridad',
    subject: 'umbra — recuperá el acceso a tu cuenta',
    titleLight: 'Creá una nueva\n',
    titleBold: 'contraseña.',
    body: 'Recibimos un pedido para restablecer la contraseña de tu cuenta. Tus respuestas, tu lectura y tus conversaciones siguen intactas: usá este enlace para elegir una clave nueva y volver a entrar.',
    action: 'Cambiar mi contraseña',
    note: 'Si no lo pediste vos, ignorá este mensaje. Tu contraseña actual no cambia por recibirlo.',
  },
  magic_link: {
    eyebrow: 'Acceso',
    subject: 'umbra — tu enlace para entrar',
    titleLight: 'Volvé a\n',
    titleBold: 'tu espacio.',
    body: 'Este es el enlace que pediste para entrar a umbra sin escribir tu contraseña. Usalo solamente vos y no lo reenvíes.',
    action: 'Entrar a umbra',
    note: 'El enlace es de un solo uso. Si vence, pedí uno nuevo desde la pantalla donde solicitaste el acceso.',
  },
  email_change: {
    eyebrow: 'Cambio de email',
    subject: 'umbra — confirmá el cambio de email',
    titleLight: 'Confirmemos\n',
    titleBold: 'este cambio.',
    body: 'Se solicitó cambiar el email asociado a tu cuenta. Confirmá la solicitud con el botón de abajo. Por seguridad, puede ser necesario confirmar desde ambas direcciones.',
    action: 'Confirmar cambio de email',
    note: 'Si no pediste este cambio, no lo confirmes y revisá el acceso a tu cuenta.',
  },
  reauthentication: {
    eyebrow: 'Verificación',
    subject: 'umbra — tu código de verificación',
    titleLight: 'Un paso más\n',
    titleBold: 'por seguridad.',
    body: 'Usá este código para confirmar que sos vos antes de continuar con la operación que solicitaste.',
    note: 'No compartas este código. Umbra no te lo va a pedir por chat. Si no lo solicitaste, ignorá este mensaje.',
  },
  password_changed: {
    eyebrow: 'Seguridad',
    subject: 'umbra — cambió tu contraseña',
    titleLight: 'Tu contraseña\n',
    titleBold: 'fue actualizada.',
    body: 'La contraseña de tu cuenta acaba de cambiar. Si lo hiciste vos, no necesitás hacer nada más.',
    action: 'Revisar el acceso a mi cuenta',
    note: 'Si no reconocés este cambio, restablecé la contraseña desde la pantalla de acceso.',
  },
  email_changed: {
    eyebrow: 'Seguridad',
    subject: 'umbra — cambió el email de tu cuenta',
    titleLight: 'Tu email\n',
    titleBold: 'fue actualizado.',
    body: 'Se completó un cambio de email en tu cuenta de umbra. Este aviso te permite comprobar que haya sido una decisión tuya.',
    action: 'Revisar el acceso a mi cuenta',
    note: 'Si no reconocés este cambio, revisá de inmediato el acceso a tu cuenta. No respondas con contraseñas ni códigos.',
  },
  delete_confirmation: {
    eyebrow: 'Baja de cuenta',
    subject: 'umbra — confirmá la eliminación de tu cuenta',
    titleLight: 'Antes de\n',
    titleBold: 'despedirnos.',
    body: 'Pediste eliminar tu cuenta. Al confirmar se borrarán tu perfil, lectura, conversaciones, actividades y carta al futuro. Esta acción no se puede deshacer.',
    action: 'Revisar y confirmar eliminación',
    note: 'Si no pediste eliminar tu cuenta, ignorá este mensaje. Abrir el enlace muestra una pantalla de confirmación; no borra nada por sí solo.',
  },
};

export const EMAIL_KINDS = Object.keys(COPY) as UmbraEmailKind[];
export const emailSubject = (kind: UmbraEmailKind): string => COPY[kind].subject;
const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

function checkedUrl(value: string): string {
  // Exact Go-template variables only; never interpolate arbitrary template code.
  if (['{{ .ConfirmationURL }}', '{{ .SiteURL }}', '{{ .SiteURL }}/login', '{{ .SiteURL }}/forgot-password'].includes(value)) return value;
  const parsed = new URL(value);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error('Invalid email URL');
  return value.replace(/\/$/, '');
}

export function renderUmbraEmail(options: UmbraEmailOptions): UmbraEmailContent {
  const copy = COPY[options.kind];
  const site = checkedUrl(options.siteUrl);
  const action = options.actionUrl ? checkedUrl(options.actionUrl) : `${site}/login`;
  const logo = `${site}/brand/email-lockup.png`;
  const stamp = `${site}/brand/email-aperture.png`;
  const isWelcome = options.kind === 'welcome' || options.kind === 'confirmation';
  let expiry = '';
  if (options.expiresAt) {
    const remaining = new Date(options.expiresAt).getTime() - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) throw new Error('Email link already expired');
    expiry = `El enlace vence en ${Math.max(1, Math.ceil(remaining / 60000))} minutos y se puede usar una sola vez.`;
  }
  const code = options.kind === 'reauthentication' ? options.code : undefined;
  if (options.kind === 'reauthentication' && !code) throw new Error('Verification code required');

  const plainTitle = `${copy.titleLight}${copy.titleBold}`.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  const formattedTitle = `${escapeHtml(copy.titleLight).replace(/\n/g, '<br>')}<strong style="font-weight:700;color:#ffffff">${escapeHtml(copy.titleBold).replace(/\n/g, '<br>')}</strong>`;
  const preview = options.preview
    ? '<p style="margin:0 0 22px;padding:12px 16px;border-radius:14px;background:#ecece6;font-size:13px;line-height:1.5;color:#45453f">Vista de diseño con datos ficticios. Los botones no realizan operaciones sobre una cuenta.</p>'
    : '';
  const codeBlock = code
    ? `<div style="margin:28px 0;padding:24px;border-radius:20px;background:#f4f4ef;border:1px solid #d6d6cf;text-align:center;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:#0b0b0a">${escapeHtml(code)}</div>`
    : '';
  const cta = copy.action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 24px;width:100%"><tr><td align="left"><a href="${escapeHtml(action)}" style="display:inline-block;background:#0b0b0a;color:#ffffff;border:1px solid #0b0b0a;border-radius:999px;padding:16px 30px;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.35;font-weight:600;text-align:center">${escapeHtml(copy.action)}</a></td></tr></table>`
    : '';
  const noteCard = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0;background:#f7f7f4;border:1px solid #e4e4dc;border-radius:18px"><tr><td style="padding:18px 20px">${expiry ? `<p style="margin:0 0 8px;color:#0b0b0a;font-size:14px;font-weight:600;line-height:1.55">${escapeHtml(expiry)}</p>` : ''}<p style="margin:0;color:#45453f;font-size:14px;line-height:1.65">${escapeHtml(copy.note)}</p></td></tr></table>`;
  const steps = isWelcome
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 4px;border-top:1px solid #e4e4dc"><tr><td colspan="2" style="padding:22px 0 6px;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#5a5a53">Cómo sigue tu recorrido</td></tr>${[
      ['01', 'Contá con tus palabras.', 'Respondé ocho preguntas breves o traé un texto que ya tengas.'],
      ['02', 'Leé otra perspectiva.', 'Una lectura orientativa con sus fuentes y límites siempre a la vista.'],
      ['03', 'Conversá con control.', 'En cada mensaje elegís si viaja tu historia y podés abrir lo citado.'],
    ].map(([n, title, body]) => `<tr><td width="40" valign="top" style="padding:14px 0 0;color:#5a5a53;font-family:Georgia,'Times New Roman',serif;font-size:18px">${n}</td><td style="padding:14px 0 0"><strong style="font-size:15px;color:#0b0b0a">${title}</strong><p style="margin:4px 0 0;color:#45453f;font-size:14px;line-height:1.6">${body}</p></td></tr>`).join('')}</table>`
    : '';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(copy.subject)}</title><style>@media(max-width:620px){.outer{padding:12px!important}.shell{border-radius:20px!important}.pad{padding:26px 22px!important}.headline{font-size:32px!important}.brand{width:144px!important;height:auto!important}.stamp{width:54px!important;height:54px!important}}a:focus-visible{outline:3px solid #0b0b0a;outline-offset:4px}</style></head><body style="margin:0;padding:0;background:#ecece6;color:#0b0b0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all">${escapeHtml(copy.body)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ecece6"><tr><td class="outer" align="center" style="padding:32px 16px"><table class="shell" role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:28px;overflow:hidden;border:1px solid #d6d6cf">
<tr><td class="pad" bgcolor="#0b0b0a" style="padding:36px 40px 38px;background:#0b0b0a;color:#f7f7f4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="middle"><img class="brand" src="${escapeHtml(logo)}" alt="umbra" width="168" height="39" style="display:block;border:0;color:#ffffff;font-family:Georgia,serif;font-size:28px"></td><td align="right" valign="middle"><img class="stamp" src="${escapeHtml(stamp)}" width="62" height="62" alt="" style="display:block;border:0"></td></tr></table><p style="margin:28px 0 0;font-size:12px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:#c9c9c2">${escapeHtml(copy.eyebrow)}</p><h1 class="headline" style="margin:12px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,Helvetica,sans-serif;font-size:40px;font-weight:300;line-height:1.1;letter-spacing:-1.2px;color:#f4f4ef">${formattedTitle}</h1></td></tr>
<tr><td class="pad" style="padding:34px 40px 36px;background:#ffffff">${preview}<p style="margin:0;font-size:17px;line-height:1.7;color:#0b0b0a">${escapeHtml(copy.body)}</p>${codeBlock}${cta}${noteCard}${steps}${copy.action ? `<p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e4e4dc;font-size:12px;line-height:1.7;color:#5a5a53">Si el botón no abre, copiá y pegá este enlace en tu navegador:<br><a href="${escapeHtml(action)}" style="color:#45453f;word-break:break-all;overflow-wrap:anywhere;text-decoration:underline">${escapeHtml(action)}</a></p>` : ''}</td></tr>
<tr><td class="pad" style="padding:24px 40px;background:#f7f7f4;border-top:1px solid #e4e4dc;color:#5a5a53"><p style="margin:0 0 8px;font-size:13px;line-height:1.65;color:#45453f"><strong>umbra</strong> · Autoconocimiento, con tus propias palabras.<br>Umbra no es terapia ni ofrece diagnósticos.</p><p style="margin:0;font-size:12px;line-height:1.8"><a href="${escapeHtml(site)}/privacy" style="color:#45453f;text-decoration:underline">Privacidad</a> &nbsp;·&nbsp; <a href="${escapeHtml(site)}/terms" style="color:#45453f;text-decoration:underline">Términos de uso</a> &nbsp;·&nbsp; <a href="${escapeHtml(site)}/guia" style="color:#45453f;text-decoration:underline">Cómo funciona</a></p></td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    options.preview ? 'VISTA DE DISEÑO. Datos ficticios; no realiza operaciones.' : '',
    `umbra · ${copy.eyebrow}`,
    plainTitle,
    copy.body,
    code ? `Código: ${code}` : '',
    copy.action ? `${copy.action}: ${action}` : '',
    expiry,
    copy.note,
    isWelcome ? '1. Contá con tus palabras.\n2. Leé otra perspectiva.\n3. Conversá con control.' : '',
    'Umbra no es terapia ni ofrece diagnósticos.',
    `Privacidad: ${site}/privacy`,
    `Términos: ${site}/terms`,
  ].filter(Boolean).join('\n\n');
  return { subject: copy.subject, html, text };
}
