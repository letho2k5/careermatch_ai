import type { Prisma } from '../generated/prisma/client.js';

export function publicJobVisibility(now: Date): Prisma.JobWhereInput {
  return {
    status: 'PUBLISHED',
    publishedAt: { lte: now },
    company: { verificationStatus: 'VERIFIED' },
    createdBy: { user: { status: 'ACTIVE', emailVerifiedAt: { not: null } } },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
}
