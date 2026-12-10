const uuid = { type: 'string' as const, format: 'uuid' };
const date = { type: 'string' as const, format: 'date-time' };
const nullableDate = { ...date, nullable: true };
const nullableString = { type: 'string' as const, nullable: true };
export const resourceSchema = {
  type: 'object' as const,
  required: [
    'id',
    'title',
    'description',
    'url',
    'type',
    'durationMinutes',
    'createdAt',
  ],
  properties: {
    id: uuid,
    title: { type: 'string' as const },
    description: nullableString,
    url: { type: 'string' as const },
    type: { type: 'string' as const },
    durationMinutes: { type: 'integer' as const, nullable: true },
    createdAt: date,
  },
};
const taskFields = {
  id: uuid,
  milestoneId: uuid,
  title: { type: 'string' as const },
  description: nullableString,
  position: { type: 'integer' as const },
  status: { type: 'string' as const },
  completedAt: nullableDate,
};
const taskSchema = {
  type: 'object' as const,
  required: Object.keys(taskFields),
  properties: taskFields,
};
const milestoneFields = {
  id: uuid,
  roadmapId: uuid,
  position: { type: 'integer' as const },
  title: { type: 'string' as const },
  description: nullableString,
  status: { type: 'string' as const },
  targetDate: nullableDate,
  completedAt: nullableDate,
};
const milestoneSchema = {
  type: 'object' as const,
  required: [...Object.keys(milestoneFields), 'tasks'],
  properties: {
    ...milestoneFields,
    tasks: { type: 'array' as const, items: taskSchema },
  },
};
const roadmapFields = {
  id: uuid,
  studentProfileId: uuid,
  careerGoalId: { ...uuid, nullable: true },
  targetJobId: { ...uuid, nullable: true },
  title: { type: 'string' as const },
  status: { type: 'string' as const },
  createdAt: date,
  updatedAt: date,
};
export const roadmapSchema = {
  type: 'object' as const,
  required: Object.keys(roadmapFields),
  properties: roadmapFields,
};
export const roadmapWithMilestonesSchema = {
  ...roadmapSchema,
  required: [...roadmapSchema.required, 'milestones'],
  properties: {
    ...roadmapFields,
    milestones: { type: 'array' as const, items: milestoneSchema },
  },
};
const detailTask = {
  ...taskSchema,
  required: [...taskSchema.required, 'learningResources'],
  properties: {
    ...taskFields,
    learningResources: { type: 'array' as const, items: resourceSchema },
  },
};
export const roadmapDetailSchema = {
  ...roadmapWithMilestonesSchema,
  required: [
    ...roadmapWithMilestonesSchema.required,
    'resourceMappingsTruncated',
  ],
  properties: {
    ...roadmapFields,
    milestones: {
      type: 'array' as const,
      items: {
        ...milestoneSchema,
        properties: {
          ...milestoneSchema.properties,
          tasks: { type: 'array' as const, items: detailTask },
        },
      },
    },
    resourceMappingsTruncated: { type: 'boolean' as const },
  },
};
export const progressSchema = {
  type: 'object' as const,
  required: ['completedTasks', 'totalTasks', 'percentage', 'milestones'],
  properties: {
    completedTasks: { type: 'integer' as const },
    totalTasks: { type: 'integer' as const },
    percentage: { type: 'number' as const, nullable: true },
    milestones: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['id', 'completedTasks', 'totalTasks', 'percentage'],
        properties: {
          id: uuid,
          completedTasks: { type: 'integer' as const },
          totalTasks: { type: 'integer' as const },
          percentage: { type: 'number' as const, nullable: true },
        },
      },
    },
  },
};
