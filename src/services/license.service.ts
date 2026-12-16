import { apiRequest } from "@/lib/api-client"
import type { ApiLicense } from "@/types/api"

export async function getMyLicense() {
  const envelope = await apiRequest<ApiLicense | null>("/licenses/me")
  return { envelope, license: envelope.data }
}

export async function requestLicense() {
  const envelope = await apiRequest<ApiLicense>("/licenses/me/request", {
    method: "POST",
  })
  return { envelope, license: envelope.data }
}

export async function getPendingLicenses(page = 1, limit = 20) {
  const envelope = await apiRequest<ApiLicense[]>("/licenses/pending", {
    query: { page, limit },
  })
  return {
    envelope,
    licenses: envelope.data,
    meta: envelope.meta ?? { page, limit, total: envelope.data.length },
  }
}

export async function getLicenses(page = 1, limit = 20) {
  const envelope = await apiRequest<ApiLicense[]>("/licenses", {
    query: { page, limit },
  })
  return {
    envelope,
    licenses: envelope.data,
    meta: envelope.meta ?? { page, limit, total: envelope.data.length },
  }
}

export async function approveLicense(licenseId: string) {
  const envelope = await apiRequest<ApiLicense>(
    `/licenses/${encodeURIComponent(licenseId)}/approve`,
    { method: "POST" }
  )
  return { envelope, license: envelope.data }
}

export async function rejectLicense(licenseId: string) {
  const envelope = await apiRequest<ApiLicense>(
    `/licenses/${encodeURIComponent(licenseId)}/reject`,
    { method: "POST", body: {} }
  )
  return { envelope, license: envelope.data }
}

export async function revokeLicense(licenseId: string, reason?: string) {
  const envelope = await apiRequest<ApiLicense>(
    `/licenses/${encodeURIComponent(licenseId)}/revoke`,
    { method: "POST", body: { reason } }
  )
  return { envelope, license: envelope.data }
}
