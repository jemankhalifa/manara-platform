import type { User } from '@prisma/client';
import type { SeedContext } from '../context';
import {
  faker,
  randomPastDate,
  randomPhone,
} from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { hashPassword } from '../lib/passwords';
import { uniqueEmail } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

type RolePlan = { role: string; count: number; bucket: keyof Pick<
  SeedContext['users'],
  'admins' | 'instructors' | 'teachers' | 'students'
> };

export async function seedUsers(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const passwordHash = await hashPassword(config.demoPassword);
  const superHash = await hashPassword(config.superAdminPassword);

  let superAdmin = await prisma.user.findFirst({
    where: { email: config.superAdminEmail, tenantId: null },
  });
  if (!superAdmin) {
    superAdmin = await prisma.user.create({
      data: {
        email: config.superAdminEmail,
        password: superHash,
        name: 'Demo Super Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerified: true,
        tenantId: null,
        lastLoginAt: randomPastDate(30),
      },
    });
  }
  ctx.users.superAdmin = superAdmin;

  const rolePlan: RolePlan[] = [
    { role: 'ADMIN', count: 4, bucket: 'admins' },
    { role: 'INSTRUCTOR', count: 6, bucket: 'instructors' },
    { role: 'TEACHER', count: 10, bucket: 'teachers' },
    {
      role: 'STUDENT',
      count: Math.max(0, config.count - 4 - 6 - 10),
      bucket: 'students',
    },
  ];

  const toCreate: Array<{ role: string; bucket: RolePlan['bucket']; index: number }> = [];
  for (const plan of rolePlan) {
    for (let i = 0; i < plan.count; i++) {
      toCreate.push({ role: plan.role, bucket: plan.bucket, index: i });
    }
  }

  const avatars = config.skipImages
    ? toCreate.map(() => null)
    : await mapWithConcurrency(
        toCreate,
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 256,
            height: 256,
            seed: `${scope}-user-${i}`,
          }),
      );

  const created: User[] = [];
  for (let i = 0; i < toCreate.length; i++) {
    const { role, bucket } = toCreate[i];
    const prefix = role.toLowerCase();
    const email = uniqueEmail(scope, `${prefix}${i + 1}`);
    const name = faker.person.fullName();

    const user = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        name,
        role,
        status: 'ACTIVE',
        emailVerified: true,
        tenantId,
        avatar: avatars[i],
        phone: randomPhone(),
        city: faker.location.city(),
        country: 'Egypt',
        bio: faker.person.bio(),
        lastLoginAt: randomPastDate(60),
        createdAt: randomPastDate(180),
      },
    });

    created.push(user);
    ctx.users[bucket].push(user);

    if (role === 'INSTRUCTOR') {
      await prisma.instructorProfile.create({
        data: {
          userId: user.id,
          specialty: faker.person.jobArea(),
          experience: faker.lorem.paragraph(),
          verified: true,
          totalStudents: faker.number.int({ min: 10, max: 500 }),
          totalCourses: faker.number.int({ min: 1, max: 20 }),
          totalRevenue: faker.number.float({ min: 1000, max: 50000, fractionDigits: 2 }),
          averageRating: faker.number.float({ min: 3.5, max: 5, fractionDigits: 1 }),
        },
      });
    } else if (role === 'TEACHER') {
      await prisma.teacherProfile.create({
        data: {
          userId: user.id,
          specialty: faker.person.jobArea(),
          subject: faker.helpers.arrayElement(['Math', 'Science', 'English', 'Arabic', 'CS']),
          experience: faker.lorem.paragraph(),
          verified: true,
        },
      });
    } else if (role === 'STUDENT') {
      await prisma.studentProfile.create({
        data: {
          userId: user.id,
          grade: faker.helpers.arrayElement(['Grade 9', 'Grade 10', 'Grade 11', 'University']),
          school: faker.company.name(),
          interests: JSON.stringify(faker.helpers.arrayElements(['coding', 'design', 'math', 'music'], 2)),
        },
      });
    }
  }

  ctx.users.all = created;
  ctx.users.byRole = created.reduce((map, u) => {
    const list = map.get(u.role) || [];
    list.push(u);
    map.set(u.role, list);
    return map;
  }, new Map<string, User[]>());

  console.log(
    `  ✓ Users: 1 super admin + ${created.length} tenant users (4 admins, 6 instructors, 10 teachers, ${ctx.users.students.length} students)`,
  );
}
