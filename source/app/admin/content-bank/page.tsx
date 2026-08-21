"use client"

import ContentBankPageContent from "@/components/admin/content-bank-page-content"
import { api } from "@/hooks/use-api"

export default function ContentBankPage() {
  return (
    <ContentBankPageContent
      fetchItems={() => api.getAdminContentBank()}
      createItem={(data) => api.createAdminContentBankItem(data)}
      deleteItem={(id) => api.deleteAdminContentBankItem(id)}
      assignVariant="admin"
    />
  )
}
