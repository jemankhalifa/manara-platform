-- Timed access support for monthly platform payment mode
ALTER TABLE `Enrollment` ADD COLUMN `expiresAt` DATETIME(3) NULL;
CREATE INDEX `Enrollment_status_expiresAt_idx` ON `Enrollment`(`status`, `expiresAt`);

ALTER TABLE `ChapterAccess` ADD COLUMN `expiresAt` DATETIME(3) NULL;
CREATE INDEX `ChapterAccess_expiresAt_idx` ON `ChapterAccess`(`expiresAt`);

ALTER TABLE `LessonAccess` ADD COLUMN `expiresAt` DATETIME(3) NULL;
CREATE INDEX `LessonAccess_expiresAt_idx` ON `LessonAccess`(`expiresAt`);
