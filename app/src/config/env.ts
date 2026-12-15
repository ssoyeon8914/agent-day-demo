import { z } from 'zod';

export const env = {
  get databaseUrl() { return z.url().parse(process.env.DATABASE_URL); },
  get apiBaseUrl() { return z.url().parse(process.env.API_BASE_URL); },
  get readonlyDatabaseUrl() { return z.url().parse(process.env.READONLY_DATABASE_URL); },
  get model() { return z.string().min(1).parse(process.env.GENERATIVE_UI_MODEL); },
  get copilotToken() { return process.env.COPILOT_GITHUB_TOKEN || process.env.GITHUB_TOKEN; },
};
