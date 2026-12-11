import 'dart:io';

import 'package:careermatch_ai/core/network/api_client.dart';
import 'package:careermatch_ai/features/auth/data/auth_repository.dart';
import 'package:careermatch_ai/features/auth/data/auth_session.dart';
import 'package:careermatch_ai/features/student_profile/student_education_repository.dart';
import 'package:careermatch_ai/features/student_profile/student_profile_repository.dart';
import 'package:careermatch_ai/features/student_profile/student_skills_repository.dart';
import 'package:careermatch_ai/features/employer/employer_profile_repository.dart';
import 'package:flutter_test/flutter_test.dart';

import 'api_client_test.dart' show MemoryStore;

void main() {
  final env = Platform.environment;
  final configured = [
    'CM_TEST_EMAIL',
    'CM_TEST_EMPLOYER_EMAIL',
    'CM_TEST_ADMIN_EMAIL',
    'CM_TEST_PASSWORD',
    'CM_TEST_API',
    'CM_TEST_SKILL',
    'CM_TEST_CATEGORY',
  ].every((key) => env[key]?.isNotEmpty == true);

  test(
    'Flutter repositories persist data through real NestJS and PostgreSQL',
    () async {
      final uri = Uri.parse(env['CM_TEST_API']!);
      expect(uri.host, '127.0.0.1');
      final store = MemoryStore();
      final client = ApiClient(baseUrl: uri, tokenStore: store);
      final session = AuthSession(client, AuthRepository(client));
      final account = await session.login(
        env['CM_TEST_EMAIL']!,
        env['CM_TEST_PASSWORD']!,
      );
      expect(account.role, AccountRole.student);
      final restoredClient = ApiClient(baseUrl: uri, tokenStore: store);
      final restored = AuthSession(
        restoredClient,
        AuthRepository(restoredClient),
      );
      await restored.restore();
      expect(restored.phase, SessionPhase.signedIn);
      expect(restored.account?.id, account.id);
      restored.dispose();
      final profile = StudentProfileRepository(client);
      await profile.updateProfile(
        firstName: 'Test',
        lastName: 'Integration',
        phone: '0123456789',
        university: 'Integration University',
        major: 'Computing',
        graduationYear: 2028,
      );
      expect(
        (await profile.getProfile())['university'],
        'Integration University',
      );
      final education = StudentEducationRepository(client);
      await education.create({
        'institution': 'Test University',
        'degree': 'Bachelor',
        'isPrimary': true,
      });
      final id = (await education.list()).single['id'] as String;
      await education.update(id, {'institution': 'Updated University'});
      expect(
        (await education.list()).single['institution'],
        'Updated University',
      );
      final skills = StudentSkillsRepository(client);
      await skills.add(env['CM_TEST_SKILL']!, 'BEGINNER');
      await skills.update(env['CM_TEST_SKILL']!, 'ADVANCED');
      expect((await skills.skills()).single['proficiency'], 'ADVANCED');
      await skills.replaceInterests([env['CM_TEST_CATEGORY']!]);
      expect(
        (await skills.interests()).single['categoryId'],
        env['CM_TEST_CATEGORY'],
      );
      await session.logout();
      expect(store.value, isNull);
      await session.login(env['CM_TEST_EMAIL']!, env['CM_TEST_PASSWORD']!);
      expect(
        (await education.list()).single['institution'],
        'Updated University',
      );
      expect(
        (await skills.interests()).single['categoryId'],
        env['CM_TEST_CATEGORY'],
      );
      await skills.remove(env['CM_TEST_SKILL']!);
      await education.remove(id);
      await session.logout();
      expect(store.value, isNull);
      session.dispose();

      final employerStore = MemoryStore();
      final employerClient = ApiClient(baseUrl: uri, tokenStore: employerStore);
      final employerSession = AuthSession(
        employerClient,
        AuthRepository(employerClient),
      );
      final employerAccount = await employerSession.login(
        env['CM_TEST_EMPLOYER_EMAIL']!,
        env['CM_TEST_PASSWORD']!,
      );
      expect(employerAccount.role, AccountRole.employer);
      final employer = EmployerProfileRepository(employerClient);
      await employer.updateProfile({'jobTitle': 'Recruiter'});
      expect((await employer.getProfile())['jobTitle'], 'Recruiter');
      final employerId = (await employer.getProfile())['id'] as String;
      final company = await employer.createCompany({
        'displayName': 'Integration Company',
        'slug': 'integration-${DateTime.now().microsecondsSinceEpoch}',
        'legalName': 'Integration Company Ltd',
        'businessNumber': 'TEST-${env['CM_TEST_CATEGORY']!}',
      });
      await employer.updateCompany({'industry': 'Software'});
      expect((await employer.company())['industry'], 'Software');
      await employer.requestCompanyVerification();
      expect((await employer.verification())['verificationStatus'], 'PENDING');

      final adminStore = MemoryStore();
      final adminClient = ApiClient(baseUrl: uri, tokenStore: adminStore);
      final adminSession = AuthSession(
        adminClient,
        AuthRepository(adminClient),
      );
      final adminAccount = await adminSession.login(
        env['CM_TEST_ADMIN_EMAIL']!,
        env['CM_TEST_PASSWORD']!,
      );
      expect(adminAccount.role, AccountRole.admin);
      await adminClient.request<void>(
        'admin/companies/${company['id']}/verify',
        method: 'POST',
        data: {'reason': 'Test approval'},
      );
      expect((await employer.verification())['verificationStatus'], 'VERIFIED');
      await employer.requestEmployerVerification();
      expect((await employer.getProfile())['verificationStatus'], 'PENDING');
      await adminClient.request<void>(
        'admin/employers/$employerId/verify',
        method: 'POST',
        data: {'reason': 'Test approval'},
      );
      expect((await employer.getProfile())['verificationStatus'], 'VERIFIED');
      await employerSession.logout();
      await adminSession.logout();
      expect(employerStore.value, isNull);
      expect(adminStore.value, isNull);
      employerSession.dispose();
      adminSession.dispose();
    },
    skip: configured
        ? false
        : 'Requires isolated PostgreSQL integration fixture',
  );
}
