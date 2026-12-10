const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableUuid = { ...uuid, nullable: true };
const nullableString = { type: 'string' as const, nullable: true };

export const skillSchema = {
  type: 'object' as const,
  required: [
    'id',
    'categoryId',
    'name',
    'description',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: uuid,
    categoryId: nullableUuid,
    name: { type: 'string' as const },
    description: nullableString,
    createdAt: date,
    updatedAt: date,
  },
};
export const categorySchema = {
  type: 'object' as const,
  required: ['id', 'parentId', 'name', 'slug', 'description'],
  properties: {
    id: uuid,
    parentId: nullableUuid,
    name: { type: 'string' as const },
    slug: { type: 'string' as const },
    description: nullableString,
  },
};
const fullCategorySchema = {
  ...categorySchema,
  required: [...categorySchema.required, 'createdAt', 'updatedAt'],
  properties: {
    ...categorySchema.properties,
    createdAt: date,
    updatedAt: date,
  },
};
export const studentSkillSchema = {
  type: 'object' as const,
  required: [
    'studentProfileId',
    'skillId',
    'proficiency',
    'yearsExperience',
    'createdAt',
    'updatedAt',
    'skill',
  ],
  properties: {
    studentProfileId: uuid,
    skillId: uuid,
    proficiency: { type: 'string' as const },
    yearsExperience: {
      type: 'string' as const,
      nullable: true,
      description: 'Prisma Decimal serialized as a string.',
    },
    createdAt: date,
    updatedAt: date,
    skill: skillSchema,
  },
};
export const interestSchema = {
  type: 'object' as const,
  required: ['studentProfileId', 'categoryId', 'createdAt', 'category'],
  properties: {
    studentProfileId: uuid,
    categoryId: uuid,
    createdAt: date,
    category: fullCategorySchema,
  },
};
