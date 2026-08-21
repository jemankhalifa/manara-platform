"use client"

import React from "react"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  FEATURE_META,
  GLOBAL_LIMIT_META,
  UNLIMITED,
  type PackageFeatureLimits,
  type SaasPackageRecord,
} from "@/lib/saas-packages"
import type { TenantEnabledFeatures } from "@/lib/tenant-theme"
import { DEFAULT_TENANT_FEATURES } from "@/lib/tenant-theme"

export interface PackageFormState {
  slug: string
  name: string
  nameEn: string
  description: string
  descriptionEn: string
  maxUsers: number
  features: TenantEnabledFeatures
  featureLimits: PackageFeatureLimits
  price: number
  currency: string
  billingPeriod: string
  isActive: boolean
  isPopular: boolean
  sortOrder: number
}

export function emptyPackageForm(): PackageFormState {
  return {
    slug: "",
    name: "",
    nameEn: "",
    description: "",
    descriptionEn: "",
    maxUsers: 100,
    features: { ...DEFAULT_TENANT_FEATURES },
    featureLimits: {
      maxUsers: 100,
      maxCourses: 10,
      maxInstructors: 5,
      maxStudents: 100,
      maxStorageGB: 5,
      maxLiveSessions: 10,
      maxExams: 20,
      maxAssignments: 50,
      maxCertificates: 100,
      maxStoreProducts: 20,
      maxCommunityPosts: 100,
      maxMessagesPerMonth: 1000,
    },
    price: 0,
    currency: "EGP",
    billingPeriod: "monthly",
    isActive: true,
    isPopular: false,
    sortOrder: 0,
  }
}

export function packageToForm(pkg: SaasPackageRecord): PackageFormState {
  const maxUsers = pkg.featureLimits.maxUsers ?? pkg.maxUsers
  return {
    slug: pkg.slug,
    name: pkg.name,
    nameEn: pkg.nameEn || "",
    description: pkg.description || "",
    descriptionEn: pkg.descriptionEn || "",
    maxUsers,
    features: { ...pkg.features },
    featureLimits: { ...pkg.featureLimits, maxUsers },
    price: pkg.price,
    currency: pkg.currency,
    billingPeriod: pkg.billingPeriod,
    isActive: pkg.isActive,
    isPopular: pkg.isPopular,
    sortOrder: pkg.sortOrder,
  }
}

interface PackageFormProps {
  form: PackageFormState
  setForm: React.Dispatch<React.SetStateAction<PackageFormState>>
  locale: "ar" | "en"
  isEdit?: boolean
  saving?: boolean
  onSubmit: () => void
  onCancel: () => void
}

