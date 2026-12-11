import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateStudentEducationDto,
  UpdateStudentEducationDto,
} from './student-education.dto.js';

@Injectable()
export class StudentEducationService {
  constructor(private readonly db: PrismaService) {}
  private async profile(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  async list(userId: string) {
    return this.db.studentEducation.findMany({
      where: { studentProfileId: await this.profile(userId) },
      orderBy: { createdAt: 'asc' },
    });
  }
  async create(userId: string, dto: CreateStudentEducationDto) {
    this.validate(dto);
    try {
      return await this.db.studentEducation.create({
        data: {
          ...this.data(dto),
          institution: dto.institution.trim(),
          studentProfileId: await this.profile(userId),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Primary education already exists.');
      throw error;
    }
  }
  async update(userId: string, id: string, dto: UpdateStudentEducationDto) {
    if ('institution' in dto && dto.institution == null)
      throw new BadRequestException('Invalid institution.');
    const studentProfileId = await this.profile(userId);
    try {
      return await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "student_education" WHERE "id" = ${id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
        const existing = await tx.studentEducation.findFirst({
          where: { id, studentProfileId },
        });
        if (!existing)
          throw new NotFoundException('Education record unavailable.');
        const data = this.data(dto);
        this.validate({
          institution:
            data.institution === undefined
              ? existing.institution
              : data.institution,
          showGpa: data.showGpa === undefined ? existing.showGpa : data.showGpa,
          isPrimary:
            data.isPrimary === undefined ? existing.isPrimary : data.isPrimary,
          startMonth:
            data.startMonth === undefined
              ? existing.startMonth
              : data.startMonth,
          endMonth:
            data.endMonth === undefined ? existing.endMonth : data.endMonth,
        });
        const result = await tx.studentEducation.updateMany({
          where: { id, studentProfileId },
          data,
        });
        if (!result.count)
          throw new NotFoundException('Education record unavailable.');
        return tx.studentEducation.findFirstOrThrow({
          where: { id, studentProfileId },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Primary education already exists.');
      throw error;
    }
  }
  private data(dto: UpdateStudentEducationDto) {
    return {
      institution: dto.institution?.trim(),
      degree: dto.degree,
      major: dto.major,
      period: dto.period,
      startMonth: dto.startMonth,
      endMonth: dto.endMonth,
      gpa: dto.gpa,
      thesis: dto.thesis,
      showGpa: dto.showGpa,
      isPrimary: dto.isPrimary,
    };
  }
  private validate(dto: {
    institution?: string | null;
    showGpa?: boolean | null;
    isPrimary?: boolean | null;
    startMonth?: string | null;
    endMonth?: string | null;
  }) {
    if (
      dto.institution == null ||
      !dto.institution.trim() ||
      dto.showGpa === null ||
      dto.isPrimary === null
    ) {
      throw new BadRequestException('Invalid education record.');
    }
    const month = (value: string) =>
      Number(value.slice(3)) * 12 + Number(value.slice(0, 2));
    if (
      dto.startMonth &&
      dto.endMonth &&
      month(dto.startMonth) > month(dto.endMonth)
    ) {
      throw new BadRequestException('End month must not precede start month.');
    }
  }
  async remove(userId: string, id: string) {
    const result = await this.db.studentEducation.deleteMany({
      where: { id, studentProfileId: await this.profile(userId) },
    });
    if (!result.count)
      throw new NotFoundException('Education record unavailable.');
  }
}
