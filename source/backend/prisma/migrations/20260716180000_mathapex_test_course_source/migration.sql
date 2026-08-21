-- MathApex: link course quiz lessons to reusable tests library entries

SET @source_lesson_col := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'MathApexTest'
    AND COLUMN_NAME = 'sourceLessonId'
);
SET @sql := IF(
  @source_lesson_col = 0,
  'ALTER TABLE `MathApexTest` ADD COLUMN `sourceLessonId` VARCHAR(191) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @source_course_col := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'MathApexTest'
    AND COLUMN_NAME = 'sourceCourseId'
);
SET @sql := IF(
  @source_course_col = 0,
  'ALTER TABLE `MathApexTest` ADD COLUMN `sourceCourseId` VARCHAR(191) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @source_lesson_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'MathApexTest'
    AND INDEX_NAME = 'MathApexTest_sourceLessonId_key'
);
SET @sql := IF(
  @source_lesson_idx = 0,
  'CREATE UNIQUE INDEX `MathApexTest_sourceLessonId_key` ON `MathApexTest`(`sourceLessonId`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @source_course_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'MathApexTest'
    AND INDEX_NAME = 'MathApexTest_tenantId_sourceCourseId_idx'
);
SET @sql := IF(
  @source_course_idx = 0,
  'CREATE INDEX `MathApexTest_tenantId_sourceCourseId_idx` ON `MathApexTest`(`tenantId`, `sourceCourseId`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
