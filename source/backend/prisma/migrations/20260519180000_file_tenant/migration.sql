-- File: scope admin media library per SaaS tenant
ALTER TABLE `File` ADD COLUMN `tenantId` VARCHAR(191) NULL;

CREATE INDEX `File_tenantId_idx` ON `File`(`tenantId`);

ALTER TABLE `File` ADD CONSTRAINT `File_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill from uploader's tenant
UPDATE `File` f
INNER JOIN `User` u ON f.`uploadedBy` = u.`id`
SET f.`tenantId` = u.`tenantId`;
