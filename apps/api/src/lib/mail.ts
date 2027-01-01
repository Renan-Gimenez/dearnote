import { Resend } from "resend";

import { env } from "@/config/env";

const resend = new Resend(env.RESEND_API_KEY);
const DEFAULT_FROM = `Equipe Dearnote <${env.EMAIL_FROM}>`;

export interface SendEmailParams {
  from?: string;
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async ({
  from = DEFAULT_FROM,
  to,
  subject,
  html,
}: SendEmailParams) => {
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
  });

  if (error) {
    throw new Error(error.message, { cause: error });
  }

  return { id: data?.id };
};
