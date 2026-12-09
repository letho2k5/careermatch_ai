import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const url = new URL(process.env.DATABASE_URL ?? '');
if (
  !['127.0.0.1', 'localhost'].includes(url.hostname) ||
  url.port !== '5433' ||
  !['/careermatch_flutter', '/careermatch_flutter_test'].includes(
    url.pathname,
  ) ||
  process.env.ALLOW_CAREER_CATALOG_SEED !== 'true'
) {
  throw new Error(
    'Career catalog seed requires an explicitly enabled local Flutter database.',
  );
}
function id(kind, number) {
  const bytes = createHash('sha256')
    .update(`careermatch-flutter-demo:${kind}:${number}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 80;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const categories = [
  'Phát triển phần mềm',
  'Ứng dụng di động',
  'Trí tuệ nhân tạo',
  'Dữ liệu',
  'Kiểm thử phần mềm',
  'An toàn thông tin',
  'Điện toán đám mây',
  'Thiết kế sản phẩm',
  'Phân tích nghiệp vụ',
  'Quản lý dự án',
];
const interests = [
  [
    'Xây dựng tính năng cho người dùng',
    'Khám phá và phân tích dữ liệu',
    'Tìm lỗi và cải thiện chất lượng',
    'Vận hành hệ thống và hạ tầng',
  ],
  [
    'Thiết kế và viết ứng dụng',
    'Tìm quy luật trong dữ liệu',
    'Thiết kế các trường hợp kiểm thử',
    'Tự động hóa triển khai dịch vụ',
  ],
  [
    'Phát triển giải pháp phần mềm',
    'Trực quan hóa thông tin',
    'Đánh giá độ tin cậy của sản phẩm',
    'Theo dõi và cải thiện hệ thống',
  ],
  [
    'Xây dựng sản phẩm số',
    'Nghiên cứu dữ liệu để hỗ trợ quyết định',
    'Kiểm tra hành vi ứng dụng',
    'Cấu hình môi trường đám mây',
  ],
];
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url.href }),
});
try {
  const counts = await prisma.$transaction(
    async (tx) => {
      for (let i = 0; i < categories.length; i++)
        await tx.careerCategory.upsert({
          where: { id: id('category', i) },
          update: {},
          create: {
            id: id('category', i),
            slug: `demo-category-${i + 1}`,
            name: categories[i],
          },
        });
      const assessmentId = id('interest-assessment', 0);
      await tx.assessment.upsert({
        where: { id: assessmentId },
        update: {},
        create: {
          id: assessmentId,
          slug: 'demo-career-interests-v1',
          title: 'Khám phá sở thích nghề nghiệp',
          description: 'Bộ câu hỏi tham khảo, chưa được kiểm định tâm lý.',
          version: '1',
          isPublished: true,
        },
      });
      for (let i = 0; i < interests.length; i++) {
        const questionId = id('interest-question', i);
        await tx.assessmentQuestion.upsert({
          where: { id: questionId },
          update: {},
          create: {
            id: questionId,
            assessmentId,
            position: i + 1,
            prompt: `Trong nhóm hoạt động ${i + 1}, bạn hứng thú nhất với việc nào?`,
          },
        });
        for (let j = 0; j < interests[i].length; j++)
          await tx.assessmentOption.upsert({
            where: { id: id('interest-option', i * 4 + j) },
            update: {},
            create: {
              id: id('interest-option', i * 4 + j),
              questionId,
              position: j + 1,
              label: interests[i][j],
              score: 0,
              dimensionScores: { [id('category', [0, 3, 4, 6][j])]: 1 },
            },
          });
      }
      return {
        categories: await tx.careerCategory.count({
          where: { id: { in: categories.map((_, i) => id('category', i)) } },
        }),
        questions: await tx.assessmentQuestion.count({
          where: { assessmentId },
        }),
        options: await tx.assessmentOption.count({
          where: { question: { assessmentId } },
        }),
        resources: await tx.learningResource.count(),
      };
    },
    { timeout: 60000 },
  );
  console.log(JSON.stringify(counts));
} finally {
  await prisma.$disconnect();
}
