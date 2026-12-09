import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { DashboardQueryDto } from './admin-dashboard.dto.js';

const DAY = 86400000;
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
function localMidnight(day: Date): Date {
  const target = day.getTime();
  let instant = target;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      clock
        .formatToParts(new Date(instant))
        .map((part) => [part.type, part.value]),
    );
    const local = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    instant += target - local;
  }
  return new Date(instant);
}
function parseDate(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new BadRequestException('Invalid date.');
  return date;
}
function range(q: DashboardQueryDto) {
  if (!!q.from !== !!q.to)
    throw new BadRequestException('Both from and to are required.');
  const parts = Object.fromEntries(
    clock.formatToParts(new Date()).map((part) => [part.type, part.value]),
  );
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const endDay = parseDate(q.to ?? today);
  const startDay = q.from
    ? parseDate(q.from)
    : new Date(endDay.getTime() - (q.days - 1) * DAY);
  const days = (endDay.getTime() - startDay.getTime()) / DAY + 1;
  if (days < 1 || days > 366)
    throw new BadRequestException(
      'Date range must contain between 1 and 366 days.',
    );
  return {
    from: startDay.toISOString().slice(0, 10),
    to: endDay.toISOString().slice(0, 10),
    days,
    start: localMidnight(startDay),
    end: localMidnight(new Date(endDay.getTime() + DAY)),
    startDay,
  };
}
@Injectable()
export class AdminDashboardService {
  constructor(private readonly db: PrismaService) {}
  async get(query: DashboardQueryDto) {
    const r = range(query);
    return this.db.$transaction(
      async (tx) => {
        const userRoles = await tx.user.groupBy({
          by: ['role'],
          _count: { _all: true },
        });
        const userStatuses = await tx.user.groupBy({
          by: ['status'],
          _count: { _all: true },
        });
        const companyStatuses = await tx.company.groupBy({
          by: ['verificationStatus'],
          _count: { _all: true },
        });
        const employerStatuses = await tx.employerProfile.groupBy({
          by: ['verificationStatus'],
          _count: { _all: true },
        });
        const jobStatuses = await tx.job.groupBy({
          by: ['status'],
          _count: { _all: true },
        });
        const reportStatuses = await tx.report.groupBy({
          by: ['status'],
          _count: { _all: true },
        });
        const applicationStatuses = await tx.application.groupBy({
          by: ['status'],
          _count: { _all: true },
        });
        const employmentTypes = await tx.job.groupBy({
          by: ['employmentType'],
          _count: { _all: true },
          where: { createdAt: { gte: r.start, lt: r.end } },
        });
        const categories = await tx.job.groupBy({
          by: ['categoryId'],
          _count: { _all: true },
          where: { createdAt: { gte: r.start, lt: r.end } },
          orderBy: { _count: { categoryId: 'desc' } },
          take: 20,
        });
        const categoryIds = categories.flatMap((item) =>
          item.categoryId ? [item.categoryId] : [],
        );
        const categoryNames = await tx.careerCategory.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true },
        });
        const skills = await tx.jobSkill.groupBy({
          by: ['skillId'],
          where: { job: { createdAt: { gte: r.start, lt: r.end } } },
          _count: { _all: true },
          orderBy: { _count: { skillId: 'desc' } },
          take: 10,
        });
        const skillNames = await tx.skill.findMany({
          where: { id: { in: skills.map((item) => item.skillId) } },
          select: { id: true, name: true },
        });
        const completedAssessments = await tx.assessmentAttempt.count({
          where: {
            status: 'COMPLETED',
            completedAt: { gte: r.start, lt: r.end },
          },
        });
        const completedStudentRows = await tx.$queryRaw<
          { count: bigint }[]
        >`SELECT count(DISTINCT "studentProfileId") AS count FROM "assessment_attempts" WHERE "status" = 'COMPLETED' AND "completedAt" >= ${r.start} AND "completedAt" < ${r.end}`;
        const careerInterests = await tx.studentCareerInterest.groupBy({
          by: ['categoryId'],
          _count: { _all: true },
          orderBy: { _count: { categoryId: 'desc' } },
          take: 20,
        });
        const goalCategories = await tx.careerGoal.groupBy({
          by: ['categoryId'],
          where: { createdAt: { gte: r.start, lt: r.end } },
          _count: { _all: true },
          orderBy: { _count: { categoryId: 'desc' } },
          take: 20,
        });
        const goals = await tx.careerGoal.count({
          where: { createdAt: { gte: r.start, lt: r.end } },
        });
        const roadmaps = await tx.skillRoadmap.count({
          where: { createdAt: { gte: r.start, lt: r.end } },
        });
        const completedTasks = await tx.roadmapTask.count({
          where: {
            status: 'COMPLETED',
            completedAt: { gte: r.start, lt: r.end },
          },
        });
        const activities = await tx.auditLog.findMany({
          where: { createdAt: { gte: r.start, lt: r.end } },
          select: {
            id: true,
            action: true,
            entityType: true,
            entityId: true,
            actorUserId: true,
            createdAt: true,
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 20,
        });
        const previousStart = localMidnight(
          new Date(r.startDay.getTime() - r.days * DAY),
        );
        const previousUsers = await tx.user.count({
          where: { createdAt: { gte: previousStart, lt: r.start } },
        });
        const rows = await tx.$queryRaw<
          { day: string; kind: string; count: bigint }[]
        >`SELECT to_char(timezone('Asia/Ho_Chi_Minh', "createdAt"), 'YYYY-MM-DD') AS day, 'users' AS kind, count(*) AS count FROM "users" WHERE "createdAt" >= ${r.start} AND "createdAt" < ${r.end} GROUP BY 1 UNION ALL SELECT to_char(timezone('Asia/Ho_Chi_Minh', "createdAt"), 'YYYY-MM-DD'), 'jobs', count(*) FROM "jobs" WHERE "createdAt" >= ${r.start} AND "createdAt" < ${r.end} GROUP BY 1 UNION ALL SELECT to_char(timezone('Asia/Ho_Chi_Minh', "createdAt"), 'YYYY-MM-DD'), 'applications', count(*) FROM "applications" WHERE "createdAt" >= ${r.start} AND "createdAt" < ${r.end} GROUP BY 1`;
        const trends = Array.from({ length: r.days }, (_, i) => ({
          day: new Date(r.startDay.getTime() + i * DAY)
            .toISOString()
            .slice(0, 10),
          users: 0,
          jobs: 0,
          applications: 0,
        }));
        const byDay = new Map(trends.map((item) => [item.day, item]));
        for (const row of rows) {
          const entry = byDay.get(row.day);
          if (
            entry &&
            (row.kind === 'users' ||
              row.kind === 'jobs' ||
              row.kind === 'applications')
          )
            entry[row.kind] = Number(row.count);
        }
        const currentUsers = trends.reduce((sum, item) => sum + item.users, 0);
        const weeks = new Map<string, number>();
        const months = new Map<string, number>();
        for (const item of trends) {
          const date = new Date(`${item.day}T00:00:00.000Z`);
          const monday = new Date(
            date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY,
          )
            .toISOString()
            .slice(0, 10);
          weeks.set(monday, (weeks.get(monday) ?? 0) + item.users);
          const month = item.day.slice(0, 7);
          months.set(month, (months.get(month) ?? 0) + item.users);
        }
        const totalApplications = applicationStatuses.reduce(
          (sum, item) => sum + item._count._all,
          0,
        );
        const hired =
          applicationStatuses.find((item) => item.status === 'HIRED')?._count
            ._all ?? 0;
        return {
          range: { from: r.from, to: r.to, timezone: 'Asia/Ho_Chi_Minh' },
          overview: {
            users: userRoles.reduce((sum, item) => sum + item._count._all, 0),
            companies: companyStatuses.reduce(
              (sum, item) => sum + item._count._all,
              0,
            ),
            jobs: jobStatuses.reduce((sum, item) => sum + item._count._all, 0),
            applications: totalApplications,
          },
          userRoles,
          userStatuses,
          companyStatuses,
          employerStatuses,
          jobStatuses,
          reportStatuses,
          applicationStatuses,
          employmentTypes,
          categories: categories.map((item) => ({
            id: item.categoryId,
            name:
              categoryNames.find((entry) => entry.id === item.categoryId)
                ?.name ?? null,
            count: item._count._all,
          })),
          topSkills: skills.map((item) => ({
            id: item.skillId,
            name:
              skillNames.find((entry) => entry.id === item.skillId)?.name ??
              null,
            count: item._count._all,
          })),
          career: {
            completedAssessments,
            completedStudents: Number(completedStudentRows[0].count),
            goals,
            roadmaps,
            completedTasks,
            careerInterests,
            goalCategories,
          },
          conversion: {
            hired,
            totalApplications,
            rate: totalApplications ? hired / totalApplications : null,
          },
          userGrowth: {
            current: currentUsers,
            previous: previousUsers,
            rate: previousUsers
              ? (currentUsers - previousUsers) / previousUsers
              : null,
          },
          trends,
          userRegistrationWeeks: [...weeks].map(([weekStarting, count]) => ({
            weekStarting,
            count,
          })),
          userRegistrationMonths: [...months].map(([month, count]) => ({
            month,
            count,
          })),
          recentActivities: activities,
        };
      },
      { isolationLevel: 'RepeatableRead', timeout: 20000 },
    );
  }
}
