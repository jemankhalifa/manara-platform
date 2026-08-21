-- Add per-course brochure URL field
ALTER TABLE `Course`
  ADD COLUMN `brochureUrl` LONGTEXT NULL;

-- Create brochure leads table
CREATE TABLE `BrochureLead` (
  `id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `whatsapp` VARCHAR(191) NOT NULL,
  `courseId` VARCHAR(191) NULL,
  `courseSlug` VARCHAR(191) NULL,
  `courseTitle` VARCHAR(191) NULL,
  `source` VARCHAR(191) NOT NULL DEFAULT 'brochure_download',
  `status` VARCHAR(191) NOT NULL DEFAULT 'NEW',
  `notes` TEXT NULL,
  `tenantId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `BrochureLead_tenantId_status_idx`(`tenantId`, `status`),
  INDEX `BrochureLead_courseId_idx`(`courseId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Add tenant relation
ALTER TABLE `BrochureLead`
  ADD CONSTRAINT `BrochureLead_tenantId_fkey`
  FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`)
  ON DELETE SET NULL
  ON UPDATE CASCADE;

