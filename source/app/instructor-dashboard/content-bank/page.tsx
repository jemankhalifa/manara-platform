"use client"

import ContentBankPageContent from "@/components/admin/content-bank-page-content"
import { api } from "@/hooks/use-api"

export default function InstructorContentBankPage() {
  return (
    <ContentBankPageContent
      fetchItems={() => api.getInstructorContentBank()}
      createItem={(data) => api.createInstructorContentBankItem(data)}
      deleteItem={(id) => api.deleteInstructorContentBankItem(id)}
      assignVariant="instructor"
    />
  )
}
