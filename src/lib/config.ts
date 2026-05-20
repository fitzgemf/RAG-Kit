import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { RagKitConfig, RagKitConfigSchema } from '../types.js';

export function loadConfig(configPath: string = 'ragkit.config.json'): RagKitConfig {
  const fullPath = join(process.cwd(), configPath);
  
  if (!existsSync(fullPath)) {
    throw new Error(`Configuration file not found: ${configPath}\nRun 'ragkit init' to create one.`);
  }
  
  try {
    const content = readFileSync(fullPath, 'utf-8');
    const json = JSON.parse(content);
    return RagKitConfigSchema.parse(json);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in ${configPath}: ${error.message}`);
    }
    throw error;
  }
}

export function getApiKey(provider: 'anthropic' | 'openai', configKey?: string): string {
  const envKey = provider === 'anthropic' ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY';
  const apiKey = configKey || process.env[envKey];
  
  if (!apiKey) {
    throw new Error(
      `API key not found for ${provider}. ` +
      `Set ${envKey} environment variable or add it to ragkit.config.json`
    );
  }
  
  return apiKey;
}
