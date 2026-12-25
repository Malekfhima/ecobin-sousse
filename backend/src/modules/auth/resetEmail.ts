const FONT = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/**
 * E-mail du code de mot de passe oublie. Tableaux et styles en ligne : les messageries
 * ignorent les feuilles de style. Aucune image, souvent bloquee par defaut.
 */
export function resetEmail(code: string, minutes: number) {
  const intro = 'Vous avez demandé à changer votre mot de passe. Saisissez ce code dans l’application :';
  const validity = `Valable ${minutes} minutes, utilisable une seule fois.`;
  const secret = 'Ne communiquez ce code à personne. Notre équipe ne vous le demandera jamais.';
  const ignore = 'Vous n’avez rien demandé ? Ignorez cet e-mail : votre mot de passe ne change pas.';
  const footer = 'E-mail automatique, merci de ne pas y répondre.';

  return {
    subject: 'Votre code EcoSousse',
    text: ['Bonjour,', intro, code, validity, secret, ignore, `EcoSousse\n${footer}`].join('\n\n'),
    html: `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Votre code EcoSousse</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;">
<div style="display:none;max-height:0;overflow:hidden;">${validity}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F5F9;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;border-collapse:separate;overflow:hidden;">
    <tr><td style="padding:24px 32px;background-color:#166534;${FONT};">
      <div style="font-size:22px;font-weight:700;color:#FFFFFF;">EcoSousse</div>
      <div style="padding-top:2px;font-size:13px;color:#DCFCE7;">Pour une ville plus propre</div>
    </td></tr>
    <tr><td style="padding:32px;${FONT};font-size:15px;line-height:24px;color:#475569;">
      <h1 style="margin:0 0 16px;font-size:22px;line-height:30px;color:#0F172A;">Votre code de vérification</h1>
      <p style="margin:0 0 8px;">Bonjour,</p>
      <p style="margin:0 0 24px;">${intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding:20px 8px;background-color:#F0FDF4;border:1px solid #BBF7D0;border-radius:12px;">
          <div style="font-family:Consolas,Menlo,'Courier New',monospace;font-size:36px;line-height:44px;font-weight:700;letter-spacing:8px;padding-left:8px;color:#166534;">${code}</div>
          <div style="padding-top:6px;${FONT};font-size:13px;line-height:18px;color:#475569;">${validity}</div>
        </td></tr>
      </table>
      <p style="margin:24px 0 0;padding:12px 16px;background-color:#FEF3C7;border-radius:10px;font-size:14px;line-height:21px;color:#854D0E;">${secret}</p>
      <p style="margin:24px 0 0;font-size:14px;line-height:21px;">${ignore}</p>
    </td></tr>
    <tr><td align="center" style="padding:16px 32px;border-top:1px solid #E2E8F0;${FONT};font-size:12px;line-height:18px;color:#64748B;">${footer}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`,
  };
}
