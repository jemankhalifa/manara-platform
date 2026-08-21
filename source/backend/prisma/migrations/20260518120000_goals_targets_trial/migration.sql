-- Goals Targets: explicit recommendations trial start (optional; backward compatible with createdAt)
ALTER TABLE `User` ADD COLUMN `recommendationTrialStartedAt` DATETIME(3) NULL;
