-- Chapter visibility toggle (hidden from students, kept in instructor/admin dashboard)
ALTER TABLE `Chapter` ADD COLUMN `isPublished` BOOLEAN NOT NULL DEFAULT true;
