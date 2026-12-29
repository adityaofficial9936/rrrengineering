import mail from "nodemailer";
const env = process.env;
export function ready() {
  return Boolean(
    env.EMAIL_ENABLED === "true" &&
    env.SMTP_HOST &&
    env.SMTP_USER &&
    env.SMTP_PASS,
  );
}
export async function send(
  to: string,
  subject: string,
  text: string,
  attachment?: { filename: string; content: Buffer },
) {
  if (!ready()) throw Error("Mail disabled");
  const transport = mail.createTransport({
    host: env.SMTP_HOST,
    port: 587,
    requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  return transport.sendMail({
    from: env.SMTP_USER,
    to: { name: "", address: to },
    subject,
    text,
    attachments: attachment ? [attachment] : [],
  });
}
