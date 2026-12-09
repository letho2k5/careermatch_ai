import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCompanyDto, UpdateCompanyDto } from './company.dto.js';

const publicSelect = {
  id: true,
  slug: true,
  displayName: true,
  logoUrl: true,
  websiteUrl: true,
  industry: true,
  description: true,
  headquarters: true,
  size: true,
  verificationStatus: true,
} as const;
const privateSelect = {
  ...publicSelect,
  legalName: true,
  businessNumber: true,
  contactEmail: true,
  phone: true,
} as const;
@Injectable()
export class CompanyService {
  constructor(private readonly db: PrismaService) {}
  async own(userId: string) {
    const p = await this.db.employerProfile.findUnique({
      where: { userId },
      select: { company: { select: privateSelect } },
    });
    if (!p?.company) throw new NotFoundException('Company unavailable.');
    return p.company;
  }
  async public(id: string) {
    const c = await this.db.company.findFirst({
      where: { id, verificationStatus: 'VERIFIED' },
      select: publicSelect,
    });
    if (!c) throw new NotFoundException('Company unavailable.');
    return c;
  }
  async requestVerification(userId: string) {
    return this.db.$transaction(async (tx) => {
      const profile = await tx.employerProfile.findUnique({
        where: { userId },
        select: { companyId: true },
      });
      if (!profile?.companyId)
        throw new NotFoundException('Company unavailable.');
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "companies" WHERE "id" = ${profile.companyId}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Company unavailable.');
      const company = await tx.company.findUniqueOrThrow({
        where: { id: profile.companyId },
      });
      if (!['UNVERIFIED', 'REJECTED'].includes(company.verificationStatus))
        throw new ConflictException(
          'Company cannot request verification in its current state.',
        );
      if (!company.legalName || !company.businessNumber)
        throw new BadRequestException(
          'Legal name and business number are required.',
        );
      const updated = await tx.company.update({
        where: { id: company.id },
        data: { verificationStatus: 'PENDING' },
        select: privateSelect,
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
            title: 'Company verification requested',
            body: 'A company is awaiting verification.',
            data: { companyId: company.id },
          })),
        });
      return updated;
    });
  }
  async create(userId: string, dto: CreateCompanyDto) {
    try {
      return await this.db.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<
          { id: string; companyId: string | null }[]
        >`SELECT "id", "companyId" FROM "employer_profiles" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
        if (!rows.length)
          throw new NotFoundException('Employer profile unavailable.');
        if (rows[0].companyId)
          throw new ConflictException('Employer already has a company.');
        const company = await tx.company.create({
          data: dto,
          select: privateSelect,
        });
        await tx.employerProfile.update({
          where: { userId },
          data: { companyId: company.id },
        });
        return company;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Company identifier already exists.');
      throw error;
    }
  }
  async update(userId: string, dto: UpdateCompanyDto) {
    if (dto.displayName === null || dto.slug === null)
      throw new BadRequestException('Company name and slug cannot be null.');
    try {
      return await this.db.$transaction(async (tx) => {
        const p = await tx.employerProfile.findUnique({
          where: { userId },
          select: { companyId: true },
        });
        if (!p?.companyId) throw new NotFoundException('Company unavailable.');
        await tx.$queryRaw`SELECT "id" FROM "companies" WHERE "id" = ${p.companyId}::uuid FOR UPDATE`;
        const current = await tx.company.findUniqueOrThrow({
          where: { id: p.companyId },
        });
        const important = [
          'displayName',
          'legalName',
          'businessNumber',
          'websiteUrl',
        ] as const;
        const changed = important.some(
          (key) => dto[key] !== undefined && dto[key] !== current[key],
        );
        if (
          changed &&
          ['VERIFIED', 'PENDING'].includes(current.verificationStatus)
        ) {
          await tx.employerProfile.updateMany({
            where: {
              companyId: p.companyId,
              verificationStatus: { in: ['VERIFIED', 'PENDING'] },
            },
            data: { verificationStatus: 'UNVERIFIED' },
          });
        }
        return tx.company.update({
          where: { id: p.companyId },
          data: {
            displayName: dto.displayName,
            slug: dto.slug,
            legalName: dto.legalName,
            businessNumber: dto.businessNumber,
            websiteUrl: dto.websiteUrl,
            logoUrl: dto.logoUrl,
            contactEmail: dto.contactEmail,
            phone: dto.phone,
            headquarters: dto.headquarters,
            industry: dto.industry,
            description: dto.description,
            size: dto.size,
            ...(changed &&
            ['VERIFIED', 'PENDING'].includes(current.verificationStatus)
              ? { verificationStatus: 'UNVERIFIED' as const }
              : {}),
          },
          select: privateSelect,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Company identifier already exists.');
      throw error;
    }
  }
}
