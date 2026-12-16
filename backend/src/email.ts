import nodemailer from 'nodemailer';

type AccesTechnicien = {
  nom: string;
  email: string;
  identifiant: string;
  motDePasseTemporaire: string;
};

function echapperHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function envoyerAccesTechnicien({
  nom,
  email,
  identifiant,
  motDePasseTemporaire,
}: AccesTechnicien) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;

  if (!host || !from || !Number.isInteger(port)) {
    throw new Error('Configuration SMTP incomplète.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === 'true'
      : port === 465,
    ...(user && password
      ? {
          auth: {
            user,
            pass: password,
          },
        }
      : {}),
  });

  const nomHtml = echapperHtml(nom);
  const identifiantHtml = echapperHtml(identifiant);
  const motDePasseHtml = echapperHtml(motDePasseTemporaire);

  await transporter.sendMail({
    from,
    to: email,
    subject: 'Vos accès à Thermia Terrain',
    text: `Bonjour ${nom},

Votre compte technicien Thermia Terrain a été créé.

Identifiant : ${identifiant}
Mot de passe temporaire : ${motDePasseTemporaire}

À votre première connexion, l’application vous demandera de choisir un nouveau mot de passe.

Si vous n’attendiez pas ce message, contactez votre administrateur.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#17251e">
        <h1 style="color:#173c32">Thermia Terrain</h1>
        <p>Bonjour ${nomHtml},</p>
        <p>Votre compte technicien a été créé.</p>
        <div style="background:#f3f5f1;border-radius:12px;padding:18px">
          <p><strong>Identifiant :</strong> ${identifiantHtml}</p>
          <p><strong>Mot de passe temporaire :</strong><br>
          <code>${motDePasseHtml}</code></p>
        </div>
        <p>À votre première connexion, l’application vous demandera de choisir un nouveau mot de passe.</p>
        <p style="color:#718078;font-size:13px">
          Si vous n’attendiez pas ce message, contactez votre administrateur.
        </p>
      </div>
    `,
  });
}