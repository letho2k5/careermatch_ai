import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Image as ExpoImage } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import Onboarding, { OnboardingPage } from './Onboarding';
import Auth, { AuthPage } from './Auth';
import Student, { StudentPage } from './Student';
import Employer, { EmployerPage } from './Employer';
import Admin, { AdminPage } from './Admin';
import { figmaCanvas, figmaColors } from './theme/figmaTokens';
import { welcomeIcons } from './theme/welcomeIcons';
import Text from './theme/FigmaText';
import { authApi, session } from './api/runtime';
import { parseEmailAuthLink } from './api/authDeepLink';
import { registerAndRequestVerification } from './api/auth';

const colors = { background: figmaCanvas, navy: figmaColors.primary, blue: figmaColors.secondary, text: figmaColors.onSurfaceVariant, muted: figmaColors.outline };

function Splash() {
  return <SafeAreaView style={styles.page}>
    <ScrollView contentContainerStyle={styles.splashScroll}>
    <View style={styles.splash}>
      <View style={styles.live}><Text style={styles.liveText}>● ACADEMIC UI PROTOTYPE</Text></View>
      <View style={styles.splashCenter}>
        <View style={styles.logo}><Image source={require('./assets/figma-logo.png')} style={styles.logoImage} /><View style={styles.logoSpark}><Text style={styles.logoSparkText}>✦</Text></View></View>
        <Text style={styles.title}>CareerMatch AI</Text>
        <Text style={styles.subtitle}>Cầu nối nghề nghiệp thông minh cho sinh viên</Text>
        <View style={styles.loading}><ActivityIndicator size="small" color={colors.blue} /><Text style={styles.loadingText}>Đang chuẩn bị hồ sơ...</Text></View>
      </View>
      <View style={styles.splashFooter}><Text style={styles.sdg}>▣  SDG 8: Decent Work & Economic Growth</Text><Text style={styles.version}>v2.0 • Academic UX/UI Prototype</Text></View>
    </View>
    </ScrollView>
  </SafeAreaView>;
}

const features = [
  { icon: welcomeIcons.match, width: 22, height: 21, color: '#d4e3ff', title: 'Khám phá cơ hội nghề nghiệp', description: 'Xem vị trí minh họa theo kỹ năng và mục tiêu đã nhập' },
  { icon: welcomeIcons.roadmap, width: 22, height: 17, color: '#dbe1ff', title: 'Lộ trình phát triển kỹ năng', description: 'Theo dõi các chặng mẫu và trạng thái bạn tự đánh dấu' },
  { icon: welcomeIcons.security, width: 16, height: 20, color: '#96f7b5', title: 'Minh bạch về dữ liệu demo', description: 'Dữ liệu hiện lưu trong phiên; chưa kết nối dịch vụ bên ngoài' },
];

