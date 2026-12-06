import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveProjectRoot(startDir: string): string {
  let current = startDir;
  for (let i = 0; i < 4; i += 1) {
    if (fs.existsSync(path.join(current, 'package.json'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(__dirname, '..');
}

export const ROOT_DIR = resolveProjectRoot(__dirname);

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

export interface AppConfig {
  port: number;
  nodeEnv: string;
  zhihuAccessSecret: string;
  zhihuOAuthAppId: string;
  zhihuOAuthAppKey: string;
  zhihuOAuthRedirectUri: string;
  llmApiKey: string;
  llmBaseUrl: string;
  llmModel: string;
  demoLoginEnabled: boolean;
  cacheFilePath: string;
}

export const config: AppConfig = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  zhihuAccessSecret: (process.env.ZHIHU_ACCESS_SECRET || '').trim(),
  zhihuOAuthAppId: (process.env.ZHIHU_OAUTH_APP_ID || '').trim(),
  zhihuOAuthAppKey: (process.env.ZHIHU_OAUTH_APP_KEY || '').trim(),
  zhihuOAuthRedirectUri: (
    process.env.ZHIHU_OAUTH_REDIRECT_URI || 'http://localhost:3000/auth/zhihu/callback'
  ).trim(),
  llmApiKey: (process.env.LLM_API_KEY || '').trim(),
  llmBaseUrl: (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, ''),
  llmModel: (process.env.LLM_MODEL || 'gpt-4o-mini').trim(),
  demoLoginEnabled: process.env.DEMO_LOGIN_ENABLED !== 'false',
  cacheFilePath:
    process.platform === 'win32'
      ? path.join(ROOT_DIR, 'data', 'cache.json')
      : '/tmp/sealens-cache.json',
};

export function isOAuthConfigured(): boolean {
  return Boolean(config.zhihuOAuthAppId && config.zhihuOAuthAppKey && config.zhihuOAuthRedirectUri);
}

export function isLlmConfigured(): boolean {
  return Boolean(config.llmApiKey && config.llmBaseUrl);
}
