/**
 * Integration test: digital product download access after payment fulfillment.
 * Run: npx tsx scripts/test-digital-download-delivery.ts
 */
import { PrismaClient } from "@prisma/client"
import { marketplaceService } from "../src/modules/marketplace/marketplace.service"

const prisma = new PrismaClient()

async function main() {
  const product = await prisma.product.findFirst({
    where: {
      type: "DIGITAL",
      status: "active",
      fileUrl: { not: null },
      NOT: { fileUrl: "" },
    },
    select: {
      id: true,
      title: true,
      price: true,
      fileUrl: true,
      seller: { select: { tenantId: true, email: true } },
    },
  })

  if (!product?.fileUrl) {
    console.error("FAIL: No active DIGITAL product with fileUrl found. Create one in Admin → Store first.")
    process.exit(1)
  }

  const buyer = await prisma.user.findFirst({
    where: { role: "STUDENT", email: { contains: "@" } },
    select: { id: true, email: true },
    orderBy: { createdAt: "desc" },
  })
  if (!buyer) {
    console.error("FAIL: No student user found for test.")
    process.exit(1)
  }

  console.log("Product:", product.id, product.title)
  console.log("Buyer:", buyer.email)

  // Clean prior test grants for this pair
  await prisma.productOrder.deleteMany({
    where: { userId: buyer.id, productId: product.id },
  })
  await prisma.orderItem.deleteMany({
    where: {
      productId: product.id,
      order: { userId: buyer.id },
    },
  })

  const before = await marketplaceService.userHasProductAccess(buyer.id, product.id)
  if (before) {
    console.error("FAIL: User already had access before simulated purchase (cleanup incomplete).")
    process.exit(1)
  }
  console.log("OK: No download access before purchase")

  try {
    await marketplaceService.getDownloadForUser(buyer.id, product.id)
    console.error("FAIL: Download succeeded without purchase")
    process.exit(1)
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode
    if (status !== 403) {
      console.error("FAIL: Expected 403 before purchase, got:", err)
      process.exit(1)
    }
  }
  console.log("OK: Download blocked before purchase (403)")

  // Simulate Stripe/coupon fulfillment: COMPLETED order + productOrder
  const order = await prisma.order.create({
    data: {
      userId: buyer.id,
      status: "COMPLETED",
      subtotal: product.price,
      discount: 0,
      tax: 0,
      total: product.price,
      currency: "USD",
      paymentMethod: "test_script",
    },
  })
  await prisma.orderItem.create({
    data: {
      orderId: order.id,
      productId: product.id,
      title: product.title,
      price: product.price,
      quantity: 1,
    },
  })
  await prisma.productOrder.create({
    data: {
      productId: product.id,
      userId: buyer.id,
      quantity: 1,
      total: product.price,
      status: "completed",
    },
  })
  console.log("OK: Simulated completed purchase (order + productOrder)")

  const after = await marketplaceService.userHasProductAccess(buyer.id, product.id)
  if (!after) {
    console.error("FAIL: userHasProductAccess false after completed purchase")
    process.exit(1)
  }
  console.log("OK: Download access granted after purchase")

  const download = await marketplaceService.getDownloadForUser(buyer.id, product.id)
  if (!download?.fileUrl) {
    console.error("FAIL: getDownloadForUser returned no fileUrl")
    process.exit(1)
  }
  console.log("OK: getDownloadForUser returns file (localPath:", !!download.localPath, ")")

  // Public product API must not expose fileUrl
  const publicProduct = await marketplaceService.getProduct(product.id)
  if (publicProduct && "fileUrl" in publicProduct) {
    console.error("FAIL: Public product API exposes fileUrl")
    process.exit(1)
  }
  console.log("OK: Public product API hides fileUrl")

  console.log("\nAll digital download delivery checks passed.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
