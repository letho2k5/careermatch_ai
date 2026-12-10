import 'dotenv/config';
import { createHash, randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../dist/generated/prisma/client.js';

const url = new URL(process.env.DATABASE_URL ?? '');
const developmentTarget =
  process.env.NODE_ENV === 'development' &&
  process.env.ALLOW_DEMO_SEED === 'true' &&
  url.pathname === '/careermatch_flutter';
const testTarget =
  process.env.NODE_ENV === 'test' &&
  process.env.ALLOW_TEST_DEMO_SEED === 'true' &&
  process.env.RESET_DEMO_PASSWORD !== 'true' &&
  url.hostname === '127.0.0.1' &&
  url.pathname === '/careermatch_flutter_test';
if (
  (!developmentTarget && !testTarget) ||
  !['127.0.0.1', 'localhost'].includes(url.hostname) ||
  url.port !== '5433'
) {
  throw new Error(
    'Demo seed is restricted to the explicitly enabled local development or isolated test database.',
  );
}
const password = process.env.DEMO_SEED_PASSWORD;
if (!password || password.length < 14) {
  throw new Error(
    'Set DEMO_SEED_PASSWORD to a unique local password of at least 14 characters.',
  );
}

const scrypt = promisify(scryptCallback);
const salt = randomBytes(16).toString('hex');
const derived = await scrypt(password, salt, 64);
const passwordHash = `scrypt$${salt}$${derived.toString('hex')}`;
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Stable IDs isolate demo records and avoid overwriting records owned by users.
function id(kind, number) {
  const bytes = createHash('sha256')
    .update(`careermatch-flutter-demo:${kind}:${number}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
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
const skills = [
  'Dart',
  'Flutter',
  'Java',
  'Kotlin',
  'TypeScript',
  'JavaScript',
  'Python',
  'SQL',
  'PostgreSQL',
  'Git',
  'Docker',
  'NestJS',
  'REST API',
  'React',
  'Node.js',
  'Linux',
  'Kiểm thử phần mềm',
  'Kiểm thử tự động',
  'Figma',
  'Thiết kế UI',
  'Thiết kế UX',
  'Phân tích dữ liệu',
  'Học máy',
  'Bảo mật ứng dụng',
  'Giải quyết vấn đề',
  'Làm việc nhóm',
  'Giao tiếp',
  'Quản lý thời gian',
  'Tư duy phản biện',
  'Tiếng Anh chuyên ngành',
];

try {
  await prisma.$transaction(
    async (tx) => {
      for (let i = 0; i < categories.length; i++) {
        await tx.careerCategory.upsert({
          where: { id: id('category', i) },
          update: {},
          create: {
            id: id('category', i),
            slug: `demo-category-${i + 1}`,
            name: categories[i],
          },
        });
      }
      for (let i = 0; i < skills.length; i++) {
        await tx.skill.upsert({
          where: { id: id('skill', i) },
          update: {},
          create: {
            id: id('skill', i),
            name: skills[i],
            categoryId: id('category', i % categories.length),
          },
        });
      }
      for (let i = 0; i < 16; i++) {
        const role = i === 0 ? 'ADMIN' : i <= 5 ? 'EMPLOYER' : 'STUDENT';
        const email = `demo-${role.toLowerCase()}-${i}@example.invalid`;
        if (process.env.RESET_DEMO_PASSWORD === 'true') {
          await tx.user.updateMany({
            where: { id: id('user', i), email },
            data: { passwordHash },
          });
        }
        await tx.user.upsert({
          where: { id: id('user', i) },
          update: {},
          create: {
            id: id('user', i),
            email,
            passwordHash,
            role,
            status: 'ACTIVE',
            emailVerifiedAt: new Date('2025-01-01T00:00:00Z'),
            firstName: 'Demo',
            lastName: `${role} ${i}`,
          },
        });
      }
      for (let i = 0; i < 5; i++) {
        await tx.company.upsert({
          where: { id: id('company', i) },
          update: {},
          create: {
            id: id('company', i),
            slug: `demo-company-${i + 1}`,
            displayName: `Công ty công nghệ mẫu ${i + 1}`,
            industry: 'Công nghệ thông tin',
            headquarters: 'Việt Nam',
            description: 'Doanh nghiệp và thông tin tuyển dụng minh họa.',
          },
        });
        await tx.employerProfile.upsert({
          where: { id: id('employer', i) },
          update: {},
          create: {
            id: id('employer', i),
            userId: id('user', i + 1),
            companyId: id('company', i),
            jobTitle: 'Chuyên viên tuyển dụng mẫu',
          },
        });
      }
      for (let i = 0; i < 10; i++) {
        await tx.studentProfile.upsert({
          where: { id: id('student', i) },
          update: {},
          create: {
            id: id('student', i),
            userId: id('user', i + 6),
            university: 'Trường đại học mẫu',
            major: 'Công nghệ thông tin',
            graduationYear: 2028,
            location: 'Việt Nam',
          },
        });
        for (let j = 0; j < 3; j++) {
          const skillId = id('skill', (i * 3 + j) % skills.length);
          await tx.studentSkill.upsert({
            where: {
              studentProfileId_skillId: {
                studentProfileId: id('student', i),
                skillId,
              },
            },
            update: {},
            create: {
              studentProfileId: id('student', i),
              skillId,
              proficiency: 'INTERMEDIATE',
            },
          });
        }
      }
      for (let i = 0; i < 20; i++) {
        await tx.job.upsert({
          where: { id: id('job', i) },
          update: {},
          create: {
            id: id('job', i),
            companyId: id('company', i % 5),
            createdByEmployerId: id('employer', i % 5),
            categoryId: id('category', i % 10),
            title: `Thực tập sinh ${categories[i % 10]} - mẫu ${i + 1}`,
            description: 'Tin tuyển dụng minh họa cho môi trường phát triển.',
            employmentType: 'INTERNSHIP',
            workMode: 'HYBRID',
            location: 'Việt Nam',
            status: 'PUBLISHED',
            publishedAt: new Date('2025-01-01T00:00:00Z'),
          },
        });
        for (let j = 0; j < 2; j++) {
          const skillId = id('skill', (i * 2 + j) % skills.length);
          await tx.jobSkill.upsert({
            where: { jobId_skillId: { jobId: id('job', i), skillId } },
            update: {},
            create: { jobId: id('job', i), skillId },
          });
        }
      }
      for (let i = 0; i < 10; i++) {
        const studentProfileId = id('student', i),
          jobId = id('job', i);
        await tx.savedJob.upsert({
          where: { studentProfileId_jobId: { studentProfileId, jobId } },
          update: {},
          create: { studentProfileId, jobId },
        });
        await tx.application.upsert({
          where: { id: id('application', i) },
          update: {},
          create: {
            id: id('application', i),
            studentProfileId,
            jobId,
            coverLetter: 'Hồ sơ ứng tuyển mẫu, không gửi tới nhà tuyển dụng.',
          },
        });
        await tx.applicationStatusHistory.upsert({
          where: { id: id('application-history', i) },
          update: {},
          create: {
            id: id('application-history', i),
            applicationId: id('application', i),
            status: 'SUBMITTED',
            note: 'Dữ liệu minh họa',
          },
        });
        await tx.careerGoal.upsert({
          where: { id: id('goal', i) },
          update: {},
          create: {
            id: id('goal', i),
            studentProfileId,
            categoryId: id('category', i),
            title: `Phát triển kỹ năng ${categories[i]}`,
          },
        });
        await tx.skillRoadmap.upsert({
          where: { id: id('roadmap', i) },
          update: {},
          create: {
            id: id('roadmap', i),
            studentProfileId,
            careerGoalId: id('goal', i),
            title: `Lộ trình mẫu ${i + 1}`,
          },
        });
        await tx.roadmapMilestone.upsert({
          where: { id: id('milestone', i) },
          update: {},
          create: {
            id: id('milestone', i),
            roadmapId: id('roadmap', i),
            title: 'Học kiến thức nền tảng',
            position: 1,
          },
        });
        await tx.roadmapTask.upsert({
          where: { id: id('task', i) },
          update: {},
          create: {
            id: id('task', i),
            milestoneId: id('milestone', i),
            title: 'Hoàn thành bài tập thực hành',
            position: 1,
          },
        });
        await tx.jobMatch.upsert({
          where: { id: id('match', i) },
          update: {},
          create: {
            id: id('match', i),
            studentProfileId,
            jobId,
            score: 70 + i,
            explanation: 'Điểm minh họa; chưa có phân tích AI thực tế.',
          },
        });
        await tx.notification.upsert({
          where: { id: id('notification', i) },
          update: {},
          create: {
            id: id('notification', i),
            userId: id('user', i + 6),
            type: 'SYSTEM_ANNOUNCEMENT',
            title: 'Thông báo mẫu',
            body: 'Thông tin minh họa trong môi trường phát triển.',
          },
        });
      }
      await tx.assessment.upsert({
        where: { id: id('assessment', 0) },
        update: {},
        create: {
          id: id('assessment', 0),
          slug: 'demo-career-assessment',
          title: 'Đánh giá nghề nghiệp mẫu',
          isPublished: true,
        },
      });
      await tx.assessmentQuestion.upsert({
        where: { id: id('question', 0) },
        update: {},
        create: {
          id: id('question', 0),
          assessmentId: id('assessment', 0),
          position: 1,
          prompt: 'Bạn thích hoạt động nào?',
        },
      });
      for (let i = 0; i < 2; i++)
        await tx.assessmentOption.upsert({
          where: { id: id('option', i) },
          update: {},
          create: {
            id: id('option', i),
            questionId: id('question', 0),
            position: i + 1,
            label: i ? 'Phân tích dữ liệu' : 'Xây dựng ứng dụng',
            score: i + 1,
          },
        });
      // An original exploratory questionnaire. Stable IDs and empty updates
      // ensure reruns never replace existing questions, responses or results.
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
      const interestCategories = [0, 3, 4, 6];
      await tx.assessment.upsert({
        where: { id: id('interest-assessment', 0) },
        update: {},
        create: {
          id: id('interest-assessment', 0),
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
            assessmentId: id('interest-assessment', 0),
            position: i + 1,
            prompt: `Trong nhóm hoạt động ${i + 1}, bạn hứng thú nhất với việc nào?`,
          },
        });
        for (let j = 0; j < interests[i].length; j++) {
          const optionId = id('interest-option', i * 4 + j);
          await tx.assessmentOption.upsert({
            where: { id: optionId },
            update: {},
            create: {
              id: optionId,
              questionId,
              position: j + 1,
              label: interests[i][j],
              score: 0,
              dimensionScores: { [id('category', interestCategories[j])]: 1 },
            },
          });
        }
      }
      for (let i = 0; i < 3; i++)
        await tx.learningResource.upsert({
          where: { id: id('resource', i) },
          update: {},
          create: {
            id: id('resource', i),
            title: `Tài nguyên học tập mẫu ${i + 1}`,
            description: 'Liên kết minh họa, không phải khóa học thật.',
            url: `https://example.invalid/resource/${i + 1}`,
            type: 'OTHER',
          },
        });
    },
    { timeout: 60000 },
  );
  console.log(
    'Demo seed completed. Existing records were preserved unless demo password rotation was explicitly requested.',
  );
} finally {
  await prisma.$disconnect();
}
