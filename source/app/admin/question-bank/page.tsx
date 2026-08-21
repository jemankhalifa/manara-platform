"use client"

import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import QuestionBankPageContent from "@/components/admin/question-bank-page-content"
import { api } from "@/hooks/use-api"

export default function QuestionBankPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <QuestionBankPageContent
        fetchItems={() => api.getAdminQuestionBank()}
        createItem={(data) => api.createAdminQuestionBankItem(data)}
        updateItem={(id, data) => api.updateAdminQuestionBankItem(id, data)}
        deleteItem={(id) => api.deleteAdminQuestionBankItem(id)}
        reorderItems={(category, itemIds, folderId) =>
          api.reorderAdminQuestionBank(category, itemIds, folderId)
        }
        fetchFolders={() => api.getAdminQuestionBankFolders()}
        createFolder={(data) => api.createAdminQuestionBankFolder(data)}
        updateFolder={(id, data) => api.updateAdminQuestionBankFolder(id, data)}
        deleteFolder={(id) => api.deleteAdminQuestionBankFolder(id)}
        moveQuestionsToFolder={(folderId, questionIds) =>
          api.moveAdminQuestionsToFolder(folderId, questionIds)
        }
        assignVariant="admin"
      />
    </Suspense>
  )
}
