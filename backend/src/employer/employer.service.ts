import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateEmployerDto } from './employer.dto.js';

const select = {
  id: true,
  userId: true,
  verificationStatus: true,
  jobTitle: true,
  department: true,
  phone: true,
  avatarUrl: true,
  contactEmail: true,
  bio: true,
  user: { select: { firstName: true, lastName: true, email: true } },
  company: {
    select: { id: true, displayName: true, verificationStatus: true },
  },
} as const;
@Injectable()
export class EmployerService {
  constructor(private readonly db: PrismaService) {}
  async get(userId: string) {
    const profile = await this.db.employerProfile.findUnique({
      where: { userId },
      select,
    });
    if (!profile) throw new NotFoundException('Employer profile unavailable.');
    return profile;
  }
  async update(userId: string, dto: UpdateEmployerDto) {
    const { firstName, lastName, ...data } = dto;
    return this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "employer_profiles" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
      if (!locked.length)
        throw new NotFoundException('Employer profile unavailable.');
      const current = await tx.employerProfile.findUniqueOrThrow({
        where: { userId },
        include: { user: true },
      });
      const changed =
        (firstName !== undefined && firstName !== current.user.firstName) ||
        (lastName !== undefined && lastName !== current.user.lastName) ||
        (data.contactEmail !== undefined &&
          data.contactEmail !== current.contactEmail) ||
        (data.phone !== undefined && data.phone !== current.phone);
      if (firstName !== undefined || lastName !== undefined)
        await tx.user.update({
          where: { id: userId },
          data: { firstName, lastName },
        });
      return tx.employerProfile.update({
        where: { userId },
        data: {
          ...data,
          ...(changed &&
          ['VERIFIED', 'PENDING'].includes(current.verificationStatus)
            ? { verificationStatus: 'UNVERIFIED' as const }
            : {}),
        },
        select,
      });
    });
  }
  async completion(userId: string) {
    const p = await this.get(userId);
    const fields = [
      p.user.firstName,
      p.user.lastName,
      p.jobTitle,
      p.department,
      p.phone,
      p.avatarUrl,
      p.contactEmail,
      p.bio,
      p.company?.id,
    ];
    const completed = fields.filter(
      (v) =>
        v !== null &&
        v !== undefined &&
        (typeof v !== 'string' || v.trim().length > 0),
    ).length;
    return {
      completed,
      total: fields.length,
      percentage: Math.round((100 * completed) / fields.length),
    };
  }
  async verification(userId: string) {
    const p = await this.get(userId);
    return {
      companyId: p.company?.id ?? null,
      verificationStatus: p.company?.verificationStatus ?? null,
    };
  }
}
