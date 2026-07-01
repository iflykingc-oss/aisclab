import { callFunction } from "@/utils/cloudbase"
import type {
  CertificationDef,
  UserCertification
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Certification Definitions ────────────────────────────

export function getCertifications(shopId?: string) {
  return callFunction(SERVICE, { action: 'getCertifications', data: { shopId } }) as Promise<{
    list: CertificationDef[]
  }>
}

export function getCertificationDetail(certificationId: string) {
  return callFunction(SERVICE, { action: 'getCertificationDetail', data: { certificationId } }) as Promise<CertificationDef>
}

// ─── User Certifications ──────────────────────────────────

export function getMyCertifications() {
  return callFunction(SERVICE, { action: 'getMyCertifications', data: {} }) as Promise<{
    list: UserCertification[]
  }>
}

export function awardCertification(certificationId: string) {
  return callFunction(SERVICE, { action: 'awardCertification', data: { certificationId } }) as Promise<{
    success: boolean
    certification?: UserCertification
    message?: string
  }>
}

export function checkCertificationEligibility(certificationId: string) {
  return callFunction(SERVICE, { action: 'checkCertificationEligibility', data: { certificationId } }) as Promise<{
    eligible: boolean
    missing: string[]
    progress: Record<string, number>
  }>
}

export function createCertification(params: Partial<CertificationDef>) {
  return callFunction(SERVICE, { action: 'createCertification', data: params }) as Promise<{
    certificationId: string
  }>
}
