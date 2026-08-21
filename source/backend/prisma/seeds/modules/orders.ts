import type { SeedContext } from '../context';
import {
  faker,
  ORDER_STATUSES,
  randomPastDate,
} from '../lib/faker-helpers';

export async function seedOrders(ctx: SeedContext): Promise<void> {
  const { prisma, config } = ctx;
  const students = ctx.users.students;
  if (!students.length || !ctx.courses.length) return;

  for (let i = 0; i < config.count; i++) {
    const user = students[i % students.length];
    const course = ctx.courses[i % ctx.courses.length];
    const product = ctx.products[i % ctx.products.length];
    const status = faker.helpers.arrayElement(ORDER_STATUSES);
    const itemPrice = course.discountPrice ?? course.price;
    const discount = faker.number.float({ min: 0, max: itemPrice * 0.15, fractionDigits: 2 });
    const subtotal = itemPrice + product.price;
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    const total = Math.round((subtotal - discount + tax) * 100) / 100;
    const createdAt = randomPastDate(120);

    const order = await prisma.order.create({
      data: {
        userId: user.id,
        status,
        subtotal,
        discount,
        tax,
        total,
        currency: 'EGP',
        paymentMethod: faker.helpers.arrayElement(['card', 'cash', 'wallet', 'bank']),
        billingName: user.name,
        billingEmail: user.email,
        billingPhone: user.phone,
        billingAddress: faker.location.streetAddress({ useFullAddress: true }),
        createdAt,
        updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
        items: {
          create: [
            {
              courseId: course.id,
              title: course.title,
              price: itemPrice,
              quantity: 1,
            },
            {
              productId: product.id,
              title: product.title,
              price: product.price,
              quantity: faker.number.int({ min: 1, max: 3 }),
            },
          ],
        },
      },
    });

    if (status === 'COMPLETED') {
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        create: {
          userId: user.id,
          courseId: course.id,
          status: 'ACTIVE',
          progress: faker.number.float({ min: 0, max: 100, fractionDigits: 1 }),
          source: 'purchase',
        },
        update: {},
      });
    }

    if (i % 5 === 0) {
      await prisma.productOrder.create({
        data: {
          productId: product.id,
          userId: user.id,
          quantity: faker.number.int({ min: 1, max: 2 }),
          total: product.price,
          status: status === 'COMPLETED' ? 'completed' : 'pending',
          address: faker.location.streetAddress({ useFullAddress: true }),
          createdAt,
        },
      });
    }

    void order;
  }

  for (let i = 0; i < config.count; i++) {
    const user = students[(i + 3) % students.length];
    const course = ctx.courses[(i + 7) % ctx.courses.length];
    try {
      await prisma.enrollment.create({
        data: {
          userId: user.id,
          courseId: course.id,
          status: faker.helpers.arrayElement(['ACTIVE', 'COMPLETED', 'ACTIVE']),
          progress: faker.number.float({ min: 5, max: 100, fractionDigits: 1 }),
          source: faker.helpers.arrayElement(['purchase', 'admin', 'subscription']),
          completedAt: i % 4 === 0 ? randomPastDate(30) : null,
        },
      });
    } catch {
      // unique constraint — skip duplicate pair
    }
  }

  console.log(`  ✓ Orders: ${config.count} course orders + enrollments + product orders`);
}
