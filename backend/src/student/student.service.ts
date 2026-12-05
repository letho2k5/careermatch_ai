import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateStudentDto } from './update-student.dto.js';

const profileSelect = {
  id: true,
  userId: true,
  university: true,
  major: true,
  graduationYear: true,
  studyYear: true,
  gpa: true,
  avatarUrl: true,
  experience: true,
  bio: true,
  location: true,
  phone: true,
  portfolioUrl: true,
  githubUrl: true,
  linkedinUrl: true,
  user: { select: { firstName: true, lastName: true, email: true } },
} as const;

@Injectable()
export class StudentService {
  constructor(private readonly db: PrismaService) {}
  async get(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: profileSelect,
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile;
  }
  async update(userId: string, dto: UpdateStudentDto) {
    const { firstName, lastName, ...profile } = dto;
    return this.db.$transaction(async (tx) => {
      const existing = await tx.studentProfile.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (!existing)
        throw new NotFoundException('Student profile unavailable.');
      if (firstName !== undefined || lastName !== undefined)
        await tx.user.update({
          where: { id: userId },
          data: { firstName, lastName },
        });
      return tx.studentProfile.update({
        where: { userId },
        data: profile,
        select: profileSelect,
      });
    });
  }
  async completion(userId: string) {
    const p = await this.get(userId);
    const fields = [
      p.user.firstName,
      p.user.lastName,
      p.university,
      p.major,
      p.graduationYear,
      p.studyYear,
      p.gpa,
      p.avatarUrl,
      p.bio,
      p.location,
      p.phone,
      p.experience,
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
}
