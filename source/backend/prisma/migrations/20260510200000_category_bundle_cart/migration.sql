-- AlterTable Category: bundle pricing
ALTER TABLE `Category` ADD COLUMN `price` DOUBLE NOT NULL DEFAULT 0;
ALTER TABLE `Category` ADD COLUMN `discountPrice` DOUBLE NULL;
ALTER TABLE `Category` ADD COLUMN `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- AlterTable CartItem: category bundle line
ALTER TABLE `CartItem` ADD COLUMN `categoryId` VARCHAR(191) NULL;
ALTER TABLE `CartItem` ADD UNIQUE INDEX `CartItem_userId_categoryId_key`(`userId`, `categoryId`);

-- AlterTable OrderItem: category bundle audit
ALTER TABLE `OrderItem` ADD COLUMN `categoryId` VARCHAR(191) NULL;

-- Foreign keys (may fail if already exist on retry — run once)
ALTER TABLE `CartItem` ADD CONSTRAINT `CartItem_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
