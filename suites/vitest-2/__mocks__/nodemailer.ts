// Vitest uses this module in place of nodemailer in every test file, because test/setup-db.ts
// calls vi.mock('nodemailer') and this file sits in __mocks__ next to node_modules. Every message lands in `outbox`.
export type SentMail = { from: string; to: string; subject: string; text: string };

export const outbox: SentMail[] = [];

export function createTransport() {
  return {
    async sendMail(message: SentMail) {
      outbox.push(message);
      return { messageId: `<${outbox.length}@test>` };
    },
  };
}

export default { createTransport };
