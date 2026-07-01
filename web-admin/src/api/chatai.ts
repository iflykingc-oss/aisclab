/**
 * ChatAI API
 */
import { callFunction } from '@/utils/cloudbase';

export async function generateCopy(params: any) {
  return callFunction('ai-service', {
    action: 'generateCopy',
    params
  });
}
