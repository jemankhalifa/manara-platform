"use client"

import { useEffect, useMemo, useState } from "react"
import { useApi, api } from "@/hooks/use-api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useStore } from "@/lib/store"
import { parseLocalizedPlanText, serializeLocalizedPlanText } from "@/lib/localized-plan-text"
import { useAdminI18n } from "@/hooks/use-admin-i18n"

type GlobalPlan = {
  id: string
  name: string
  description?: string | null
  price: number
  durationDays: number
  isActive: boolean
  _count?: { subscriptions?: number }
}

type CoursePlan = {
  id: string
  name: string
  price: number
  durationDays: number
  isActive: boolean
  courseId: string
  course?: { id: string; title: string }
  _count?: { subscriptions?: number }
}

type CourseLite = { id: string; title: string }

type Scope = "global" | "course"
type Subscriber = {
  id: string
  status: string
  startDate: string
  endDate: string
  studentId?: string
  studentName?: string
  studentEmail?: string
  student?: { id: string; name?: string; email?: string }
  user?: { id: string; name?: string; email?: string }
}

export default function GlobalPlansPage() {
  const { showToast } = useStore()
  const { t, dir, isAr } = useAdminI18n()
  const [scope, setScope] = useState<Scope>("global")
  const [form, setForm] = useState({
    name: "",
    nameEn: "",
    description: "",
    descriptionEn: "",
    price: "",
    durationDays: "",
    courseId: "",
  })
  const [descDialog, setDescDialog] = useState<{
    planId: string
    name: string
    nameEn: string
    text: string
    textEn: string
  } | null>(null)
  const [descSaving, setDescSaving] = useState(false)
  const [studentId, setStudentId] = useState("")
  const [assignTarget, setAssignTarget] = useState<{ kind: Scope; planId: string; courseId?: string } | null>(null)
  const [subscribersLoading, setSubscribersLoading] = useState(false)
  const [subscriberTarget, setSubscriberTarget] = useState<{ kind: Scope; planName: string } | null>(null)
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])

  const globalPlansApi = useApi<GlobalPlan[]>(() => api.getGlobalPlans(), { immediate: true })
  const coursePlansApi = useApi<CoursePlan[]>(() => api.getAllCoursePlans(), { immediate: true })
  const coursesApi = useApi<{ courses?: CourseLite[]; data?: CourseLite[] } | CourseLite[]>(
    () => api.getCourses({ limit: 200 }),
    { immediate: true }
  )

  const globalPlans: GlobalPlan[] = Array.isArray(globalPlansApi.data) ? globalPlansApi.data : []
  const coursePlans: CoursePlan[] = Array.isArray(coursePlansApi.data) ? coursePlansApi.data : []

  const courses: CourseLite[] = useMemo(() => {
    const raw: any = coursesApi.data
    if (Array.isArray(raw)) return raw
    if (Array.isArray(raw?.courses)) return raw.courses
    if (Array.isArray(raw?.data)) return raw.data
    return []
  }, [coursesApi.data])

  useEffect(() => {
    if (scope === "course" && !form.courseId && courses[0]?.id) {
      setForm((p) => ({ ...p, courseId: courses[0].id }))
    }
  }, [scope, courses, form.courseId])

  const refetchAll = () => {
    globalPlansApi.refetch()
    coursePlansApi.refetch()
  }

  const onCreate = async () => {
    const price = Number(form.price)
    const durationDays = Number(form.durationDays)
    if (!form.name.trim() || Number.isNaN(price) || Number.isNaN(durationDays)) {
      showToast(t("globalPlans.fillFields"), "error")
      return
    }
    if (scope === "course" && !form.courseId) {
      showToast(t("globalPlans.selectCourse"), "error")
      return
    }

    const res =
      scope === "global"
        ? await api.createGlobalPlan({
            name: serializeLocalizedPlanText(form.name, form.nameEn),
            description:
              form.description.trim() || form.descriptionEn.trim()
                ? serializeLocalizedPlanText(form.description, form.descriptionEn)
                : undefined,
            price,
            durationDays,
            isActive: true,
          })
        : await api.createCoursePlan({
            courseId: form.courseId,
            name: form.name.trim(),
            price,
            durationDays,
            isActive: true,
          })

    if (res.success) {
      showToast(t("globalPlans.planCreated"))
      setForm({
        name: "",
        nameEn: "",
        description: "",
        descriptionEn: "",
        price: "",
        durationDays: "",
        courseId: scope === "course" ? form.courseId : "",
      })
      refetchAll()
      return
    }
    showToast(res.message || t("globalPlans.planCreateFailed"), "error")
  }

  const onDeleteGlobal = async (id: string) => {
    const res = await api.deleteGlobalPlan(id)
    if (res.success) {
      showToast(t("globalPlans.planDeleted"))
      refetchAll()
      return
    }
    showToast(res.message || t("globalPlans.planDeleteFailed"), "error")
  }

  const onDeleteCourse = async (id: string) => {
    const res = await api.deleteCoursePlan(id)
    if (res.success) {
      showToast(t("globalPlans.planDeleted"))
      refetchAll()
      return
    }
    showToast(res.message || t("globalPlans.planDeleteFailed"), "error")
  }

  const onToggleGlobal = async (plan: GlobalPlan) => {
    const res = await api.updateGlobalPlan(plan.id, { isActive: !plan.isActive })
    if (res.success) {
      showToast(t("globalPlans.planStatusUpdated"))
      refetchAll()
      return
    }
    showToast(res.message || t("globalPlans.planStatusFailed"), "error")
  }

  const onToggleCourse = async (plan: CoursePlan) => {
    const res = await api.updateCoursePlan(plan.id, { isActive: !plan.isActive })
    if (res.success) {
      showToast(t("globalPlans.planStatusUpdated"))
      refetchAll()
      return
    }
    showToast(res.message || t("globalPlans.planStatusFailed"), "error")
  }

  const onAssign = async () => {
    if (!assignTarget || !studentId.trim()) return
    const res =
      assignTarget.kind === "global"
        ? await api.assignGlobalPlan(assignTarget.planId, { studentId: studentId.trim() })
        : await api.assignCoursePlan(assignTarget.planId, {
            studentId: studentId.trim(),
            courseId: assignTarget.courseId || "",
          })
    if (res.success) {
      showToast(t("globalPlans.assignSuccess"))
      setStudentId("")
      setAssignTarget(null)
      return
    }
    showToast(res.message || t("globalPlans.assignFailed"), "error")
  }

  const onSaveGlobalDescription = async () => {
    if (!descDialog) return
    setDescSaving(true)
    try {
      const trimmedName = descDialog.name.trim()
      const trimmedNameEn = descDialog.nameEn.trim()
      const trimmed = descDialog.text.trim()
      const trimmedEn = descDialog.textEn.trim()
      if (!trimmedName && !trimmedNameEn) {
        showToast(t("globalPlans.planNameRequired"), "error")
        return
      }
      const res = await api.updateGlobalPlan(descDialog.planId, {
        name: serializeLocalizedPlanText(trimmedName, trimmedNameEn),
        description:
          trimmed.length > 0 || trimmedEn.length > 0
            ? serializeLocalizedPlanText(trimmed, trimmedEn)
            : null,
      })
      if (res.success) {
        showToast(t("globalPlans.descriptionSaved"))
        setDescDialog(null)
        refetchAll()
        return
      }
      showToast(res.message || t("globalPlans.descriptionSaveFailed"), "error")
    } finally {
      setDescSaving(false)
    }
  }

  const onViewSubscribers = async (kind: Scope, planId: string, planName: string) => {
    setSubscribersLoading(true)
    setSubscriberTarget({ kind, planName })
    try {
      const res =
        kind === "global"
          ? await api.getGlobalPlanSubscribers(planId)
          : await api.getCoursePlanSubscribers(planId)
      if (res.success) {
        const raw = Array.isArray((res as any).data) ? (res as any).data : []
        const normalized: Subscriber[] = raw.map((item: any) => ({
          ...item,
          student: item?.student || item?.user,
        }))
        const missingIds = Array.from(
          new Set(
            normalized
              .filter((s) => !s.student?.name || !s.student?.email)
              .map((s) => s.studentId || s.student?.id)
              .filter((v): v is string => Boolean(v))
          )
        )
        if (missingIds.length > 0) {
          const userResults = await Promise.all(
            missingIds.map(async (id) => {
              try {
                const userRes = await api.getAdminUserDetail(id)
                return userRes.success ? (userRes as any).data : null
              } catch {
                return null
              }
            })
          )
          const userMap = new Map(
            userResults
              .filter((u): u is { id: string; name?: string; email?: string } => Boolean(u?.id))
              .map((u) => [u.id, u])
          )
          const merged = normalized.map((s) => {
            const sid = s.studentId || s.student?.id
            const fallback = sid ? userMap.get(sid) : undefined
            if (!fallback) return s
            return {
              ...s,
              student: {
                id: s.student?.id || fallback.id,
                name: s.student?.name || fallback.name,
                email: s.student?.email || fallback.email,
              },
            }
          })
          setSubscribers(merged)
          return
        }
        setSubscribers(normalized)
        return
      }
      showToast(res.message || t("globalPlans.subscribersLoadFailed"), "error")
      setSubscribers([])
    } catch {
      showToast(t("globalPlans.subscribersLoadFailed"), "error")
      setSubscribers([])
    } finally {
      setSubscribersLoading(false)
    }
  }

  const loading = globalPlansApi.loading || coursePlansApi.loading

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">{t("globalPlans.title")}</h1>
        <p className="text-sm text-[#64748B]">{t("globalPlans.pageSubtitle")}</p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-4">
        <h2 className="font-semibold">{t("globalPlans.addNewPlan")}</h2>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-[#64748B]">{t("globalPlans.planScope")}</span>
          <div className="inline-flex rounded-lg border border-[#E2E8F0] overflow-hidden">
            <button
              type="button"
              onClick={() => setScope("global")}
              className={`px-4 py-2 text-sm transition ${
                scope === "global" ? "bg-[#0d9488] text-white" : "bg-white text-[#0F172A]"
              }`}
            >
              {t("globalPlans.typeAllCourses")}
            </button>
            <button
              type="button"
              onClick={() => setScope("course")}
              className={`px-4 py-2 text-sm transition border-r border-[#E2E8F0] ${
                scope === "course" ? "bg-[#0d9488] text-white" : "bg-white text-[#0F172A]"
              }`}
            >
              {t("globalPlans.typeSingleCourse")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>{t("globalPlans.planName")}</Label>
            <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          {scope === "global" && (
            <div>
              <Label>{t("globalPlans.planNameEn")}</Label>
              <Input value={form.nameEn} onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))} />
            </div>
          )}
          <div>
            <Label>{t("globalPlans.priceLabel")}</Label>
            <Input
              type="number"
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
            />
          </div>
          <div>
            <Label>{t("globalPlans.durationDays")}</Label>
            <Input
              type="number"
              value={form.durationDays}
              onChange={(e) => setForm((p) => ({ ...p, durationDays: e.target.value }))}
            />
          </div>
        </div>

        {scope === "global" && (
          <div>
            <Label>{t("globalPlans.descriptionLabel")}</Label>
            <Textarea
              className="mt-1.5 min-h-[100px]"
              placeholder={t("globalPlans.descriptionPlaceholder")}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
            <Label className="mt-3 block">{t("globalPlans.descriptionEnLabel")}</Label>
            <Textarea
              className="mt-1.5 min-h-[100px]"
              placeholder={t("globalPlans.descriptionEnPlaceholder")}
              value={form.descriptionEn}
              onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
            />
          </div>
        )}

        {scope === "course" && (
          <div>
            <Label>{t("globalPlans.courseLabel")}</Label>
            <select
              className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
              value={form.courseId}
              onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))}
            >
              <option value="">{t("globalPlans.selectCourseOption")}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <Button onClick={onCreate}>{t("common.create")}</Button>
      </div>

      {loading ? (
        <div>{t("common.loading")}</div>
      ) : (
        <div dir={dir} className="rounded-2xl border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-[#F8FAFC] text-[#475569]">
              <tr>
                <th className="p-3 text-start font-semibold whitespace-nowrap">{t("globalPlans.thPlan")}</th>
                <th className="p-3 text-start font-semibold whitespace-nowrap max-w-[220px]">{t("common.description")}</th>
                <th className="p-3 text-start font-semibold whitespace-nowrap">{t("common.scope")}</th>
                <th className="p-3 text-start font-semibold whitespace-nowrap">{t("common.price")}</th>
                <th className="p-3 text-start font-semibold whitespace-nowrap">{t("common.duration")}</th>
                <th className="p-3 text-center font-semibold whitespace-nowrap">{t("common.subscribers")}</th>
                <th className="p-3 text-center font-semibold whitespace-nowrap">{t("common.status")}</th>
                <th className="p-3 text-end font-semibold whitespace-nowrap">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="text-[#0F172A]">
              {globalPlans.map((plan) => (
                <tr key={`g-${plan.id}`} className="border-t border-[#E2E8F0] hover:bg-[#F8FAFC]/60 align-middle">
                  <td className="p-3 text-start font-medium">
                    {parseLocalizedPlanText(plan.name).ar || "—"}
                    {parseLocalizedPlanText(plan.name).en && (
                      <p className="text-xs text-[#64748B] mt-0.5" dir="ltr">
                        {parseLocalizedPlanText(plan.name).en}
                      </p>
                    )}
                  </td>
                  <td className="p-3 text-start max-w-[240px]">
                    <p className="text-xs text-[#64748B] line-clamp-2 whitespace-normal break-words">
                      {parseLocalizedPlanText(plan.description).ar || "—"}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      className="h-auto p-0 text-[#0d9488] text-xs"
                      onClick={() =>
                        (() => {
                          const nameParts = parseLocalizedPlanText(plan.name)
                          const descParts = parseLocalizedPlanText(plan.description)
                          setDescDialog({
                            planId: plan.id,
                            name: nameParts.ar,
                            nameEn: nameParts.en || "",
                            text: descParts.ar,
                            textEn: descParts.en || "",
                          })
                        })()
                      }
                    >
                      {t("globalPlans.editDescription")}
                    </Button>
                  </td>
                  <td className="p-3 text-start">
                    <span className="inline-flex items-center rounded-full bg-[#0d9488]/10 text-[#0d9488] px-2.5 py-1 text-xs font-medium whitespace-nowrap">
                      {t("globalPlans.typeAllCourses")}
                    </span>
                  </td>
                  <td className="p-3 text-start tabular-nums">{plan.price}</td>
                  <td className="p-3 text-start whitespace-nowrap">
                    {plan.durationDays} {t("common.daysUnit")}
                  </td>
                  <td className="p-3 text-center tabular-nums">{plan._count?.subscriptions || 0}</td>
                  <td className="p-3 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        plan.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {plan.isActive ? t("common.enabled") : t("common.disabled")}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 justify-end flex-wrap">
                      <Button size="sm" variant="outline" onClick={() => onToggleGlobal(plan)}>
                        {plan.isActive ? t("common.disable") : t("common.enable")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAssignTarget({ kind: "global", planId: plan.id })}
                      >
                        {t("globalPlans.manualAssign")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onViewSubscribers("global", plan.id, parseLocalizedPlanText(plan.name).ar || plan.name)
                        }
                      >
                        {t("globalPlans.viewSubscribers")}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => onDeleteGlobal(plan.id)}>
                        {t("common.delete")}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {coursePlans.map((plan) => (
                <tr key={`c-${plan.id}`} className="border-t border-[#E2E8F0] hover:bg-[#F8FAFC]/60 align-middle">
                  <td className="p-3 text-start font-medium">{plan.name}</td>
                  <td className="p-3 text-start text-xs text-[#94A3B8]">—</td>
                  <td className="p-3 text-start">
                    <span className="inline-flex items-center rounded-full bg-[#6366f1]/10 text-[#6366f1] px-2.5 py-1 text-xs font-medium max-w-[200px] truncate">
                      {plan.course?.title || t("globalPlans.specificCourse")}
                    </span>
                  </td>
                  <td className="p-3 text-start tabular-nums">{plan.price}</td>
                  <td className="p-3 text-start whitespace-nowrap">
                    {plan.durationDays} {t("common.daysUnit")}
                  </td>
                  <td className="p-3 text-center tabular-nums">{plan._count?.subscriptions || 0}</td>
                  <td className="p-3 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        plan.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {plan.isActive ? t("common.enabled") : t("common.disabled")}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 justify-end flex-wrap">
                      <Button size="sm" variant="outline" onClick={() => onToggleCourse(plan)}>
                        {plan.isActive ? t("common.disable") : t("common.enable")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setAssignTarget({ kind: "course", planId: plan.id, courseId: plan.courseId })
                        }
                      >
                        {t("globalPlans.manualAssign")}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onViewSubscribers("course", plan.id, plan.name)}>
                        {t("globalPlans.viewSubscribers")}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => onDeleteCourse(plan.id)}>
                        {t("common.delete")}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {globalPlans.length === 0 && coursePlans.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-[#64748B]">
                    {t("globalPlans.emptyPlans")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {assignTarget && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="text-sm text-[#64748B]">
            {t("globalPlans.assignTitle")}{" "}
            {assignTarget.kind === "global" ? t("globalPlans.assignGlobal") : t("globalPlans.assignCourse")}{" "}
            {t("globalPlans.assignToStudent")}
          </div>
          <Label>{t("globalPlans.studentIdLabel")}</Label>
          <Input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="UUID" />
          <div className="flex gap-2">
            <Button onClick={onAssign}>{t("globalPlans.confirmAssign")}</Button>
            <Button variant="outline" onClick={() => setAssignTarget(null)}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={descDialog !== null} onOpenChange={(open) => !open && setDescDialog(null)}>
        <DialogContent className="max-w-lg" dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {t("globalPlans.descDialogTitle")} {descDialog?.name}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[#64748B]">{t("globalPlans.descDialogHint")}</p>
          <Label className="text-xs text-[#64748B]">{t("globalPlans.planName")}</Label>
          <Input
            value={descDialog?.name ?? ""}
            onChange={(e) =>
              setDescDialog((d) => (d ? { ...d, name: e.target.value } : null))
            }
            placeholder={t("globalPlans.planNamePlaceholder")}
          />
          <Label className="text-xs text-[#64748B]">{t("globalPlans.planNameEnShort")}</Label>
          <Input
            dir="ltr"
            value={descDialog?.nameEn ?? ""}
            onChange={(e) =>
              setDescDialog((d) => (d ? { ...d, nameEn: e.target.value } : null))
            }
            placeholder={t("globalPlans.planNameEnPlaceholder")}
          />
          <Label className="text-xs text-[#64748B]">{t("globalPlans.descArLabel")}</Label>
          <Textarea
            className="min-h-[140px] text-start"
            value={descDialog?.text ?? ""}
            onChange={(e) =>
              setDescDialog((d) => (d ? { ...d, text: e.target.value } : null))
            }
            placeholder={t("globalPlans.planDescPlaceholder")}
          />
          <Label className="text-xs text-[#64748B]">{t("globalPlans.descEnLabel")}</Label>
          <Textarea
            className="min-h-[120px] text-start"
            dir="ltr"
            value={descDialog?.textEn ?? ""}
            onChange={(e) =>
              setDescDialog((d) => (d ? { ...d, textEn: e.target.value } : null))
            }
            placeholder={t("globalPlans.descEnPlaceholder")}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDescDialog(null)} disabled={descSaving}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => void onSaveGlobalDescription()} disabled={descSaving}>
              {descSaving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {subscriberTarget && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3" dir={dir}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[#0F172A]">
                {t("globalPlans.subscribersInPlan")} {subscriberTarget.planName}
              </h3>
              <p className="text-xs text-[#64748B]">
                {t("globalPlans.planTypeLabel")}{" "}
                {subscriberTarget.kind === "global"
                  ? t("globalPlans.typeAllCourses")
                  : t("globalPlans.typeSingleCourse")}
              </p>
            </div>
            <Button variant="outline" onClick={() => setSubscriberTarget(null)}>
              {t("common.close")}
            </Button>
          </div>
          {subscribersLoading ? (
            <div className="text-sm text-[#64748B]">{t("globalPlans.loadingSubscribers")}</div>
          ) : subscribers.length === 0 ? (
            <div className="text-sm text-[#64748B]">{t("globalPlans.noSubscribers")}</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] text-[#475569]">
                  <tr>
                    <th className="p-3 text-start">{t("common.student")}</th>
                    <th className="p-3 text-start">{t("common.email")}</th>
                    <th className="p-3 text-start">{t("common.startDate")}</th>
                    <th className="p-3 text-start">{t("common.endDate")}</th>
                    <th className="p-3 text-start">{t("common.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((s) => (
                    <tr key={s.id} className="border-t border-[#E2E8F0]">
                      <td className="p-3">
                        {s.student?.name || s.studentName || s.student?.email || s.studentEmail || s.studentId || "—"}
                      </td>
                      <td className="p-3">{s.student?.email || s.studentEmail || "—"}</td>
                      <td className="p-3">
                        {new Date(s.startDate).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                      </td>
                      <td className="p-3">
                        {new Date(s.endDate).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${s.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
