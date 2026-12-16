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

export async function getPendingLicenses() {
  const envelope = await apiRequest<ApiLicense[]>("/licenses/pending")
  return { envelope, licenses: envelope.data }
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
