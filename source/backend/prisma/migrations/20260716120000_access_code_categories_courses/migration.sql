-- CreateTable
CREATE TABLE `AccessLoginCodeCourse` (
    `id` VARCHAR(191) NOT NULL,
    `accessLoginCodeId` VARCHAR(191) NOT NULL,
    `courseId` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `AccessLoginCodeCourse_accessLoginCodeId_courseId_key`(`accessLoginCodeId`, `courseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AccessLoginCodeCategory` (
    `id` VARCHAR(191) NOT NULL,
    `accessLoginCodeId` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `AccessLoginCodeCategory_accessLoginCodeId_categoryId_key`(`accessLoginCodeId`, `categoryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AccessLoginCodeCourse` ADD CONSTRAINT `AccessLoginCodeCourse_accessLoginCodeId_fkey` FOREIGN KEY (`accessLoginCodeId`) REFERENCES `AccessLoginCode`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AccessLoginCodeCourse` ADD CONSTRAINT `AccessLoginCodeCourse_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AccessLoginCodeCategory` ADD CONSTRAINT `AccessLoginCodeCategory_accessLoginCodeId_fkey` FOREIGN KEY (`accessLoginCodeId`) REFERENCES `AccessLoginCode`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AccessLoginCodeCategory` ADD CONSTRAINT `AccessLoginCodeCategory_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
