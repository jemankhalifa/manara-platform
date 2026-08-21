import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MATHAPEX_SUBDOMAIN = 'mathapex-academy';
const TEST_COVER_IMAGES = [
  '/math/12455336470124997.jpeg',
  '/math/29977153765594306.jpeg',
  '/math/339669996917933460.jpeg',
  '/math/3659243441562933.jpeg',
  '/math/41658365299355059.jpeg',
  '/math/book clipart,education clipart,logo clipart,icon….jpeg',
  '/math/International Day Of Education Pencil Tree Concept Illustration, International Day Of Education, Pencil Tree, Concept Illustration PNG Transparent Image and Clipart for Free Download.jpeg',
  '/math/coleção ícone fino colorido do assunto de aprendizagem da língua inglesa, livro, chapéu graduado, ilustração vetorial de conceito de aprendizagem e educação_.jpeg',
  '/math/útiles escolares.jpeg',
];

async function copyQuestions(testId, bankItems, startIdx = 0) {
  const pick = bankItems.slice(startIdx, startIdx + 3);
  if (pick.length === 0) return;
  const maxOrder = await prisma.mathApexTestQuestion
    .findFirst({ where: { mathApexTestId: testId }, orderBy: { order: 'desc' }, select: { order: true } })
    .then((r) => (r?.order ?? -1) + 1);
  await prisma.mathApexTestQuestion.createMany({
    data: pick.map((item, idx) => ({
      mathApexTestId: testId,
      question: item.question,
      questionAr: item.questionAr,
      type: item.type,
      options: item.options,
      correctAnswer: item.correctAnswer,
      points: item.points,
      order: maxOrder + idx,
    })),
  });
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { OR: [{ subdomain: MATHAPEX_SUBDOMAIN }, { subdomain: { contains: 'mathapex' } }] },
  });
  if (!tenant) {
    console.error('MathApex tenant not found');
    process.exit(1);
  }

  let bank = await prisma.questionBankItem.findMany({ take: 8, orderBy: { createdAt: 'desc' } });
  if (bank.length < 4) {
    const samples = [
      {
        question: 'What is the derivative of x²?',
        questionAr: 'ما مشتقة x²؟',
        options: JSON.stringify([
          { id: 'a', text: '2x', textAr: '2x', isCorrect: true },
          { id: 'b', text: 'x', textAr: 'x', isCorrect: false },
        ]),
        correctAnswer: 'a',
      },
      {
        question: 'Speed of light in vacuum (approx.)?',
        questionAr: 'سرعة الضوء في الفراغ (تقريباً)؟',
        options: JSON.stringify([
          { id: 'a', text: '3×10⁸ m/s', textAr: '3×10⁸ m/s', isCorrect: true },
          { id: 'b', text: '3×10⁶ m/s', textAr: '3×10⁶ m/s', isCorrect: false },
        ]),
        correctAnswer: 'a',
      },
      {
        question: 'Solve: 2x + 6 = 14',
        questionAr: 'حل: 2x + 6 = 14',
        options: JSON.stringify([
          { id: 'a', text: 'x = 4', textAr: 'x = 4', isCorrect: true },
          { id: 'b', text: 'x = 10', textAr: 'x = 10', isCorrect: false },
        ]),
        correctAnswer: 'a',
      },
      {
        question: 'Unit of force?',
        questionAr: 'وحدة القوة؟',
        options: JSON.stringify([
          { id: 'a', text: 'Newton', textAr: 'نيوتن', isCorrect: true },
          { id: 'b', text: 'Joule', textAr: 'جول', isCorrect: false },
        ]),
        correctAnswer: 'a',
      },
    ];
    for (const s of samples) {
      bank.push(await prisma.questionBankItem.create({ data: { ...s, type: 'multiple_choice', points: 1 } }));
    }
  }

  const demoTests = [
    { title: 'Math Test — March 2023', titleAr: 'اختبار رياضيات — مارس 2023', examMonth: 3, examYear: 2023 },
    { title: 'Physics Test — June 2023', titleAr: 'اختبار فيزياء — يونيو 2023', examMonth: 6, examYear: 2023 },
    { title: 'Math Test — November 2023', titleAr: 'اختبار رياضيات — نوفمبر 2023', examMonth: 11, examYear: 2023 },
    { title: 'Combined Test — March 2024', titleAr: 'اختبار شامل — مارس 2024', examMonth: 3, examYear: 2024 },
    { title: 'Physics Test — August 2024', titleAr: 'اختبار فيزياء — أغسطس 2024', examMonth: 8, examYear: 2024 },
    { title: 'Math Test — December 2024', titleAr: 'اختبار رياضيات — ديسمبر 2024', examMonth: 12, examYear: 2024 },
    { title: 'Math Test — March 2025', titleAr: 'اختبار رياضيات — مارس 2025', examMonth: 3, examYear: 2025 },
    { title: 'Physics Test — June 2025', titleAr: 'اختبار فيزياء — يونيو 2025', examMonth: 6, examYear: 2025 },
    { title: 'Combined Test — September 2025', titleAr: 'اختبار شامل — سبتمبر 2025', examMonth: 9, examYear: 2025 },
    { title: 'Final Review — December 2025', titleAr: 'مراجعة نهائية — ديسمبر 2025', examMonth: 12, examYear: 2025 },
  ];

  let seeded = 0;
  for (let i = 0; i < demoTests.length; i++) {
    const d = demoTests[i];
    const dup = await prisma.mathApexTest.findFirst({
      where: { tenantId: tenant.id, title: d.title, examMonth: d.examMonth, examYear: d.examYear },
    });
    const coverUrl = TEST_COVER_IMAGES[i % TEST_COVER_IMAGES.length];
    if (dup) {
      await prisma.mathApexTest.update({
        where: { id: dup.id },
        data: { coverUrl, position: i, status: 'active' },
      });
      continue;
    }

    const test = await prisma.mathApexTest.create({
      data: { tenantId: tenant.id, ...d, coverUrl, status: 'active', position: i },
    });
    await copyQuestions(test.id, bank, i % Math.max(1, bank.length - 2));
    seeded += 1;
  }

  const total = await prisma.mathApexTest.count({ where: { tenantId: tenant.id } });
  console.log(JSON.stringify({ seeded, total, tenantId: tenant.id }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
