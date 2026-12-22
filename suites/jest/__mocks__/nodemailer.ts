// Jest uses this module in place of nodemailer in every test file, with no jest.mock call,
// because it sits in __mocks__ next to node_modules. Every message lands in `outbox`.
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
