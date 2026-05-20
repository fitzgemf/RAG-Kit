import { createHash } from 'crypto';

export function md5(content: string): string {
  return createHash('md5').update(content).digest('hex');
}

export function generateId(prefix: string = ''): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return prefix ? `${prefix}-${timestamp}-${random}` : `${timestamp}-${random}`;
}
