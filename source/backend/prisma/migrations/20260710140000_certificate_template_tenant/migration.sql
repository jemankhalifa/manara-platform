-- Scope certificate templates per SaaS tenant
ALTER TABLE `CertificateTemplate` ADD COLUMN `tenantId` VARCHAR(191) NULL;

CREATE INDEX `CertificateTemplate_tenantId_idx` ON `CertificateTemplate`(`tenantId`);

ALTER TABLE `CertificateTemplate` ADD CONSTRAINT `CertificateTemplate_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill from courses that reference each template
UPDATE `CertificateTemplate` ct
SET ct.`tenantId` = (
  SELECT c.`tenantId`
  FROM `Course` c
  WHERE c.`certificateTemplateId` = ct.`id` AND c.`tenantId` IS NOT NULL
  LIMIT 1
)
WHERE ct.`tenantId` IS NULL;

-- Backfill from comprehensive exams (via course tenant)
UPDATE `CertificateTemplate` ct
SET ct.`tenantId` = (
  SELECT c.`tenantId`
  FROM `ComprehensiveExam` ce
  INNER JOIN `Course` c ON ce.`courseId` = c.`id`
  WHERE ce.`certificateTemplateId` = ct.`id` AND c.`tenantId` IS NOT NULL
  LIMIT 1
)
WHERE ct.`tenantId` IS NULL;

-- Backfill from issued certificates
UPDATE `CertificateTemplate` ct
SET ct.`tenantId` = (
  SELECT cert.`tenantId`
  FROM `Certificate` cert
  WHERE cert.`templateId` = ct.`id` AND cert.`tenantId` IS NOT NULL
  LIMIT 1
)
WHERE ct.`tenantId` IS NULL;
