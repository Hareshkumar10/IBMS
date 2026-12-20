/*
  Warnings:

  - A unique constraint covering the columns `[id,businessId]` on the table `Branch` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "BranchAssignment" (
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,

    CONSTRAINT "BranchAssignment_pkey" PRIMARY KEY ("userId","businessId","branchId")
);

-- CreateIndex
CREATE INDEX "BranchAssignment_branchId_businessId_idx" ON "BranchAssignment"("branchId", "businessId");

-- CreateIndex
CREATE UNIQUE INDEX "Branch_id_businessId_key" ON "Branch"("id", "businessId");

-- AddForeignKey
ALTER TABLE "BranchAssignment" ADD CONSTRAINT "BranchAssignment_userId_businessId_fkey" FOREIGN KEY ("userId", "businessId") REFERENCES "BusinessMembership"("userId", "businessId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "BranchAssignment" ADD CONSTRAINT "BranchAssignment_branchId_businessId_fkey" FOREIGN KEY ("branchId", "businessId") REFERENCES "Branch"("id", "businessId") ON DELETE RESTRICT ON UPDATE RESTRICT;
