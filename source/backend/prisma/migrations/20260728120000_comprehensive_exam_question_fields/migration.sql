-- AlterTable
ALTER TABLE `ComprehensiveExamQuestion`
    ADD COLUMN `questionImageUrl` TEXT NULL,
    ADD COLUMN `category` VARCHAR(191) NULL,
    ADD COLUMN `difficulty` VARCHAR(191) NULL,
    ADD COLUMN `answerExplanation` LONGTEXT NULL;
