-- Add retake-until-pass (same policy as course quizzes / MathApex tests).
-- Idempotent for partial applies.
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ComprehensiveExam'
    AND COLUMN_NAME = 'retakeUntilPass'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `ComprehensiveExam` ADD COLUMN `retakeUntilPass` BOOLEAN NOT NULL DEFAULT false',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
