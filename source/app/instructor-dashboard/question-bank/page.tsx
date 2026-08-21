"use client"

import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import QuestionBankPageContent from "@/components/admin/question-bank-page-content"
import { api } from "@/hooks/use-api"

export default function InstructorQuestionBankPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <QuestionBankPageContent
        fetchItems={() => api.getInstructorQuestionBank()}
        createItem={(data) => api.createInstructorQuestionBankItem(data)}
        updateItem={(id, data) => api.updateInstructorQuestionBankItem(id, data)}
        deleteItem={(id) => api.deleteInstructorQuestionBankItem(id)}
        reorderItems={(category, itemIds, folderId) => api.reorderInstructorQuestionBank(category, itemIds, folderId)}
        fetchFolders={() => api.getInstructorQuestionBankFolders()}
        createFolder={(data) => api.createInstructorQuestionBankFolder(data)}
        updateFolder={(id, data) => api.updateInstructorQuestionBankFolder(id, data)}
        deleteFolder={(id) => api.deleteInstructorQuestionBankFolder(id)}
        moveQuestionsToFolder={(folderId, questionIds) =>
          api.moveInstructorQuestionsToFolder(folderId, questionIds)
        }
        assignVariant="instructor"
      />
    </Suspense>
  )
}
