"use client"

import { useI18n } from "@/lib/i18n"

export type RewardOverrideValue = {
  useCustom: boolean
  givesRewardPoints: boolean
  rewardPoints: number
}

type Props = {
  value: RewardOverrideValue
  onChange: (value: RewardOverrideValue) => void
}

export function RewardOverrideFields({ value, onChange }: Props) {
  const { locale } = useI18n()
  const isAr = locale === "ar"

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
      <label className="flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
        <input
          type="checkbox"
          checked={value.useCustom}
          onChange={(e) => onChange({ ...value, useCustom: e.target.checked })}
          className="rounded"
        />
        {isAr ? "تخصيص نقاط المكافأة لهذا النشاط" : "Customize reward points for this activity"}
      </label>
      {!value.useCustom && (
        <p className="text-xs text-[#64748B]">
          {isAr ? "سيتم استخدام الإعدادات الافتراضية من صفحة إعدادات النقاط" : "Default rates from Points Settings will apply"}
        </p>
      )}
      {value.useCustom && (
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-sm text-[#64748B] cursor-pointer sm:col-span-2">
            <input
              type="checkbox"
              checked={value.givesRewardPoints}
              onChange={(e) => onChange({ ...value, givesRewardPoints: e.target.checked })}
              className="rounded"
            />
            {isAr ? "تفعيل مكافأة النقاط" : "Enable point reward"}
          </label>
          {value.givesRewardPoints && (
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">
                {isAr ? "عدد النقاط" : "Points amount"}
              </label>
              <input
                type="number"
                min={1}
                value={value.rewardPoints}
                onChange={(e) => onChange({ ...value, rewardPoints: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-sm"
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function rewardOverrideToPayload(value: RewardOverrideValue) {
  if (!value.useCustom) {
    return { givesRewardPoints: null, rewardPoints: null }
  }
  return {
    givesRewardPoints: value.givesRewardPoints,
    rewardPoints: value.givesRewardPoints ? value.rewardPoints : 0,
  }
}

export const defaultRewardOverride: RewardOverrideValue = {
  useCustom: false,
  givesRewardPoints: true,
  rewardPoints: 10,
}
