-- Optional course/lesson assignment for question bank, content bank, and files
ALTER TABLE `QuestionBankItem` ADD COLUMN `courseId` VARCHAR(191) NULL;
ALTER TABLE `QuestionBankItem` ADD COLUMN `lessonId` VARCHAR(191) NULL;
CREATE INDEX `QuestionBankItem_courseId_idx` ON `QuestionBankItem`(`courseId`);
CREATE INDEX `QuestionBankItem_lessonId_idx` ON `QuestionBankItem`(`lessonId`);
ALTER TABLE `QuestionBankItem` ADD CONSTRAINT `QuestionBankItem_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `QuestionBankItem` ADD CONSTRAINT `QuestionBankItem_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ContentBankItem` ADD COLUMN `courseId` VARCHAR(191) NULL;
ALTER TABLE `ContentBankItem` ADD COLUMN `lessonId` VARCHAR(191) NULL;
CREATE INDEX `ContentBankItem_courseId_idx` ON `ContentBankItem`(`courseId`);
CREATE INDEX `ContentBankItem_lessonId_idx` ON `ContentBankItem`(`lessonId`);
ALTER TABLE `ContentBankItem` ADD CONSTRAINT `ContentBankItem_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `ContentBankItem` ADD CONSTRAINT `ContentBankItem_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `File` ADD COLUMN `courseId` VARCHAR(191) NULL;
ALTER TABLE `File` ADD COLUMN `lessonId` VARCHAR(191) NULL;
CREATE INDEX `File_courseId_idx` ON `File`(`courseId`);
CREATE INDEX `File_lessonId_idx` ON `File`(`lessonId`);
ALTER TABLE `File` ADD CONSTRAINT `File_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `File` ADD CONSTRAINT `File_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
