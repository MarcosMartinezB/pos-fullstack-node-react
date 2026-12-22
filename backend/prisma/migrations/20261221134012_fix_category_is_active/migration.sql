/*
  Warnings:

  - You are about to drop the column `isActive` on the `categories` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "categories_isActive_key";

-- AlterTable
ALTER TABLE "categories" DROP COLUMN "isActive",
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true;
