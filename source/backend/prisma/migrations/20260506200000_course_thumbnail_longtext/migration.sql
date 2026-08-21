-- Widen Course media URL columns (fixes "value is too long" on VARCHAR or TEXT edge cases).
ALTER TABLE `Course` MODIFY COLUMN `thumbnail` LONGTEXT NULL;
ALTER TABLE `Course` MODIFY COLUMN `previewVideo` LONGTEXT NULL;
