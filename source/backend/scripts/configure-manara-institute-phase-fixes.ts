/**
 * Manara Institute tenant-only SaaS configuration (no new features — enables/wires existing ones).
 * Run: npx ts-node --transpile-only scripts/configure-manara-institute-phase-fixes.ts
 */
import { PrismaClient } from '@prisma/client'

const MANARA_TENANT_ID = '4e1e98c2-b038-439f-a2fd-12a8ba0f75dd'
const LOGO = '/uploads/54a3fa1f-9905-40df-a87f-ccca3dfd2f77.jpeg'
const FAVICON = '/tenants/manara-institute/icon-192.png'

const CONTACT_ADDRESSES = [
  {
    label: 'Egypt',
    labelAr: 'مصر',
    address: 'Cairo, Egypt',
    addressAr: 'القاهرة، مصر',
  },
  {
    label: 'Sudan',
    labelAr: 'السودان',
    address: 'Khartoum, Sudan',
    addressAr: 'الخرطوم، السودان',
  },
]

async function upsertSetting(
  prisma: PrismaClient,
  tenantId: string,
  group: string,
  key: string,
  value: string
) {
  const existing = await prisma.platformSetting.findFirst({
    where: { tenantId, group, key },
  })
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value },
    })
  } else {
    await prisma.platformSetting.create({
      data: { tenantId, group, key, value },
    })
  }
}

