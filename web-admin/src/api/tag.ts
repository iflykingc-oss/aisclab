/**
 * Tag management API
 */
import { callFunction } from '@/utils/cloudbase';

export async function listTags() {
  return callFunction('product-service', {
    action: 'listTags',
    data: {}
  });
}

export async function createTag(data: any) {
  return callFunction('product-service', {
    action: 'createTag',
    data
  });
}

export async function updateTag(data: any) {
  return callFunction('product-service', {
    action: 'updateTag',
    data
  });
}

export async function deleteTag(id: string) {
  return callFunction('product-service', {
    action: 'deleteTag',
    data: { id }
  });
}

export async function syncTags() {
  return callFunction('product-service', {
    action: 'syncTags',
    data: {}
  });
}