function Welcome({ onStart, onLogin, onAdmin }: { onStart: () => void; onLogin: () => void; onAdmin: () => void }) {
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.welcome}>
    <View style={styles.top}><View style={styles.sdgSmall}><ExpoImage source={{ uri: welcomeIcons.sdg }} style={{ width: 10.652, height: 10.64 }} /><Text style={styles.sdgSmallText}>SDG 8: DECENT WORK</Text></View><View style={styles.language}><Text style={styles.selectedLanguage}>Tiếng Việt</Text><Text style={styles.languageText}>English</Text></View></View>
    <View style={styles.hero}><Image source={require('./assets/figma-welcome.png')} style={styles.heroImage} /><View style={styles.match}><ExpoImage source={{ uri: welcomeIcons['hero-spark'] }} style={{ width: 16.5, height: 16.5 }} /><Text style={styles.matchText}>Giao diện gợi ý việc làm <Text style={styles.muted}>• dữ liệu minh họa</Text></Text></View></View>
    <View style={styles.eyebrowRow}><ExpoImage source={{ uri: welcomeIcons.platform }} style={{ width: 13.333, height: 13.333 }} /><Text style={styles.eyebrow}>CAREERMATCH AI PLATFORM</Text></View>
    <Text style={styles.heading}>Định hình tương lai nghề nghiệp của bạn</Text>
    <View style={styles.callout}><View style={styles.calloutIcon}><ExpoImage source={{ uri: welcomeIcons.value }} style={{ width: 13.333, height: 16.667 }} /></View><View style={styles.flex}><Text style={styles.calloutLabel}>CAM KẾT GIÁ TRỊ</Text><Text style={styles.calloutText}>AI gợi ý – Minh bạch giải thích – Bạn toàn quyền quyết định</Text></View></View>
    <View style={styles.features}>{features.map(feature => <View key={feature.title} style={styles.card}><View style={[styles.featureIcon, { backgroundColor: feature.color }]}><ExpoImage source={{ uri: feature.icon }} style={{ width: feature.width, height: feature.height }} /></View><View style={styles.flex}><Text style={styles.featureTitle}>{feature.title}</Text><Text numberOfLines={1} style={styles.featureDescription}>{feature.description}</Text></View></View>)}</View>
    <Pressable style={styles.primary} onPress={onStart}><Text style={styles.primaryText}>Bắt đầu ngay</Text><ExpoImage source={{ uri: welcomeIcons.arrow }} style={{ width: 13.333, height: 13.333 }} /></Pressable>
    <Pressable style={styles.secondary} onPress={onLogin}><Text style={styles.secondaryText}>Tôi đã có tài khoản <Text style={styles.muted}>•</Text> <Text style={styles.link}>Đăng nhập</Text></Text></Pressable>
    <Pressable style={styles.secondary} onPress={onAdmin}><Text style={styles.link}>Khu vực quản trị demo</Text></Pressable>
    <Text style={styles.disclaimer}>Bản thử nghiệm học thuật · nội dung và dữ liệu minh họa</Text>
    <Pressable accessibilityRole="button" style={styles.adminLink} onPress={onAdmin}><Text style={styles.adminLinkText}>Mở khu vực quản trị demo</Text></Pressable>
  </ScrollView></SafeAreaView>;
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ RobotoFlex: require('./assets/fonts/RobotoFlex.ttf') });
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<'welcome' | OnboardingPage | AuthPage | StudentPage | EmployerPage | AdminPage>('welcome');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const handledAuthLinks = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    session.restore().then(result => {
      if (!active || !result) return;
      const target = result.user.role === 'ADMIN' ? 'admin-dashboard' : result.user.role === 'EMPLOYER' ? 'employer-dashboard' : 'student-home';
      setPage(current => current === 'welcome' ? target : current);
    }).catch(() => { /* Keep the welcome screen available if recovery fails. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    const handleUrl = (url: string) => {
      const link = parseEmailAuthLink(url);
      if (!link || handledAuthLinks.current.has(url)) return;
      if (link.action === 'reset') {
        setResetToken(link.token);
        setPage('reset');
        return;
      }
      handledAuthLinks.current.add(url);
      setPage('login');
      void authApi.verifyEmail(link.token).then(() => {
        if (active) Alert.alert('Email đã được xác minh', 'Bạn có thể đăng nhập bằng tài khoản của mình.');
      }).catch(() => {
        if (active) Alert.alert('Không thể xác minh email', 'Liên kết có thể đã hết hạn hoặc không hợp lệ. Hãy yêu cầu gửi lại liên kết và kiểm tra kết nối.');
      }).finally(() => {
        handledAuthLinks.current.delete(url);
      });
    };
    void Linking.getInitialURL().then(url => { if (active && url) handleUrl(url); }).catch(() => {});
    const subscription = Linking.addEventListener('url', event => handleUrl(event.url));
    return () => { active = false; subscription.remove(); };
  }, []);
  const login = async (email: string, password: string, remember: boolean) => {
    const result = await session.login(email, password, remember);
    setPage(result.user.role === 'ADMIN' ? 'admin-dashboard' : result.user.role === 'EMPLOYER' ? 'employer-dashboard' : 'student-home');
  };
  const registerStudent = async (fullName: string, email: string, password: string) => {
    return registerAndRequestVerification(authApi, { fullName, email, password, role: 'STUDENT' });
  };
  const resetPassword = async (token: string, newPassword: string) => {
    await authApi.resetPassword(token, newPassword);
    setResetToken(null);
    setPage('login');
  };
  const exitSession = async (target: 'welcome' | 'choose-role') => {
    try { if (session.current()) await session.logout(); }
    catch { Alert.alert('Không thể xác nhận đăng xuất', 'Phiên trên thiết bị đã được xóa, nhưng máy chủ có thể chưa thu hồi phiên.'); }
    setPage(target);
  };
  useEffect(() => { if (!fontsLoaded && !fontError) return; const timer = setTimeout(() => setReady(true), 2000); return () => clearTimeout(timer); }, [fontsLoaded, fontError]);
  const isOnboarding = page === 'onboarding-one' || page === 'onboarding-two' || page === 'choose-role';
  const isAdmin = page === 'admin-login' || page === 'admin-dashboard' || page === 'admin-companies' || page === 'admin-company-review' || page === 'admin-company-approve' || page === 'admin-company-reject' || page === 'admin-jobs' || page === 'admin-job-review' || page === 'admin-job-approve' || page === 'admin-job-reject' || page === 'admin-users' || page === 'admin-user-detail' || page === 'admin-reports' || page === 'admin-report-detail' || page === 'admin-skills' || page === 'admin-notifications' || page === 'admin-settings' || page === 'admin-empty' || page === 'admin-error' || page === 'admin-success';
  const isEmployer = page === 'employer-login' || page === 'employer-signup' || page === 'employer-email-verify' || page === 'employer-setup' || page === 'employer-company' || page === 'employer-verification' || page === 'employer-dashboard' || page === 'employer-jobs' || page === 'employer-create-one' || page === 'employer-create-two' || page === 'employer-job-preview' || page === 'employer-job-submit' || page === 'employer-job-pending' || page === 'employer-job-detail' || page === 'employer-job-edit' || page === 'employer-candidates' || page === 'employer-candidate-filters' || page === 'employer-candidate-detail' || page === 'employer-shortlist' || page === 'employer-interview-invite' || page === 'employer-interviews';
  const isStudent = page === 'student-home' || page === 'profile-one' || page === 'profile-two' || page === 'education' || page === 'skills' || page === 'experience' || page === 'cv-upload' || page === 'cv-progress' || page === 'cv-result' || page === 'cv-skills' || page === 'jobs-home' || page === 'jobs-search' || page === 'jobs-suggestions' || page === 'jobs-results' || page === 'jobs-filters' || page === 'jobs-sort' || page === 'job-detail' || page === 'company-detail' || page === 'jobs-recommended' || page === 'job-match' || page === 'compare-skills' || page === 'jobs-saved' || page === 'save-confirmation' || page === 'apply-step' || page === 'apply-cv' || page === 'apply-review' || page === 'apply-success' || page === 'applications' || page === 'application-detail' || page === 'application-timeline' || page === 'career-home' || page === 'career-skills' || page === 'career-gap' || page === 'career-missing' || page === 'career-priority' || page === 'career-resources' || page === 'career-resource' || page === 'career-goals' || page === 'career-goal-detail' || page === 'career-roadmap' || page === 'career-milestones' || page === 'career-milestone-detail' || page === 'career-progress' || page === 'assessment-intro' || page === 'assessment-question' || page === 'assessment-result' || page === 'career-interview' || page === 'interview-question' || page === 'interview-feedback' || page === 'career-privacy';
  if (!fontsLoaded && !fontError) return null;
  return <><StatusBar style="dark" />{!ready ? <Splash /> : page === 'welcome' ? <Welcome onStart={() => setPage('onboarding-one')} onLogin={() => setPage('login')} onAdmin={() => setPage('admin-login')} /> : isOnboarding ? <Onboarding page={page} navigate={setPage} onStudent={() => setPage('signup')} onEmployer={() => setPage('employer-login')} onAdmin={() => setPage('admin-login')} /> : isStudent ? <Student page={page} navigate={setPage} onExit={() => exitSession('welcome')} /> : isEmployer ? <Employer page={page as EmployerPage} navigate={setPage} onExit={() => exitSession('choose-role')} /> : isAdmin ? <Admin page={page} navigate={setPage} onExit={() => exitSession('welcome')} /> : <Auth page={page as AuthPage} navigate={setPage} onLogin={login} onRegister={registerStudent} onResendVerification={email => authApi.resendVerification(email)} onRequestPasswordReset={email => authApi.requestPasswordReset(email)} onResetPassword={resetPassword} resetToken={resetToken} onDemo={() => setPage('student-home')} />}</>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 },
  splashScroll: { flexGrow: 1 }, splash: { minHeight: 640, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 40 },
  live: { backgroundColor: '#eceef0', borderRadius: 100, paddingHorizontal: 12, paddingVertical: 6 }, liveText: { color: colors.text, fontSize: 11, letterSpacing: .55 },
  splashCenter: { alignItems: 'center', width: '100%', minHeight: 406.5, paddingTop: 57.5 }, logo: { height: 112, width: 112, borderRadius: 16, padding: 12, backgroundColor: '#fff', elevation: 5 }, logoImage: { width: '100%', height: '100%', borderRadius: 12 }, logoSpark: { position: 'absolute', right: -5, top: -5, width: 27, height: 27, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, logoSparkText: { color: colors.blue, fontSize: 16, fontWeight: '700' },
  title: { marginTop: 24, color: colors.navy, fontSize: 26, lineHeight: 34, fontWeight: '700', letterSpacing: -.65 }, subtitle: { marginTop: 4, maxWidth: 270, color: colors.text, textAlign: 'center', fontSize: 14, lineHeight: 23 }, loading: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }, loadingText: { color: colors.text, fontSize: 12 }, splashFooter: { minHeight: 127.5, justifyContent: 'flex-end', alignItems: 'center', gap: 12 }, sdg: { backgroundColor: '#b0fac6', color: '#00522c', borderRadius: 100, paddingVertical: 6, paddingHorizontal: 14, fontSize: 12, fontWeight: '600' }, version: { color: colors.muted, fontSize: 11, letterSpacing: .55 },
  welcome: { paddingHorizontal: 16, paddingBottom: 28 }, top: { height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sdgSmall: { backgroundColor: '#004423', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }, sdgSmallText: { color: '#57b77b', fontSize: 11, fontWeight: '600', letterSpacing: .55 }, language: { flexDirection: 'row', backgroundColor: '#e6e8ea', padding: 4, borderRadius: 30, alignItems: 'center' }, selectedLanguage: { backgroundColor: 'white', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: '600', color: colors.navy }, languageText: { paddingHorizontal: 8, fontSize: 11, color: colors.text },
  hero: { height: 208, marginTop: 8, borderRadius: 12, overflow: 'hidden' }, heroImage: { width: '100%', height: '100%' }, match: { position: 'absolute', bottom: 12, left: 12, backgroundColor: '#fffffff2', borderRadius: 30, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }, matchText: { color: colors.navy, fontWeight: '700', fontSize: 12 }, muted: { color: colors.muted }, eyebrowRow: { marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 4 }, eyebrow: { fontSize: 12, letterSpacing: .6, color: colors.blue, fontWeight: '600' }, heading: { marginTop: 5, fontSize: 26, lineHeight: 34, letterSpacing: -.65, color: colors.navy, fontWeight: '700' },
  callout: { marginTop: 12, backgroundColor: '#dbe1ff', borderRadius: 12, padding: 12, flexDirection: 'row', gap: 8 }, calloutIcon: { width: 32, height: 32, backgroundColor: '#fff', borderRadius: 8, justifyContent: 'center', alignItems: 'center' }, calloutLabel: { color: '#003ea8', fontSize: 11, fontWeight: '600' }, calloutText: { color: '#00174b', fontSize: 14, lineHeight: 19.25, fontWeight: '700' }, features: { marginTop: 16, gap: 8 }, card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, featureIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, iconText: { color: colors.blue, fontSize: 24, fontWeight: '700' }, featureTitle: { color: colors.navy, fontWeight: '700', fontSize: 14, lineHeight: 20 }, featureDescription: { color: colors.text, fontSize: 12, lineHeight: 16 },
  primary: { marginTop: 24, height: 48, borderRadius: 12, backgroundColor: '#153b65', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 }, primaryText: { color: 'white', fontWeight: '700', fontSize: 14 }, secondary: { marginTop: 12, height: 48, borderRadius: 12, backgroundColor: '#f2f4f6', justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: colors.navy, fontSize: 14, fontWeight: '600' }, link: { color: colors.blue, fontWeight: '700' }, disclaimer: { marginTop: 16, color: colors.muted, textAlign: 'center', fontSize: 12, lineHeight: 16 }, adminLink: { alignSelf: 'center', minHeight: 36, justifyContent: 'center', paddingHorizontal: 12 }, adminLinkText: { color: colors.muted, fontSize: 11, textDecorationLine: 'underline' },
});
