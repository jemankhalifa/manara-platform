import { headers } from "next/headers"
import { resolveTenantHostnameFromHeaders } from "@/lib/server/tenant-config"
import { getCategoryDetailsForSlug } from "@/lib/server/category-details"
import { CategoryDetailsClient } from "./category-details-client"

type Props = { params: Promise<{ slug: string }> }

export default async function CategoryDetailsPage({ params }: Props) {
  const { slug: rawSlug } = await params
  const decodedSlug = (() => {
    try {
      return decodeURIComponent((rawSlug || "").toString())
    } catch {
      return (rawSlug || "").toString()
    }
  })()

  const h = await headers()
  const requestHost = resolveTenantHostnameFromHeaders((name) => h.get(name))

  const initialSsr = await getCategoryDetailsForSlug(decodedSlug)

  return (
    <CategoryDetailsClient
      slug={decodedSlug}
      requestHost={requestHost}
      initialSsr={initialSsr}
    />
  )
}
