import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env from workspace root and current directory
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config();

const envSchema = z.object({
  PORT: z.union([z.string(), z.number()]).default('5000').transform(Number),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  GEMINI_API_KEY: z.string().optional().default(''),
  Gemini_api_key: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash'),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  DATABASE_URL: z.string().optional().default(''),
  RATE_LIMIT_WINDOW_MS: z.union([z.string(), z.number()]).default('900000').transform(Number),
  RATE_LIMIT_MAX_REQUESTS: z.union([z.string(), z.number()]).default('200').transform(Number),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  throw new Error('Invalid environment variables: ' + JSON.stringify(parsed.error.format()));
}

const rawEnv = parsed.data;
// Resolve Gemini key from either casing
const resolvedGeminiKey = (rawEnv.GEMINI_API_KEY || rawEnv.Gemini_api_key || '').trim();

export const ENV = {
  PORT: rawEnv.PORT,
  NODE_ENV: rawEnv.NODE_ENV,
  CLIENT_URL: rawEnv.CLIENT_URL,
  GEMINI_API_KEY: resolvedGeminiKey,
  GEMINI_MODEL: rawEnv.GEMINI_MODEL,
  IS_MOCK_GEMINI: resolvedGeminiKey.length === 0,
  SUPABASE_URL: rawEnv.SUPABASE_URL.trim(),
  SUPABASE_ANON_KEY: rawEnv.SUPABASE_ANON_KEY.trim(),
  SUPABASE_SERVICE_ROLE_KEY: rawEnv.SUPABASE_SERVICE_ROLE_KEY.trim(),
  DATABASE_URL: rawEnv.DATABASE_URL.trim(),
  IS_MOCK_SUPABASE: !rawEnv.SUPABASE_URL.trim() || !(rawEnv.SUPABASE_SERVICE_ROLE_KEY.trim() || rawEnv.SUPABASE_ANON_KEY.trim()),
  RATE_LIMIT_WINDOW_MS: rawEnv.RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS: rawEnv.RATE_LIMIT_MAX_REQUESTS,
};
