-- Recoverable migration: earlier apply partially succeeded before MySQL rejected a long index name.

-- AlterTable (idempotent)
SET @lifetime_col := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'UserGamificationProfile'
    AND COLUMN_NAME = 'lifetimePoints'
);
SET @sql := IF(
  @lifetime_col = 0,
  'ALTER TABLE `UserGamificationProfile` ADD COLUMN `lifetimePoints` INTEGER NOT NULL DEFAULT 0',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CreateIndex (idempotent)
SET @lifetime_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'UserGamificationProfile'
    AND INDEX_NAME = 'UserGamificationProfile_tenantId_lifetimePoints_idx'
);
SET @sql := IF(
  @lifetime_idx = 0,
  'CREATE INDEX `UserGamificationProfile_tenantId_lifetimePoints_idx` ON `UserGamificationProfile`(`tenantId`, `lifetimePoints`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- AlterTable GamificationActivityLog (idempotent column adds)
SET @actor_col := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'GamificationActivityLog'
    AND COLUMN_NAME = 'actorId'
);
SET @sql := IF(
  @actor_col = 0,
  'ALTER TABLE `GamificationActivityLog` ADD COLUMN `actorId` VARCHAR(191) NULL, ADD COLUMN `actorRole` VARCHAR(191) NULL, ADD COLUMN `reason` TEXT NULL, ADD COLUMN `idempotencyKey` VARCHAR(191) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CreateTable AssessmentAttempt
CREATE TABLE IF NOT EXISTS `AssessmentAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `assessmentType` VARCHAR(191) NOT NULL,
    `assessmentId` VARCHAR(191) NOT NULL,
    `courseId` VARCHAR(191) NULL,
    `attemptNumber` INTEGER NOT NULL,
    `titleSnapshot` VARCHAR(191) NOT NULL,
    `startedAt` DATETIME(3) NULL,
    `submittedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `scorePercent` DOUBLE NOT NULL,
    `earnedScore` DOUBLE NOT NULL,
    `totalScore` DOUBLE NOT NULL,
    `correctCount` INTEGER NOT NULL,
    `wrongCount` INTEGER NOT NULL,
    `unansweredCount` INTEGER NOT NULL DEFAULT 0,
    `answersJson` LONGTEXT NULL,
    `isBest` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AssessmentAttempt_attempt_key`(`studentId`, `assessmentType`, `assessmentId`, `attemptNumber`),
    INDEX `AssessmentAttempt_tenant_student_submitted_idx`(`tenantId`, `studentId`, `submittedAt`),
    INDEX `AssessmentAttempt_type_id_idx`(`assessmentType`, `assessmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable StudentActivityEvent
CREATE TABLE IF NOT EXISTS `StudentActivityEvent` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `sourceType` VARCHAR(191) NOT NULL,
    `sourceId` VARCHAR(191) NOT NULL,
    `sourceKey` VARCHAR(191) NOT NULL,
    `numericValue` DOUBLE NULL,
    `metadata` TEXT NULL,
    `occurredAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `StudentActivityEvent_tenant_source_key`(`tenantId`, `sourceKey`),
    INDEX `StudentActivityEvent_tenant_student_occurred_idx`(`tenantId`, `studentId`, `occurredAt`),
    INDEX `StudentActivityEvent_eventType_occurred_idx`(`eventType`, `occurredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex GamificationActivityLog.idempotencyKey
SET @idem_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'GamificationActivityLog'
    AND INDEX_NAME = 'GamificationActivityLog_idempotencyKey_key'
);
SET @sql := IF(
  @idem_idx = 0,
  'CREATE UNIQUE INDEX `GamificationActivityLog_idempotencyKey_key` ON `GamificationActivityLog`(`idempotencyKey`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CreateIndex GamificationActivityLog reference lookup
SET @ref_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'GamificationActivityLog'
    AND INDEX_NAME = 'GamificationActivityLog_tenantId_referenceType_referenceId_idx'
);
SET @sql := IF(
  @ref_idx = 0,
  'CREATE INDEX `GamificationActivityLog_tenantId_referenceType_referenceId_idx` ON `GamificationActivityLog`(`tenantId`, `referenceType`, `referenceId`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Foreign keys (skip if already present)
SET @fk := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'AssessmentAttempt'
    AND CONSTRAINT_NAME = 'AssessmentAttempt_tenantId_fkey'
);
SET @sql := IF(
  @fk = 0,
  'ALTER TABLE `AssessmentAttempt` ADD CONSTRAINT `AssessmentAttempt_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'AssessmentAttempt'
    AND CONSTRAINT_NAME = 'AssessmentAttempt_studentId_fkey'
);
SET @sql := IF(
  @fk = 0,
  'ALTER TABLE `AssessmentAttempt` ADD CONSTRAINT `AssessmentAttempt_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'StudentActivityEvent'
    AND CONSTRAINT_NAME = 'StudentActivityEvent_tenantId_fkey'
);
SET @sql := IF(
  @fk = 0,
  'ALTER TABLE `StudentActivityEvent` ADD CONSTRAINT `StudentActivityEvent_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'StudentActivityEvent'
    AND CONSTRAINT_NAME = 'StudentActivityEvent_studentId_fkey'
);
SET @sql := IF(
  @fk = 0,
  'ALTER TABLE `StudentActivityEvent` ADD CONSTRAINT `StudentActivityEvent_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Enable the capability only for the MathApex Academy tenant.
UPDATE `Tenant`
SET `features` = JSON_SET(
    CASE
        WHEN JSON_VALID(`features`) THEN `features`
        ELSE JSON_OBJECT()
    END,
    '$.mathapex_student_experience_v1', TRUE,
    '$.gamification', TRUE,
    '$.recorded_sessions', TRUE,
    '$.purchases', TRUE,
    '$.exams', TRUE
)
WHERE `subdomain` = 'mathapex-academy'
   OR `customDomain` = 'mathapex-academy.e.anmka.com';