async function main() {
  const prisma = new PrismaClient()
  try {
    const tenant = await prisma.tenant.findFirst({
      where: {
        OR: [{ id: MANARA_TENANT_ID }, { subdomain: 'manara-institute' }],
      },
    })
    if (!tenant) throw new Error('Manara Institute tenant not found')

    const sc =
      typeof tenant.siteContent === 'string'
        ? JSON.parse(tenant.siteContent || '{}')
        : { ...(tenant.siteContent as object) }

    Object.assign(sc, {
      navbar_logo_url: LOGO,
      navbar_logo_url_en: LOGO,
      footer_logo_url: LOGO,
      footer_logo_url_en: LOGO,
      favicon_url: FAVICON,
      favicon_url_en: FAVICON,
      contact_addresses_json: JSON.stringify(CONTACT_ADDRESSES),
      // Keep EN tagline short; size is handled in navbar CSS for Manara
      navbar_logo_subtitle_en: 'Professional Online Learning Platform',
      navbar_logo_subtitle: 'منصة منارة للتعلم الإلكتروني',
    })

    const theme =
      typeof tenant.theme === 'string'
        ? JSON.parse(tenant.theme || '{}')
        : { ...(tenant.theme as object) }
    // Align with round logo: navy + cyan (keep existing blues if already set)
    Object.assign(theme, {
      primary_color: theme.primary_color || '#1B3A6B',
      accent_color: theme.accent_color || '#0EA5E9',
      button_bg: theme.button_bg || '#1F55EC',
      link_color: theme.link_color || '#1F55EC',
      english_font: theme.english_font || 'Inter',
      arabic_font: theme.arabic_font || 'Cairo',
    })

    const features =
      typeof tenant.features === 'string'
        ? JSON.parse(tenant.features || '{}')
        : { ...(tenant.features as object) }
    Object.assign(features, {
      courses: true,
      store: true,
      instructors: true,
      certificates: true,
      scorm: true,
      interactive_lessons: true,
      exams: true,
      assignments: true,
      live_sessions: true,
      blog: true,
    })

    const pageConfig =
      typeof tenant.pageConfig === 'string'
        ? JSON.parse(tenant.pageConfig || '{}')
        : { ...(tenant.pageConfig as object) }
    Object.assign(pageConfig, {
      home: true,
      courses: true,
      store: true,
      about: true,
      contact: true,
      instructors: true,
    })

    // Preserve existing FB/IG; LinkedIn/YouTube stay admin-editable (no invented URLs).
    let social: { platform: string; url: string }[] = []
    try {
      social =
        typeof tenant.socialMedia === 'string'
          ? JSON.parse(tenant.socialMedia || '[]')
          : Array.isArray(tenant.socialMedia)
            ? [...tenant.socialMedia]
            : []
    } catch {
      social = []
    }
    const byPlatform = new Map(social.map((s) => [String(s.platform).toLowerCase(), s.url]))
    if (!byPlatform.get('facebook')) {
      byPlatform.set('facebook', 'https://www.facebook.com/share/18haCrvw8G/')
    }
    if (!byPlatform.get('instagram')) {
      byPlatform.set('instagram', 'https://www.instagram.com/manara.institute')
    }
    // Ensure LinkedIn/YouTube keys exist so Admin branding sync can fill them later
    // without dropping other platforms — only include if URL is real (not placeholder).
    const socialOut = [...byPlatform.entries()]
      .filter(([, url]) => url && url.trim() && !url.trim().startsWith('#'))
      .map(([platform, url]) => ({ platform, url: url.trim() }))

    await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        logo: LOGO,
        siteContent: JSON.stringify(sc),
        theme: JSON.stringify(theme),
        features: JSON.stringify(features),
        pageConfig: JSON.stringify(pageConfig),
        socialMedia: JSON.stringify(socialOut),
        address: tenant.address || 'Cairo, Egypt',
      },
    })

    // Default currency USD (tenant override of global EGP)
    await upsertSetting(prisma, tenant.id, 'general', 'currency', 'USD')

    // Branding contact addresses + social mirrors for Admin Settings UI
    await upsertSetting(
      prisma,
      tenant.id,
      'branding',
      'contact_addresses_json',
      JSON.stringify(CONTACT_ADDRESSES)
    )
    await upsertSetting(prisma, tenant.id, 'branding', 'logo', LOGO)
    await upsertSetting(prisma, tenant.id, 'branding', 'platformName', 'Manara Institute')
    await upsertSetting(
      prisma,
      tenant.id,
      'branding',
      'socialFacebook',
      byPlatform.get('facebook') || ''
    )
    await upsertSetting(
      prisma,
      tenant.id,
      'branding',
      'socialInstagram',
      byPlatform.get('instagram') || ''
    )
    // Leave LinkedIn/YouTube empty for client to paste real URLs in Admin → Settings → Branding
    const li = await prisma.platformSetting.findFirst({
      where: { tenantId: tenant.id, group: 'branding', key: 'socialLinkedin' },
    })
    if (!li) {
      await upsertSetting(prisma, tenant.id, 'branding', 'socialLinkedin', '')
    }
    const yt = await prisma.platformSetting.findFirst({
      where: { tenantId: tenant.id, group: 'branding', key: 'socialYoutube' },
    })
    if (!yt) {
      await upsertSetting(prisma, tenant.id, 'branding', 'socialYoutube', '')
    }

    // Ensure store remains on
    await upsertSetting(prisma, tenant.id, 'store', 'store_enabled', 'true')

    // Polish For Organizations CMS page nav labels (existing SaaS Content → Pages)
    await prisma.content.updateMany({
      where: { tenantId: tenant.id, slug: 'for-organization' },
      data: {
        title: 'For Organizations',
        titleAr: 'للمؤسسات',
        navLabel: 'For Organizations',
        navLabelAr: 'للمؤسسات',
        showInNavbar: true,
        status: 'published',
      },
    })

    // Default new courses/products already USD on Manara; flip remaining EGP rows to USD
    await prisma.$executeRaw`
      UPDATE Course
      SET currency = 'USD'
      WHERE tenantId = ${tenant.id}
        AND (currency IS NULL OR currency = '' OR currency = 'EGP')
    `.catch(async () => {
      const courses = await prisma.course.findMany({
        where: { tenantId: tenant.id },
        select: { id: true, currency: true },
      })
      for (const c of courses) {
        const cur = (c.currency || '').toUpperCase()
        if (!cur || cur === 'EGP') {
          await prisma.course.update({ where: { id: c.id }, data: { currency: 'USD' } })
        }
      }
    })

    console.log('Manara Institute configuration updated:', {
      tenantId: tenant.id,
      logo: LOGO,
      favicon: FAVICON,
      currency: 'USD',
      contactAddresses: CONTACT_ADDRESSES.length,
      features: Object.keys(features).filter((k) => features[k]),
    })
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
