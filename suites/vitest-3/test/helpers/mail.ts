import * as nodemailer from 'nodemailer';
import type { SentMail } from '../../__mocks__/nodemailer.ts';

// Every message the app sent in this test file, recorded by __mocks__/nodemailer.ts.
export const outbox = (nodemailer as unknown as { outbox: SentMail[] }).outbox;
