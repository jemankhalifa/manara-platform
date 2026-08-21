-- MathApex course card extras (run once on production DB)
ALTER TABLE `Course`
  ADD COLUMN `termsContent` LONGTEXT NULL,
  ADD COLUMN `termsContentAr` LONGTEXT NULL,
  ADD COLUMN `freeVideosJson` LONGTEXT NULL;
