-- Question bank free folders + assignment submission startedAt
-- Idempotent: objects may already exist from a partial apply.

-- AlterTable CourseAssignmentSubmission
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'CourseAssignmentSubmission'
    AND COLUMN_NAME = 'startedAt'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `CourseAssignmentSubmission` ADD COLUMN `startedAt` DATETIME(3) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CreateTable QuestionBankFolder
CREATE TABLE IF NOT EXISTS `QuestionBankFolder` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `QuestionBankFolder_tenantId_parentId_idx`(`tenantId`, `parentId`),
    INDEX `QuestionBankFolder_tenantId_order_idx`(`tenantId`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable QuestionBankItem
SET @col_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'QuestionBankItem'
    AND COLUMN_NAME = 'folderId'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `QuestionBankItem` ADD COLUMN `folderId` VARCHAR(191) NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'QuestionBankItem'
    AND INDEX_NAME = 'QuestionBankItem_folderId_idx'
);
SET @sql := IF(@idx_exists = 0,
  'CREATE INDEX `QuestionBankItem_folderId_idx` ON `QuestionBankItem`(`folderId`)',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Foreign keys (ignore if already present)
SET @fk_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'QuestionBankFolder'
    AND CONSTRAINT_NAME = 'QuestionBankFolder_tenantId_fkey'
);
SET @sql := IF(@fk_exists = 0,
  'ALTER TABLE `QuestionBankFolder` ADD CONSTRAINT `QuestionBankFolder_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'QuestionBankFolder'
    AND CONSTRAINT_NAME = 'QuestionBankFolder_parentId_fkey'
);
SET @sql := IF(@fk_exists = 0,
  'ALTER TABLE `QuestionBankFolder` ADD CONSTRAINT `QuestionBankFolder_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `QuestionBankFolder`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'QuestionBankItem'
    AND CONSTRAINT_NAME = 'QuestionBankItem_folderId_fkey'
);
SET @sql := IF(@fk_exists = 0,
  'ALTER TABLE `QuestionBankItem` ADD CONSTRAINT `QuestionBankItem_folderId_fkey` FOREIGN KEY (`folderId`) REFERENCES `QuestionBankFolder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
