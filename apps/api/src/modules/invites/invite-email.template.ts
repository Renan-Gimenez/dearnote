const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export interface BuildInviteEmailParams {
  ownerName: string;
  inviteUrl: string;
  expiresInMinutes: number;
}

export const buildInviteEmailHtml = ({
  ownerName,
  inviteUrl,
  expiresInMinutes,
}: BuildInviteEmailParams) => {
  const safeOwnerName = escapeHtml(ownerName);
  const safeInviteUrl = escapeHtml(inviteUrl);

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Convite para o Dearnote</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f6f4ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f1d1a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f4ef;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e7e2d8;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:32px 36px 24px 36px;border-bottom:1px solid #f0ece3;">
                <span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#1f1d1a;">
                  Dearnote
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 36px;">
                <p style="margin:0 0 8px 0;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#8a8175;">
                  Convite privado
                </p>
                <h1 style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.3;font-weight:600;color:#1f1d1a;">
                  Você foi convidado para ler o diário de ${safeOwnerName}
                </h1>
                <p style="margin:0 0 28px 0;font-size:15px;line-height:1.6;color:#575148;">
                  Para aceitar o convite e acessar este diário, clique no botão abaixo.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px 0;">
                  <tr>
                    <td align="center" bgcolor="#1f1d1a" style="border-radius:10px;">
                      <a href="${safeInviteUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">
                        Confirmar acesso
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#6b655c;">
                  Este link é de uso único e expira em <strong>${expiresInMinutes} minutos</strong>.
                </p>
                <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#8a8175;">
                  Se o botão não funcionar, copie e cole este endereço no navegador:
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;">
                  <a href="${safeInviteUrl}" style="color:#1f1d1a;text-decoration:underline;">${safeInviteUrl}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px;background-color:#faf9f6;border-top:1px solid #f0ece3;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#8a8175;">
                  Se você não esperava este convite, pode ignorar este e-mail com segurança.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0 0;font-size:12px;color:#9b9286;">
            Enviado por Equipe Dearnote
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};