function LimitInput({
  value,
  onChange,
  label,
  disabled,
}: {
  value: number
  onChange: (v: number) => void
  label: string
  disabled?: boolean
}) {
  const isUnlimited = value === UNLIMITED

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-[#64748B]">{label}</label>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={-1}
          value={isUnlimited ? "" : value}
          placeholder={isUnlimited ? "∞" : "0"}
          disabled={disabled || isUnlimited}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="rounded-xl border-[#E2E8F0] h-9"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(isUnlimited ? 0 : UNLIMITED)}
          className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
            isUnlimited
              ? "bg-[#072A52] text-white"
              : "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
          }`}
        >
          ∞
        </button>
      </div>
    </div>
  )
}

export function PackageForm({
  form,
  setForm,
  locale,
  isEdit,
  saving,
  onSubmit,
  onCancel,
}: PackageFormProps) {
  const isAr = locale === "ar"

  const updateFeature = (key: keyof TenantEnabledFeatures, enabled: boolean) => {
    setForm((prev) => ({
      ...prev,
      features: { ...prev.features, [key]: enabled },
    }))
  }

  const updateLimit = (key: keyof PackageFeatureLimits, value: number) => {
    setForm((prev) => ({
      ...prev,
      featureLimits: { ...prev.featureLimits, [key]: value },
      ...(key === "maxUsers" ? { maxUsers: value } : {}),
    }))
  }

  const updateMaxUsers = (value: number) => {
    setForm((prev) => ({
      ...prev,
      maxUsers: value,
      featureLimits: { ...prev.featureLimits, maxUsers: value },
    }))
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="space-y-6"
    >
      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-5">
        <h2 className="text-lg font-bold text-[#0F172A]">
          {isAr ? "معلومات الباقة" : "Package Info"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "الاسم (عربي)" : "Name (Arabic)"}
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              className="rounded-xl border-[#E2E8F0]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "الاسم (إنجليزي)" : "Name (English)"}
            </label>
            <Input
              value={form.nameEn}
              onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
              className="rounded-xl border-[#E2E8F0]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "المعرّف (Slug)" : "Slug"}
            </label>
            <Input
              value={form.slug}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                }))
              }
              required
              disabled={isEdit}
              placeholder="pro"
              className="rounded-xl border-[#E2E8F0] font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "ترتيب العرض" : "Sort Order"}
            </label>
            <Input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
              className="rounded-xl border-[#E2E8F0]"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "الوصف (عربي)" : "Description (Arabic)"}
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={2}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#072A52]/30"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "الوصف (إنجليزي)" : "Description (English)"}
            </label>
            <textarea
              value={form.descriptionEn}
              onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
              rows={2}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm outline-none focus:border-[#072A52]/30"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E2E8F0]/60">
          <LimitInput
            label={isAr ? "الحد الأقصى للمستخدمين" : "Max Users"}
            value={form.maxUsers}
            onChange={updateMaxUsers}
          />
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "السعر" : "Price"}
            </label>
            <Input
              type="number"
              min={0}
              step={0.01}
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
              className="rounded-xl border-[#E2E8F0]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "العملة" : "Currency"}
            </label>
            <select
              value={form.currency}
              onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm h-10 outline-none bg-white"
            >
              <option value="EGP">EGP (ج.م)</option>
              <option value="USD">USD</option>
              <option value="SAR">SAR</option>
              <option value="AED">AED</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#64748B]">
              {isAr ? "دورة الفوترة" : "Billing Period"}
            </label>
            <select
              value={form.billingPeriod}
              onChange={(e) => setForm((p) => ({ ...p, billingPeriod: e.target.value }))}
              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm h-10 outline-none bg-white"
            >
              <option value="monthly">{isAr ? "شهري" : "Monthly"}</option>
              <option value="yearly">{isAr ? "سنوي" : "Yearly"}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <Switch
              checked={form.isActive}
              onCheckedChange={(v) => setForm((p) => ({ ...p, isActive: v }))}
            />
            <span className="text-sm font-semibold text-[#0F172A]">
              {isAr ? "الباقة نشطة" : "Active"}
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <Switch
              checked={form.isPopular}
              onCheckedChange={(v) => setForm((p) => ({ ...p, isPopular: v }))}
            />
            <span className="text-sm font-semibold text-[#0F172A]">
              {isAr ? "باقة مميزة" : "Popular"}
            </span>
          </label>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-5">
        <h2 className="text-lg font-bold text-[#0F172A]">
          {isAr ? "الحدود العامة" : "Global Limits"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GLOBAL_LIMIT_META.map((item) => (
            <LimitInput
              key={item.key}
              label={isAr ? item.labelAr : item.labelEn}
              value={form.featureLimits[item.key]}
              onChange={(v) => updateLimit(item.key, v)}
            />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 p-6 space-y-5">
        <h2 className="text-lg font-bold text-[#0F172A]">
          {isAr ? "المميزات والحدود" : "Features & Limits"}
        </h2>
        <div className="space-y-3">
          {FEATURE_META.map((feat) => {
            const enabled = form.features[feat.key]
            const label = isAr ? feat.labelAr : feat.labelEn
            return (
              <div
                key={feat.key}
                className={`rounded-xl border p-4 transition-colors ${
                  enabled ? "border-[#FAAC0A]/40 bg-[#FAAC0A]/5" : "border-[#E2E8F0] bg-[#F8FAFC]"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={enabled}
                      onCheckedChange={(v) => updateFeature(feat.key, v)}
                    />
                    <span className="text-sm font-bold text-[#0F172A]">{label}</span>
                  </div>
                  {enabled && (
                    <div className="w-40">
                      <LimitInput
                        label={isAr ? "الحد الأقصى" : "Limit"}
                        value={form.featureLimits[feat.limitKey]}
                        onChange={(v) => updateLimit(feat.limitKey, v)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel} className="rounded-xl">
          {isAr ? "إلغاء" : "Cancel"}
        </Button>
        <Button
          type="submit"
          disabled={saving}
          className="bg-[#072A52] hover:bg-[#0d3a6e] text-white rounded-xl gap-2 min-w-[120px]"
        >
          {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ الباقة" : "Save Package"}
        </Button>
      </div>
    </form>
  )
}
