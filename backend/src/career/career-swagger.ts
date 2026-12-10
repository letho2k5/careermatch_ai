const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const option = {
  type: 'object' as const,
  required: ['id', 'label', 'position'],
  properties: {
    id: uuid,
    label: { type: 'string' as const },
    position: { type: 'integer' as const },
  },
};
const question = {
  type: 'object' as const,
  required: ['id', 'prompt', 'position', 'options'],
  properties: {
    id: uuid,
    prompt: { type: 'string' as const },
    position: { type: 'integer' as const },
    options: { type: 'array' as const, items: option },
  },
};
const snapshot = {
  type: 'object' as const,
  required: ['assessmentId', 'title', 'version', 'questions'],
  properties: {
    assessmentId: uuid,
    title: { type: 'string' as const },
    version: { type: 'string' as const },
    questions: { type: 'array' as const, items: question },
  },
};
const answer = {
  type: 'object' as const,
  required: ['questionId', 'selectedOptionId'],
  properties: {
    questionId: uuid,
    selectedOptionId: { ...uuid, nullable: true },
  },
};
const baseAttempt = {
  id: uuid,
  status: { type: 'string' as const },
  startedAt: date,
  assessment: snapshot,
  answers: { type: 'array' as const, items: answer },
};
export const startSchema = {
  type: 'object' as const,
  required: Object.keys(baseAttempt),
  properties: baseAttempt,
};
export const attemptSchema = {
  ...startSchema,
  required: [...startSchema.required, 'completedAt'],
  properties: { ...baseAttempt, completedAt: { ...date, nullable: true } },
};
export const resultSchema = {
  type: 'object' as const,
  required: [
    'algorithmVersion',
    'assessmentVersion',
    'overallScore',
    'answeredCount',
    'questionCount',
    'groups',
    'suggestedCategoryIds',
    'explanation',
  ],
  properties: {
    algorithmVersion: { type: 'string' as const },
    assessmentVersion: { type: 'string' as const },
    overallScore: { type: 'number' as const, nullable: true },
    answeredCount: { type: 'integer' as const },
    questionCount: { type: 'integer' as const },
    groups: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['categoryId', 'name', 'score', 'questionCount'],
        properties: {
          categoryId: uuid,
          name: { type: 'string' as const },
          score: { type: 'number' as const },
          questionCount: { type: 'integer' as const },
        },
      },
    },
    suggestedCategoryIds: { type: 'array' as const, items: uuid },
    explanation: { type: 'string' as const },
  },
};
export const assessmentFields = {
  id: uuid,
  slug: { type: 'string' as const },
  title: { type: 'string' as const },
  description: { type: 'string' as const, nullable: true },
  version: { type: 'string' as const },
};
export const assessmentListSchema = {
  type: 'object' as const,
  required: [...Object.keys(assessmentFields), '_count'],
  properties: {
    ...assessmentFields,
    _count: {
      type: 'object' as const,
      required: ['questions'],
      properties: { questions: { type: 'integer' as const } },
    },
  },
};
export const assessmentDetailSchema = {
  type: 'object' as const,
  required: [...Object.keys(assessmentFields), 'questions'],
  properties: {
    ...assessmentFields,
    questions: { type: 'array' as const, items: question },
  },
};
export const historySchema = {
  type: 'object' as const,
  required: [
    'id',
    'assessmentId',
    'status',
    'score',
    'startedAt',
    'completedAt',
    'assessmentVersion',
    'algorithmVersion',
  ],
  properties: {
    id: uuid,
    assessmentId: uuid,
    status: { type: 'string' as const },
    score: {
      type: 'string' as const,
      nullable: true,
      description: 'Prisma Decimal serialized as a string.',
    },
    startedAt: date,
    completedAt: { ...date, nullable: true },
    assessmentVersion: { type: 'string' as const, nullable: true },
    algorithmVersion: { type: 'string' as const, nullable: true },
  },
};
export const goalSchema = {
  type: 'object' as const,
  required: [
    'id',
    'studentProfileId',
    'categoryId',
    'title',
    'description',
    'targetDate',
    'status',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: uuid,
    studentProfileId: uuid,
    categoryId: { ...uuid, nullable: true },
    title: { type: 'string' as const },
    description: { type: 'string' as const, nullable: true },
    targetDate: { ...date, nullable: true },
    status: { type: 'string' as const },
    createdAt: date,
    updatedAt: date,
  },
};
