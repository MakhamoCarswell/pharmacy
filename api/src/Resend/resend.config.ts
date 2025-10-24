require('dotenv').config();
import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

export const resend = new Resend(process.env.RESEND_API_KEY as string); 

export const sender = {
  email: process.env.SENDER_EMAIL,
  name: "Pharmacy",
};
