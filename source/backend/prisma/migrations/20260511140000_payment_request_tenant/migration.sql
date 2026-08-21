-- PaymentRequest: scope admin "student requests" per SaaS tenant
ALTER TABLE `PaymentRequest` ADD COLUMN `tenantId` VARCHAR(191) NULL;

CREATE INDEX `PaymentRequest_tenantId_idx` ON `PaymentRequest`(`tenantId`);

ALTER TABLE `PaymentRequest` ADD CONSTRAINT `PaymentRequest_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill from linked course
UPDATE `PaymentRequest` pr
INNER JOIN `Course` c ON pr.`courseId` = c.`id`
SET pr.`tenantId` = c.`tenantId`
WHERE pr.`courseId` IS NOT NULL;

-- Backfill from product seller's tenant
UPDATE `PaymentRequest` pr
INNER JOIN `Product` p ON pr.`productId` = p.`id`
INNER JOIN `User` u ON p.`sellerId` = u.`id`
SET pr.`tenantId` = u.`tenantId`
WHERE pr.`productId` IS NOT NULL AND pr.`tenantId` IS NULL;

-- Backfill chapter/lesson requests (notes JSON contains courseId)
UPDATE `PaymentRequest` pr
INNER JOIN `Course` c ON c.`id` = JSON_UNQUOTE(JSON_EXTRACT(pr.`notes`, '$.courseId'))
SET pr.`tenantId` = c.`tenantId`
WHERE pr.`courseId` IS NULL
  AND pr.`productId` IS NULL
  AND pr.`notes` IS NOT NULL
  AND JSON_VALID(pr.`notes`)
  AND JSON_EXTRACT(pr.`notes`, '$.courseId') IS NOT NULL;

-- Backfill category bundle requests
UPDATE `PaymentRequest` pr
INNER JOIN `Category` cat ON cat.`id` = JSON_UNQUOTE(JSON_EXTRACT(pr.`notes`, '$.categoryId'))
SET pr.`tenantId` = cat.`tenantId`
WHERE pr.`courseId` IS NULL
  AND pr.`productId` IS NULL
  AND pr.`notes` IS NOT NULL
  AND JSON_VALID(pr.`notes`)
  AND JSON_EXTRACT(pr.`notes`, '$.categoryId') IS NOT NULL;
