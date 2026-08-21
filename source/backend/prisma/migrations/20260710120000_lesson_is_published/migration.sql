-- Lesson visibility toggle for instructors (hidden from students, kept in dashboard)
ALTER TABLE `Lesson` ADD COLUMN `isPublished` BOOLEAN NOT NULL DEFAULT true;
