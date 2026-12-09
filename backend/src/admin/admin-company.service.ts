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
export class AdminCompanyService {
  constructor(private readonly db: PrismaService) {}
  async list(query: AdminVerificationQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.CompanyWhereInput = {
      ...(query.status ? { verificationStatus: query.status } : {}),
      ...(search
        ? { displayName: { contains: search, mode: 'insensitive' } }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.company.findMany({
          where,
          select: {
            id: true,
            displayName: true,
            legalName: true,
            verificationStatus: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.company.count({ where });
        return { data, total, page: query.page, limit: query.limit };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(id: string) {
    const company = await this.db.company.findUnique({
      where: { id },
      select: {
        id: true,
        displayName: true,
        legalName: true,
        businessNumber: true,
        verificationStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!company) throw new NotFoundException('Company unavailable.');
    return company;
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
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "companies" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Company unavailable.');
      const company = await tx.company.findUniqueOrThrow({ where: { id } });
      if (company.verificationStatus !== 'PENDING')
        throw new ConflictException('Company is not pending verification.');
      const updated = await tx.company.update({
        where: { id },
        data: { verificationStatus: status },
        select: {
          id: true,
          displayName: true,
          verificationStatus: true,
          updatedAt: true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actorId,
          action: 'COMPANY_VERIFICATION_DECIDED',
          entityType: 'Company',
          entityId: id,
          metadata: {
            previousStatus: company.verificationStatus,
            status,
            reason,
          },
        },
      });
      const employers = await tx.employerProfile.findMany({
        where: { companyId: id },
        select: { userId: true },
      });
      if (employers.length)
        await tx.notification.createMany({
          data: employers.map(({ userId }) => ({
            userId,
            type: 'SYSTEM_ANNOUNCEMENT' as const,
            title: 'Company verification updated',
            body: `Company verification status: ${status}.`,
            data: { companyId: id, status },
          })),
        });
      return updated;
    });
  }
}
