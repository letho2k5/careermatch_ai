import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequireRoles } from '../auth/authorization.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';
import { AdminDashboardService } from './admin-dashboard.service.js';

const count = { type: 'integer' as const };
const nullableNumber = { type: 'number' as const, nullable: true };
const uuid = { type: 'string' as const, format: 'uuid' };
const countGroup = (key: string, nullable = false) => ({
  type: 'array' as const,
  items: {
    type: 'object' as const,
    required: [key, '_count'],
    properties: {
      [key]: { type: 'string' as const, nullable },
      _count: {
        type: 'object' as const,
        required: ['_all'],
        properties: { _all: count },
      },
    },
  },
});
const namedCounts = {
  type: 'array' as const,
  items: {
    type: 'object' as const,
    required: ['id', 'name', 'count'],
    properties: {
      id: { ...uuid, nullable: true },
      name: { type: 'string' as const, nullable: true },
      count,
    },
  },
};
const dashboardSchema = {
  type: 'object' as const,
  required: [
    'range',
    'overview',
    'userRoles',
    'userStatuses',
    'companyStatuses',
    'employerStatuses',
    'jobStatuses',
    'reportStatuses',
    'applicationStatuses',
    'employmentTypes',
    'categories',
    'topSkills',
    'career',
    'conversion',
    'userGrowth',
    'trends',
    'userRegistrationWeeks',
    'userRegistrationMonths',
    'recentActivities',
  ],
  properties: {
    range: {
      type: 'object' as const,
      required: ['from', 'to', 'timezone'],
      properties: {
        from: { type: 'string' as const, format: 'date' },
        to: { type: 'string' as const, format: 'date' },
        timezone: { type: 'string' as const },
      },
    },
    overview: {
      type: 'object' as const,
      required: ['users', 'companies', 'jobs', 'applications'],
      properties: {
        users: count,
        companies: count,
        jobs: count,
        applications: count,
      },
    },
    userRoles: countGroup('role'),
    userStatuses: countGroup('status'),
    companyStatuses: countGroup('verificationStatus'),
    employerStatuses: countGroup('verificationStatus'),
    jobStatuses: countGroup('status'),
    reportStatuses: countGroup('status'),
    applicationStatuses: countGroup('status'),
    employmentTypes: countGroup('employmentType'),
    categories: namedCounts,
    topSkills: namedCounts,
    career: {
      type: 'object' as const,
      required: [
        'completedAssessments',
        'completedStudents',
        'goals',
        'roadmaps',
        'completedTasks',
        'careerInterests',
        'goalCategories',
      ],
      properties: {
        completedAssessments: count,
        completedStudents: count,
        goals: count,
        roadmaps: count,
        completedTasks: count,
        careerInterests: countGroup('categoryId'),
        goalCategories: countGroup('categoryId', true),
      },
    },
    conversion: {
      type: 'object' as const,
      required: ['hired', 'totalApplications', 'rate'],
      properties: {
        hired: count,
        totalApplications: count,
        rate: nullableNumber,
      },
    },
    userGrowth: {
      type: 'object' as const,
      required: ['current', 'previous', 'rate'],
      properties: { current: count, previous: count, rate: nullableNumber },
    },
    trends: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['day', 'users', 'jobs', 'applications'],
        properties: {
          day: { type: 'string' as const, format: 'date' },
          users: count,
          jobs: count,
          applications: count,
        },
      },
    },
    userRegistrationWeeks: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['weekStarting', 'count'],
        properties: {
          weekStarting: { type: 'string' as const, format: 'date' },
          count,
        },
      },
    },
    userRegistrationMonths: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: ['month', 'count'],
        properties: { month: { type: 'string' as const }, count },
      },
    },
    recentActivities: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        required: [
          'id',
          'action',
          'entityType',
          'entityId',
          'actorUserId',
          'createdAt',
        ],
        properties: {
          id: uuid,
          action: { type: 'string' as const },
          entityType: { type: 'string' as const },
          entityId: { type: 'string' as const, nullable: true },
          actorUserId: { ...uuid, nullable: true },
          createdAt: { type: 'string' as const, format: 'date-time' },
        },
      },
    },
  },
};

@ApiTags('admin-dashboard')
@Controller('admin/dashboard')
@RequireRoles('ADMIN')
export class AdminDashboardController {
  constructor(private readonly dashboard: AdminDashboardService) {}
  @Get()
  @ApiOperation({
    summary: 'Get admin dashboard analytics',
    description:
      'Calculates account, company, job, application, career and activity aggregates from PostgreSQL for administrators; date ranges use Asia/Ho_Chi_Minh.',
  })
  @ApiOkResponse({
    description: 'Dashboard aggregates and time series.',
    schema: dashboardSchema,
  })
  @ApiBadRequestResponse({ description: 'Invalid date range or query.' })
  get(@Query() query: DashboardQueryDto) {
    return this.dashboard.get(query);
  }
}
