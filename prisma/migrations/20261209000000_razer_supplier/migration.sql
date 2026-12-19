-- AlterTable
ALTER TABLE "transactions" ADD COLUMN "supplier" TEXT NOT NULL DEFAULT 'TAPTOPUP';

-- CreateTable
CREATE TABLE "razer_sku_map" (
    "id" TEXT NOT NULL,
    "tapTopUpSku" TEXT NOT NULL,
    "razerSku" TEXT NOT NULL,
    "razerGameId" TEXT NOT NULL,
    "label" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "razer_sku_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "razer_session" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "token" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "razer_session_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "razer_sku_map_tapTopUpSku_key" ON "razer_sku_map"("tapTopUpSku");
