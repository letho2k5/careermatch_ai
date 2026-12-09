import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { AdminVerificationQueryDto } from './admin-users.dto.js';

@Injectable()
export class AdminEmployerService {
  constructor(private readonly db: PrismaService) {}
  async list(query: AdminVerificationQueryDto, pending = false) {
    const search = query.search?.trim();
    const where: Prisma.EmployerProfileWhereInput = {
      ...(pending
        ? { verificationStatus: 'PENDING' }
        : query.status
          ? { verificationStatus: query.status }
          : {}),
      ...(search
        ? {
            user: {
              OR: [
                { email: { contains: search, mode: 'insensitive' } },
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.employerProfile.findMany({
          where,
          select: {
            id: true,
            userId: true,
            companyId: true,
            jobTitle: true,
            verificationStatus: true,
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
                status: true,
              },
            },
            company: {
              select: { displayName: true, verificationStatus: true },
            },
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.employerProfile.count({ where });
        return { data, total, page: query.page, limit: query.limit };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(id: string) {
    const row = await this.db.employerProfile.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        companyId: true,
        jobTitle: true,
        verificationStatus: true,
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        },
        company: { select: { displayName: true, verificationStatus: true } },
      },
    });
    if (!row) throw new NotFoundException('Employer unavailable.');
    return row;
  }
  async request(userId: string) {
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "employer_profiles" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
      if (!rows.length) throw new NotFoundException('Employer unavailable.');
      const employer = await tx.employerProfile.findUniqueOrThrow({
        where: { userId },
        include: { company: true },
      });
      if (!['UNVERIFIED', 'REJECTED'].includes(employer.verificationStatus))
        throw new ConflictException(
          'Employer cannot request verification in its current state.',
        );
      if (
        !employer.companyId ||
        employer.company?.verificationStatus !== 'VERIFIED'
      )
        throw new BadRequestException('A verified company is required.');
      const updated = await tx.employerProfile.update({
        where: { id: employer.id },
        data: { verificationStatus: 'PENDING' },
        select: { id: true, verificationStatus: true },
      });
      const admins = await tx.user.findMany({
        where: { role: 'ADMIN', status: 'ACTIVE' },
        select: { id: true },
      });
      if (admins.length)
        await tx.notification.createMany({
          data: admins.map(({ id }) => ({
            userId: id,
            type: 'SYSTEM_ANNOUNCEMENT' as const,
            title: 'Employer verification requested',
            body: 'An employer is awaiting verification.',
            data: { employerId: employer.id },
          })),
        });
      return updated;
    });
  }
  async decide(
    actorId: string,
    id: string,
    status: 'VERIFIED' | 'REJECTED',
    rawReason: string,
  ) {
    const reason = rawReason.trim();
    if (reason.length < 3) throw new BadRequestException('Reason is required.');
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "employer_profiles" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!rows.length) throw new NotFoundException('Employer unavailable.');
      const employer = await tx.employerProfile.findUniqueOrThrow({
        where: { id },
        include: { company: true, user: { select: { status: true } } },
      });
      if (employer.verificationStatus !== 'PENDING')
        throw new ConflictException('Employer is not pending verification.');
      if (
        status === 'VERIFIED' &&
        (employer.company?.verificationStatus !== 'VERIFIED' ||
          employer.user.status !== 'ACTIVE')
      )
        throw new ConflictException('Employer and company are not eligible.');
      const updated = await tx.employerProfile.update({
        where: { id },
        data: { verificationStatus: status },
        select: { id: true, verificationStatus: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actorId,
          action: 'EMPLOYER_VERIFICATION_DECIDED',
          entityType: 'EmployerProfile',
          entityId: id,
          metadata: {
            previousStatus: employer.verificationStatus,
            status,
            reason,
          },
        },
      });
      await tx.notification.create({
        data: {
          userId: employer.userId,
          type: 'SYSTEM_ANNOUNCEMENT',
          title: 'Employer verification updated',
          body: `Employer verification status: ${status}.`,
          data: { employerId: id, status },
        },
      });
      return updated;
    });
  }
}
