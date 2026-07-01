/**
 * Plan management API
 */
import { callFunction } from '@/utils/cloudbase';

export async function getPlanList(params?: any) {
  return callFunction('product-service', { action: 'getPlanList', data: params || {} });
}

export async function createPlan(data: any) {
  return callFunction('product-service', { action: 'createPlan', data });
}

export async function updatePlan(data: any) {
  return callFunction('product-service', { action: 'updatePlan', data });
}

export async function deletePlan(id: string) {
  return callFunction('product-service', { action: 'deletePlan', data: { id } });
}
