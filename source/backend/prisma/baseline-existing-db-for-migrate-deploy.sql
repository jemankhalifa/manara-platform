-- =============================================================================
-- BASELINE: use ONLY when `npx prisma migrate deploy` fails with P3005
-- ("database schema is not empty") because `_prisma_migrations` is missing
-- or out of sync, but your database ALREADY contains the effects of every
-- migration in prisma/migrations (verify with SHOW COLUMNS / table structure).
--
-- Steps:
-- 1) BACK UP the database.
-- 2) If PaymentRequest.tenantId is still missing, run first:
--    mysql ... < prisma/migrations/20260511140000_payment_request_tenant/migration.sql
-- 3) Run THIS file against the SAME database as DATABASE_URL:
--    mysql -h HOST -u USER -p DBNAME < prisma/baseline-existing-db-for-migrate-deploy.sql
-- 4) Then `npx prisma migrate deploy` should report "Already in sync" or apply only new ones.
--
-- WARNING: If you mark migrations as applied that were NOT actually applied, you
-- will get schema drift and hard-to-debug errors. When in doubt, ask a DBA.
-- =============================================================================

CREATE TABLE IF NOT EXISTS `_prisma_migrations` (
  `id` VARCHAR(36) NOT NULL,
  `checksum` VARCHAR(64) NOT NULL,
  `finished_at` DATETIME(3) NULL,
  `migration_name` VARCHAR(255) NOT NULL,
  `logs` TEXT NULL,
  `rolled_back_at` DATETIME(3) NULL,
  `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Checksums = sha256(migration.sql) as Prisma expects (openssl dgst -sha256 -r file)
INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`)
SELECT UUID(), '05e72d79b2ca70ec247d5fa4f6f7639d39b954175ee3166245296ab66b2c0ef6', NOW(3), '20260506200000_course_thumbnail_longtext', NULL, NULL, NOW(3), 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `_prisma_migrations` m WHERE m.`migration_name` = '20260506200000_course_thumbnail_longtext');

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`)
SELECT UUID(), '69bbd58b93dc19b9fe19d5c418152639ab68a7f97c37d3b80e24d89098bd8c58', NOW(3), '20260508220000_brochure_leads', NULL, NULL, NOW(3), 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `_prisma_migrations` m WHERE m.`migration_name` = '20260508220000_brochure_leads');

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`)
SELECT UUID(), '371273dd4f227679fb8a9ba907318497456088f50762a56f79a3eea9214240da', NOW(3), '20260510200000_category_bundle_cart', NULL, NULL, NOW(3), 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `_prisma_migrations` m WHERE m.`migration_name` = '20260510200000_category_bundle_cart');

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`)
SELECT UUID(), '99041d9f7f6415f4cb5c4309e0e54c525bcf5ed0004816a8ac33add39d06ffdc', NOW(3), '20260511140000_payment_request_tenant', NULL, NULL, NOW(3), 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `_prisma_migrations` m WHERE m.`migration_name` = '20260511140000_payment_request_tenant');
