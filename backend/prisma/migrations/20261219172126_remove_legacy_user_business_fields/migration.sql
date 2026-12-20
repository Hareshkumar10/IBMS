/*
  Warnings:

  - You are about to drop the column `businessId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `role` on the `User` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_businessId_fkey";

-- DropIndex
DROP INDEX "User_businessId_idx";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "businessId",
DROP COLUMN "role";
