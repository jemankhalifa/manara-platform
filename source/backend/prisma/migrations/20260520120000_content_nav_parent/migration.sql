-- AlterTable
ALTER TABLE `Content` ADD COLUMN `navParentId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Content_navParentId_idx` ON `Content`(`navParentId`);

-- AddForeignKey
ALTER TABLE `Content` ADD CONSTRAINT `Content_navParentId_fkey` FOREIGN KEY (`navParentId`) REFERENCES `Content`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
