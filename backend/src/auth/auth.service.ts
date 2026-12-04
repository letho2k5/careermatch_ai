import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { hashPassword, verifyPassword } from './password.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    const passwordValid = await verifyPassword(
      dto.password,
      user?.passwordHash,
    );
    if (
      !user ||
      !passwordValid ||
      user.status !== 'ACTIVE' ||
      !user.emailVerifiedAt
    )
      throw new UnauthorizedException(
        'Invalid credentials or account unavailable.',
      );
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return { accessToken, tokenType: 'Bearer', expiresIn: 900 };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await hashPassword(dto.password);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, passwordHash, role: dto.role },
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            createdAt: true,
          },
        });
        if (dto.role === 'STUDENT') {
          await tx.studentProfile.create({ data: { userId: user.id } });
        } else {
          await tx.employerProfile.create({ data: { userId: user.id } });
        }
        return user;
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already registered.');
      }
      throw error;
    }
  }
}
