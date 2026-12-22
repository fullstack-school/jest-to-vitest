import nodemailer from 'nodemailer';
import { planted } from './bugs.ts';

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? '127.0.0.1',
  port: Number(process.env.SMTP_PORT ?? 2525),
});

export async function sendWelcome(user: { email: string; name: string }): Promise<void> {
  await transport.sendMail({
    from: 'hello@shop.test',
    to: planted('welcome-wrong-recipient') ? 'hello@shop.test' : user.email,
    subject: `Welcome, ${user.name}`,
    text: `Hi ${user.name}, your account is ready.`,
  });
}
