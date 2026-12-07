// helpers/env.ts
import dotenv from 'dotenv';
dotenv.config();

export const BASE_URL = process.env.BASE_URL!;
export const API_URL = process.env.API_URL!;

export const credentials = {
  login: process.env.TEST_LOGIN!,
  password: process.env.TEST_PASSWORD!,
};

export const adminCredentials = {
  login: process.env.ADMIN_LOGIN!,
  password: process.env.ADMIN_PASSWORD!,
};