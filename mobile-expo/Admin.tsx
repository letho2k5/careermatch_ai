import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import AdminMore, { AdminMorePage } from './AdminMore';
import AdminOverview from './AdminOverview';
import DemoRecovery from './DemoRecovery';
import type { DemoUserFlags } from './adminDemoUsers';
import Text from './theme/FigmaText';
import AdminModeration from './AdminModeration';
import { ApiError } from './api/client';
import { session } from './api/runtime';

export type AdminPage = 'admin-login' | 'admin-dashboard' | 'admin-companies' | 'admin-company-review' | 'admin-company-approve' | 'admin-company-reject' | 'admin-jobs' | 'admin-job-review' | 'admin-job-approve' | 'admin-job-reject' | AdminMorePage;
type Item = { id: string; title: string; detail: string; status: 'Chờ duyệt' | 'Đã duyệt demo' | 'Đã từ chối demo' };
const initialCompanies: Item[] = [{ id: 'c1', title: 'Công ty Công nghệ Sao Việt', detail: 'Công nghệ thông tin • MST mẫu: 0315892341', status: 'Chờ duyệt' }, { id: 'c2', title: 'ABC Digital Solutions', detail: 'Truyền thông & Tiếp thị số', status: 'Chờ duyệt' }, { id: 'c3', title: 'Tập đoàn Giáo dục First', detail: 'Tài chính công nghệ & Đào tạo', status: 'Chờ duyệt' }];
const initialJobs: Item[] = [{ id: 'j1', title: 'Thực tập sinh Backend (NodeJS/Go)', detail: 'Công ty Công nghệ Sao Việt • Hybrid', status: 'Chờ duyệt' }, { id: 'j2', title: 'Junior UI/UX Designer', detail: 'ABC Digital Solutions • Toàn thời gian', status: 'Chờ duyệt' }, { id: 'j3', title: 'Thực tập sinh Phân tích dữ liệu', detail: 'FinTech Việt Nam • Remote', status: 'Chờ duyệt' }];
function Button({ title, onPress, secondary = false, danger = false }: { title: string; onPress: () => void; secondary?: boolean; danger?: boolean }) { return <Pressable onPress={onPress} style={[s.button, secondary && s.secondary, danger && s.danger]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>; }
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function Header({ title, back, onNotifications }: { title: string; back: () => void; onNotifications?: () => void }) { return <View style={s.header}><Pressable onPress={back}><Text style={s.back}>‹</Text></Pressable><Image source={require('./assets/figma-icons/admin-logo.png')} style={{ width: 82, height: 28 }} contentFit="contain" /><View style={s.flex}><Text style={s.caption}>ADMIN CONSOLE</Text><Text style={s.headerTitle}>{title}</Text></View>{onNotifications ? <Pressable accessibilityRole="button" accessibilityLabel="Thông báo quản trị" onPress={onNotifications}><Text style={s.icon}>◉</Text></Pressable> : <Text style={s.icon}>◉</Text>}</View>; }

export default function Admin({ page, navigate, onExit }: { page: AdminPage; navigate: (page: AdminPage) => void; onExit: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [companies, setCompanies] = useState<Item[]>(initialCompanies);
  const [jobs, setJobs] = useState<Item[]>(initialJobs);
  const [demoUserFlags, setDemoUserFlags] = useState<Record<string, DemoUserFlags>>({});
  const [demoReportStates, setDemoReportStates] = useState<Record<string, string>>({});
  const [readNotifications, setReadNotifications] = useState<string[]>([]);
  const [demoSettings, setDemoSettings] = useState<string[]>([]);
  const [id, setId] = useState('');
  const [query, setQuery] = useState('');
  const [queueStatus, setQueueStatus] = useState<Item['status'] | 'Tất cả'>('Tất cả');
  const [checked, setChecked] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const isCompany = page.startsWith('admin-compan') || page === 'admin-companies';
  const item = (isCompany ? companies : jobs).find(v => v.id === id);
  const queue: AdminPage = isCompany ? 'admin-companies' : 'admin-jobs';
  const review: AdminPage = isCompany ? 'admin-company-review' : 'admin-job-review';
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{body}</ScrollView>{['admin-dashboard', 'admin-companies', 'admin-jobs'].includes(page) && nav}</KeyboardAvoidingView></SafeAreaView>;
  const open = (next: AdminPage, itemId?: string) => { if (itemId) setId(itemId); setChecked(false); setReason(''); setNote(''); navigate(next); };
  const nav = <View style={s.nav}><Pressable onPress={() => navigate('admin-dashboard')}><Text style={s.link}>Tổng quan</Text></Pressable><Pressable onPress={() => navigate('admin-companies')}><Text style={s.link}>Duyệt</Text></Pressable><Pressable onPress={() => navigate('admin-users')}><Text style={s.link}>Người dùng</Text></Pressable><Pressable onPress={() => navigate('admin-reports')}><Text style={s.link}>Báo cáo</Text></Pressable><Pressable onPress={() => navigate('admin-settings')}><Text style={s.link}>Cài đặt</Text></Pressable></View>;
  const apply = (status: Item['status']) => { if (!item) { Alert.alert('Không tìm thấy', 'Bản ghi mẫu không tồn tại.'); return; } if (status === 'Đã duyệt demo' && !checked) { Alert.alert('Xác nhận kiểm tra', 'Vui lòng xác nhận đã kiểm tra thông tin mẫu.'); return; } if (status === 'Đã từ chối demo' && (!reason || !note.trim())) { Alert.alert('Thiếu thông tin', 'Chọn lý do và nhập ghi chú.'); return; } const setter = isCompany ? setCompanies : setJobs; setter(old => old.map(v => v.id === item.id ? { ...v, status } : v)); Alert.alert('Cập nhật demo', 'Trạng thái chỉ thay đổi trong phiên này; không duyệt hồ sơ thật hoặc gửi email.'); navigate(queue); };
  const demoNotice = <Text style={s.note}>Dữ liệu minh họa lưu trong phiên. Chưa kết nối backend hoặc thực hiện kiểm duyệt thật.</Text>;
  const loginAdmin = async () => {
    try {
      const auth = await session.login(email, password, remember);
      if (auth.user.role !== 'ADMIN') { await session.logout(); Alert.alert('Sai vai trò', 'Tài khoản hiện tại không có quyền Admin.'); return; }
      setPassword(''); navigate('admin-dashboard');
    } catch (error) {
      Alert.alert('Không thể đăng nhập Admin', error instanceof ApiError ? error.message : 'Kiểm tra email, mật khẩu và kết nối Backend.');
    }
  };
  const moderationPages: AdminPage[] = ['admin-dashboard', 'admin-companies', 'admin-company-review', 'admin-company-approve', 'admin-company-reject', 'admin-jobs', 'admin-job-review', 'admin-job-approve', 'admin-job-reject'];
  if (moderationPages.includes(page)) return <AdminModeration page={page as Extract<AdminPage, 'admin-dashboard' | 'admin-companies' | 'admin-company-review' | 'admin-company-approve' | 'admin-company-reject' | 'admin-jobs' | 'admin-job-review' | 'admin-job-approve' | 'admin-job-reject'>} navigate={navigate} onExit={onExit} />;
  const renderItem = (v: Item, kind: 'company' | 'job') => <Card key={v.id}>
    <View style={s.row}><View style={s.avatar}><Text style={s.avatarText}>{v.title.slice(0, 2).toUpperCase()}</Text></View><View style={s.flex}><Text style={s.cardTitle}>{v.title}</Text><Text style={s.muted}>{v.detail}</Text></View><Text style={s.badge}>{v.status}</Text></View>
    <View style={{ backgroundColor: '#f0f2f4', borderRadius: 8, padding: 12 }}><Text style={s.caption}>{kind === 'company' ? 'THÔNG TIN DOANH NGHIỆP MẪU' : 'THÔNG TIN VIỆC LÀM MẪU'}</Text><Text style={s.body}>{v.detail}</Text></View>
    <View style={s.row}><Text style={s.muted}>Chỉ trong phiên demo</Text><Pressable onPress={() => open(kind === 'company' ? 'admin-company-review' : 'admin-job-review', v.id)} style={{ backgroundColor: '#0051d5', paddingHorizontal: 22, paddingVertical: 13, borderRadius: 8 }}><Text style={s.buttonText}>{kind === 'company' ? 'Xem xét' : 'Xem tin'}  →</Text></Pressable></View>
  </Card>;

  if (page === 'admin-users' || page === 'admin-user-detail' || page === 'admin-reports' || page === 'admin-report-detail' || page === 'admin-skills' || page === 'admin-notifications' || page === 'admin-settings' || page === 'admin-empty' || page === 'admin-error' || page === 'admin-success') return <AdminMore page={page} navigate={navigate} userFlags={demoUserFlags} setUserFlags={setDemoUserFlags} reportStates={demoReportStates} setReportStates={setDemoReportStates} read={readNotifications} setRead={setReadNotifications} settings={demoSettings} setSettings={setDemoSettings} />;

  if (page === 'admin-login') return shell(<>
    <Pressable accessibilityRole="button" onPress={onExit}><Text style={s.link}>‹ Quay lại</Text></Pressable>
    <View style={login.brandBlock}>
      <Image source={require('./assets/figma-icons/admin-logo.png')} style={login.logo} contentFit="contain" />
      <View style={login.sdgBadge}><Image source={require('./assets/figma-icons/admin-sdg.svg')} style={{ width: 9.333, height: 11.667 }} contentFit="contain" /><Text style={login.sdgText}>SDG 8 · CỔNG ĐIỀU HÀNH QUẢN TRỊ</Text></View>
      <Text style={login.heading}>Đăng nhập quản trị</Text>
      <Text style={login.subtitle}>Quản lý và kiểm duyệt hệ thống CareerMatch AI</Text>
    </View>
    <View style={login.card}>
      <View style={login.accent} />
      <View style={login.formField}>
        <View style={s.row}><Text style={login.label}>Email công vụ</Text><Text style={login.hint}>Bắt buộc</Text></View>
        <View style={login.inputRow}><Image source={require('./assets/figma-icons/admin-email.svg')} style={{ width: 16.667, height: 13.333 }} contentFit="contain" /><TextInput accessibilityLabel="Email công vụ" style={login.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="admin@example.com" /></View>
      </View>
      <View style={login.formField}>
        <View style={s.row}><Text style={login.label}>Mật khẩu</Text></View>
        <View style={login.inputRow}><Image source={require('./assets/figma-icons/admin-lock.svg')} style={{ width: 13.333, height: 17.5 }} contentFit="contain" /><TextInput accessibilityLabel="Mật khẩu" style={login.input} value={password} onChangeText={setPassword} placeholder="Mật khẩu" secureTextEntry /></View>
      </View>
      <View style={s.row}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember(!remember)} style={login.remember}><View style={[login.checkbox, remember && login.checked]} /> <Text style={s.body}>Ghi nhớ đăng nhập</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setRecoveryOpen(true)}><Text style={s.link}>Quên mật khẩu?</Text></Pressable></View>
      <Button title="Admin sign in" onPress={() => { void loginAdmin(); }} />
      <View style={login.info}><Text style={s.note}>Admin access is verified by CareerMatch Web.</Text></View>
      <DemoRecovery visible={recoveryOpen} onClose={() => setRecoveryOpen(false)} />
    </View>
  </>);
  if (page === 'admin-dashboard') return shell(<><Header title="Tổng Quan" back={onExit} onNotifications={() => navigate('admin-notifications')} /><AdminOverview pendingCompanies={companies.filter(v => v.status === 'Chờ duyệt').length} pendingJobs={jobs.filter(v => v.status === 'Chờ duyệt').length} onCompanies={() => navigate('admin-companies')} onJobs={() => navigate('admin-jobs')} /></>);
  if (page === 'admin-companies' || page === 'admin-jobs') { const companyQueue = page === 'admin-companies'; const items = companyQueue ? companies : jobs; const filtered = items.filter(v => (queueStatus === 'Tất cả' || v.status === queueStatus) && (v.title + ' ' + v.detail).toLowerCase().includes(query.trim().toLowerCase())); return shell(<><Header title="Duyệt" back={() => navigate('admin-dashboard')} /><View style={s.row}><Text style={s.headingSmall}>{companyQueue ? 'Doanh nghiệp chờ duyệt' : 'Tin tuyển dụng chờ duyệt'}</Text><Text style={s.badge}>{items.filter(v => v.status === 'Chờ duyệt').length} mẫu</Text></View><TextInput style={s.input} value={query} onChangeText={setQuery} placeholder={companyQueue ? 'Tìm doanh nghiệp...' : 'Tìm vị trí hoặc công ty...'} /><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{(['Tất cả', 'Chờ duyệt', 'Đã duyệt demo', 'Đã từ chối demo'] as const).map(status => <Pressable key={status} onPress={() => setQueueStatus(status)} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: queueStatus === status ? '#0051d5' : '#fff' }}><Text style={{ color: queueStatus === status ? '#fff' : '#434654', fontSize: 11 }}>{status}</Text></Pressable>)}</ScrollView><Pressable onPress={() => { setQuery(''); setQueueStatus('Tất cả'); navigate(companyQueue ? 'admin-jobs' : 'admin-companies'); }}><Text style={s.link}>{companyQueue ? 'Xem tin tuyển dụng' : 'Xem doanh nghiệp'}</Text></Pressable>{filtered.map(v => renderItem(v, companyQueue ? 'company' : 'job'))}{filtered.length === 0 && <Card><Text style={s.body}>Không tìm thấy dữ liệu mẫu phù hợp.</Text></Card>}{demoNotice}</>); }
  if (page === 'admin-job-review') return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(queue)} />{item ? <>
    <View style={s.row}><Text style={s.caption}>MÃ ĐỊNH DANH: {item.id.toUpperCase()}</Text><Text style={s.badge}>{item.status}</Text></View>
    <Card><Text style={s.headingSmall}>{item.title}</Text><Text style={s.link}>{item.detail}</Text><Text style={s.muted}>Hạn nộp hồ sơ: Chưa có dữ liệu</Text></Card>
    <Card><Text style={s.cardTitle}>▣ Thông tin tổng quan</Text><View style={jobReview.grid}>{['Mức lương', 'Hình thức', 'Địa điểm', 'Kinh nghiệm'].map(label => <View key={label} style={jobReview.metric}><Text style={s.caption}>{label}</Text><Text style={s.body}>Chưa có dữ liệu</Text></View>)}</View></Card>
    <Card><Text style={s.cardTitle}>▤ Mô tả công việc</Text><Text style={s.body}>Chưa có mô tả công việc được kết nối.</Text><Text style={s.caption}>YÊU CẦU KỸ NĂNG</Text><Text style={s.muted}>Chưa có dữ liệu kỹ năng.</Text><Text style={s.caption}>QUYỀN LỢI & ĐÃI NGỘ</Text><View style={jobReview.inset}><Text style={s.body}>Chưa có thông tin quyền lợi.</Text></View></Card>
    <Card><View style={s.row}><Text style={s.cardTitle}>♧ Đối soát tiêu chí SDG 8</Text><Text style={s.badge}>Chưa xác minh</Text></View><Text style={s.body}>Tiêu chí tham khảo; chưa có dữ liệu để xác thực.</Text>{['Mức lương rõ ràng & không thu phí', 'Môi trường an toàn & tôn trọng', 'Mô tả thực tế, không lừa đảo'].map(label => <View key={label} style={jobReview.inset}><Text style={s.cardTitle}>{label}</Text><Text style={s.muted}>Chưa được đối soát</Text></View>)}</Card>
    <Card><Text style={s.cardTitle}>Ghi chú kiểm duyệt viên</Text><Text style={s.body}>Ghi chú chỉ được giữ tạm trong phiên demo.</Text><TextInput accessibilityLabel="Ghi chú kiểm duyệt viên" value={note} onChangeText={setNote} multiline style={[s.input, s.multiline]} placeholder="Nhập nhận xét nội bộ..." /></Card>
    <View style={jobReview.actions}><View style={s.flex}><Button title="✕ Từ chối" onPress={() => open('admin-job-reject')} secondary /></View><View style={s.flex}><Button title="✓ Phê duyệt" onPress={() => open('admin-job-approve')} /></View></View>
  </> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
  if (page === 'admin-job-approve') return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(review)} />{item ? <>
    <View style={jobReview.approvalHero}><Text style={s.shield}>✓</Text><Text style={s.greenBadge}>♧ SDG 8 • Việc làm bền vững</Text><Text style={jobReview.heroTitle}>Xác nhận phê duyệt xuất bản</Text><Text style={jobReview.heroBody}>Kiểm tra thông tin tin tuyển dụng trước khi mô phỏng phê duyệt.</Text></View>
    <Card><View style={s.row}><Text style={s.caption}>▤ Thông tin tóm tắt vị trí</Text><Text style={s.badge}>Mã: {item.id.toUpperCase()}</Text></View><Text style={s.headingSmall}>{item.title}</Text><Text style={s.body}>{item.detail}</Text><View style={jobReview.grid}>{['Mức trợ cấp / lương', 'Chỉ tiêu tuyển dụng'].map(label => <View key={label} style={jobReview.metric}><Text style={s.caption}>{label}</Text><Text style={s.body}>Chưa có dữ liệu</Text></View>)}</View></Card>
    <Card><Text style={s.cardTitle}>☷ Đối soát tiêu chuẩn phát hành</Text>{['Mô tả công việc chuẩn mực', 'Lương thưởng minh bạch & Tiêu chuẩn lao động', 'Năng lực thực tế & Hướng dẫn kèm cặp'].map(label => <View key={label} style={jobReview.inset}><Text style={s.body}>{label}</Text><Text style={s.muted}>Chưa có dữ liệu để xác minh.</Text></View>)}<Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={() => setChecked(!checked)} style={jobReview.inset}><Text style={s.body}>{checked ? '☑' : '☐'} Tôi đã kiểm tra thông tin mẫu.</Text></Pressable></Card>
    <View style={s.info}><Text style={s.cardTitle}>Hiệu ứng lan tỏa AI Matching</Text><Text style={s.body}>Đây là giao diện minh họa; không xuất bản tin hoặc chạy AI Matching.</Text></View><Button title="✓ Xác nhận phê duyệt demo" onPress={() => apply('Đã duyệt demo')} /><Button title="Quay lại chỉnh sửa" onPress={() => navigate(review)} secondary />
  </> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
  if (page === 'admin-company-review') return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(queue)} />{item ? <>
    <View style={s.row}><Text style={s.caption}>HỒ SƠ THẨM ĐỊNH • DỮ LIỆU MẪU</Text><Text style={s.badge}>{item.id.toUpperCase()}</Text></View>
    <Card><View style={s.row}><View style={s.avatar}><Text style={s.avatarText}>{item.title.slice(0, 2)}</Text></View><View style={s.flex}><Text style={s.badge}>{item.status}</Text><Text style={s.headingSmall}>{item.title}</Text><Text style={s.muted}>{item.detail}</Text></View></View><View style={jobReview.inset}><Text style={s.body}>Thông tin đối chiếu chưa được xác minh.</Text></View></Card>
    <Card><Text style={s.cardTitle}>▣ Thông tin pháp lý</Text><View style={jobReview.inset}><Text style={s.caption}>THÔNG TIN MẪU</Text><Text style={s.body}>{item.detail}</Text></View><View style={jobReview.inset}><Text style={s.body}>Địa chỉ, website và người đại diện chưa có dữ liệu thực tế.</Text></View></Card>
    <Card><Text style={s.cardTitle}>▤ Giấy tờ đính kèm</Text><View style={jobReview.inset}><Text style={s.body}>Chưa có giấy tờ được kết nối.</Text></View></Card>
    <Card><Text style={s.cardTitle}>☑ Danh mục kiểm tra</Text>{['Mã số thuế và tên đăng ký kinh doanh', 'Giấy tờ pháp lý còn hiệu lực', 'Địa chỉ văn phòng hoạt động'].map(label => <View key={label} style={jobReview.inset}><Text style={s.body}>○  {label}</Text><Text style={s.muted}>Chưa xác minh</Text></View>)}</Card>
    <Card><Text style={s.cardTitle}>Ghi chú của kiểm duyệt viên</Text><Text style={s.body}>Chưa có ghi chú được lưu.</Text></Card>
    <View style={jobReview.actions}><View style={s.flex}><Button title="✕ Từ chối" onPress={() => open('admin-company-reject')} secondary /></View><View style={s.flex}><Button title="✓ Phê duyệt" onPress={() => open('admin-company-approve')} /></View></View>
  </> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
  if (page === 'admin-company-approve') return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(review)} />{item ? <>
    <View style={jobReview.approvalHero}><Text style={s.shield}>✓</Text><Text style={s.greenBadge}>♧ SDG 8 • Việc làm bền vững</Text><Text style={s.heading}>Phê duyệt doanh nghiệp</Text><Text style={jobReview.heroBody}>Kiểm tra hồ sơ trước khi mô phỏng phê duyệt trong phiên.</Text></View>
    <Card><View style={s.row}><View style={s.avatar}><Text style={s.avatarText}>{item.title.slice(0, 2)}</Text></View><View style={s.flex}><Text style={s.caption}>HỒ SƠ MẪU {item.id.toUpperCase()}</Text><Text style={s.cardTitle}>{item.title}</Text></View></View><View style={jobReview.inset}><Text style={s.body}>{item.detail}</Text></View><View style={jobReview.inset}><Text style={s.body}>Tình trạng xác minh: Chưa xác minh</Text></View></Card>
    <View style={s.info}><Text style={s.cardTitle}>Lưu ý sau phê duyệt</Text><Text style={s.body}>Chỉ cập nhật trạng thái minh họa, không cấp quyền hoặc xác minh pháp lý thật.</Text></View>
    <Card><Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={() => setChecked(!checked)}><Text style={s.body}>{checked ? '☑' : '☐'} Tôi đã kiểm tra thông tin mẫu.</Text></Pressable></Card><Button title="✓ Xác nhận phê duyệt demo" onPress={() => apply('Đã duyệt demo')} /><Button title="Quay lại" onPress={() => navigate(review)} secondary />
  </> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
  if (page === 'admin-job-reject') return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(review)} />{item ? <><Card><Text style={jobReview.rejectTag}>CẦN RÀ SOÁT LẠI</Text><Text style={s.headingSmall}>{item.title}</Text><Text style={s.body}>{item.detail}</Text></Card><View style={s.warning}><Text style={jobReview.warningTitle}>Tiêu chuẩn kiểm duyệt chưa đạt</Text><Text style={s.body}>Chọn lý do để mô phỏng yêu cầu điều chỉnh tin tuyển dụng.</Text></View><Card><View style={s.row}><Text style={s.cardTitle}>Lý do từ chối chính *</Text><Text style={s.muted}>Bắt buộc</Text></View>{['Thông tin công việc chưa đầy đủ', 'Mức lương không rõ ràng', 'Nội dung vi phạm chính sách SDG 8', 'Yêu cầu kinh nghiệm quá cao', 'Lý do khác'].map(v => <Pressable accessibilityRole="radio" accessibilityState={{checked:reason===v}} key={v} onPress={() => setReason(v)} style={reason===v ? s.reason : jobReview.reason}><Text style={s.body}>{reason === v ? '◉' : '○'}  {v}</Text></Pressable>)}</Card><Card><View style={s.row}><Text style={s.cardTitle}>Góp ý chi tiết cho nhà tuyển dụng *</Text><Text style={s.muted}>{note.length}/500</Text></View><Text style={s.body}>Ghi chú chỉ được sử dụng trong thao tác demo.</Text><TextInput accessibilityLabel="Góp ý chi tiết" value={note} onChangeText={setNote} multiline style={[s.input, s.multiline]} placeholder="Nhập góp ý..." maxLength={500} /></Card><View style={jobReview.inset}><Text style={s.body}>Không gửi email thông báo trong phiên demo.</Text></View><Button title="⊗ Xác nhận từ chối demo" onPress={() => apply('Đã từ chối demo')} danger /><Button title="Hủy bỏ" onPress={() => navigate(review)} secondary /></> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
  return shell(<><Header title="Chi tiết hồ sơ" back={() => navigate(review)} />{item ? <>
    <Card><View style={s.row}><View style={s.avatar}><Text style={s.avatarText}>{item.title.slice(0, 2)}</Text></View><View style={s.flex}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.detail}</Text><Text style={s.badge}>{item.status}</Text></View></View></Card>
    <View style={jobReview.inset}><Text style={s.cardTitle}>ⓘ  Kiểm duyệt định danh đối tác</Text><Text style={s.body}>Chọn lý do và ghi chú để mô phỏng yêu cầu bổ sung hồ sơ.</Text></View>
    <Card><View style={s.row}><Text style={s.cardTitle}>Lý do từ chối *</Text><Text style={s.muted}>Bắt buộc chọn 1</Text></View>{['Thông tin không hợp lệ', 'Thiếu giấy phép hoặc tài liệu', 'Không thể xác minh mã số thuế', 'Vi phạm chính sách SDG 8', 'Lý do khác'].map(v => <Pressable accessibilityRole="radio" accessibilityState={{checked: reason === v}} key={v} onPress={() => setReason(v)} style={s.reason}><Text style={s.body}>{reason === v ? '◉' : '○'}  {v}</Text></Pressable>)}
      <View style={s.row}><Text style={s.label}>Ghi chú chi tiết *</Text><Text style={s.muted}>{note.length}/500</Text></View><TextInput accessibilityLabel="Ghi chú chi tiết" value={note} onChangeText={setNote} multiline style={[s.input, s.multiline]} placeholder="Nhập ghi chú..." maxLength={500} /><Text style={s.muted}>Không gửi email cho doanh nghiệp trong phiên demo.</Text>
    </Card><View style={jobReview.inset}><Text style={s.muted}>Thông tin chỉ được giữ tạm trong phiên này.</Text></View><Button title="⊗ Xác nhận từ chối demo" onPress={() => apply('Đã từ chối demo')} danger /><Button title="Hủy thao tác" onPress={() => navigate(review)} secondary />
  </> : <Card><Text style={s.body}>Không tìm thấy bản ghi.</Text></Card>}{demoNotice}</>);
}
const jobReview = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48%', backgroundColor: '#f2f4f6', borderRadius: 8, padding: 10, gap: 5, minHeight: 68 },
  inset: { backgroundColor: '#f2f4f6', borderRadius: 8, padding: 10, gap: 4 },
  actions: { flexDirection: 'row', gap: 8 },
  approvalHero: { backgroundColor: '#fff', borderRadius: 12, alignItems: 'center', padding: 20, gap: 10 },
  heroTitle: { color: '#001c39', fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  heroBody: { color: '#434654', fontSize: 13, lineHeight: 19, textAlign: 'center' },
  rejectTag: { color: '#ba1a1a', backgroundColor: '#ffdad6', alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '700' },
  warningTitle: { color: '#ba1a1a', fontSize: 14, fontWeight: '700' },
  reason: { padding: 12 },
});
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f5f6fa' }, flex: { flex: 1 }, content: { padding: 16, gap: 12, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 8 }, back: { color: '#002549', fontSize: 30 }, brand: { color: 'white', backgroundColor: '#0051d5', overflow: 'hidden', padding: 7, borderRadius: 6, fontWeight: '700' }, headerTitle: { color: '#172331', fontSize: 16, fontWeight: '700' }, icon: { color: '#002549', fontSize: 20 }, center: { alignItems: 'center', gap: 10, paddingVertical: 12 }, logo: { color: '#002549', fontSize: 19, fontWeight: '800', marginBottom: 18 }, heading: { color: '#002549', fontWeight: '800', fontSize: 24, textAlign: 'center' }, headingSmall: { color: '#172331', fontWeight: '700', fontSize: 18, flexShrink: 1 }, caption: { fontSize: 10, color: '#546273', letterSpacing: .5 }, card: { backgroundColor: 'white', borderRadius: 12, padding: 16, gap: 10 }, cardTitle: { color: '#002549', fontSize: 15, fontWeight: '700' }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 }, muted: { color: '#69727d', fontSize: 11, lineHeight: 16 }, note: { color: '#69727d', fontSize: 11, lineHeight: 16 }, label: { color: '#202833', fontSize: 12, fontWeight: '600' }, input: { backgroundColor: '#edf0f3', borderRadius: 8, minHeight: 46, paddingHorizontal: 12, color: '#172536', fontSize: 13 }, multiline: { minHeight: 100, paddingTop: 10, textAlignVertical: 'top' }, row: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' }, avatar: { width: 40, height: 40, backgroundColor: '#dbe4ff', borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#002549', fontWeight: '800', fontSize: 18 }, badge: { backgroundColor: '#e4ebff', color: '#003c95', padding: 6, overflow: 'hidden', borderRadius: 15, fontSize: 10 }, greenBadge: { backgroundColor: '#a7f3bd', color: '#004826', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, overflow: 'hidden', fontSize: 11, fontWeight: '700' }, bluePill: { backgroundColor: '#0051d5', color: 'white', borderRadius: 20, padding: 10, overflow: 'hidden', fontSize: 11 }, button: { backgroundColor: '#0051d5', borderRadius: 8, minHeight: 46, justifyContent: 'center', alignItems: 'center', padding: 10 }, buttonText: { color: 'white', textAlign: 'center', fontSize: 13, fontWeight: '700' }, secondary: { backgroundColor: '#e9edf1' }, secondaryText: { color: '#263649' }, danger: { backgroundColor: '#192126' }, link: { color: '#0051d5', fontSize: 12, fontWeight: '700' }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, metric: { width: '48%', backgroundColor: 'white', borderRadius: 12, padding: 14, gap: 6 }, metricValue: { color: '#002549', fontWeight: '800', fontSize: 23 }, nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, minHeight: 60, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e9edf2' }, shield: { backgroundColor: '#a7f3bd', color: '#00502e', fontSize: 30, padding: 22, borderRadius: 50, overflow: 'hidden' }, info: { backgroundColor: '#e1ecff', borderRadius: 10, padding: 16 }, warning: { backgroundColor: '#ffeded', borderRadius: 10, padding: 16, gap: 6 }, reason: { backgroundColor: '#f0f2f4', borderRadius: 8, padding: 12 } });

const login = StyleSheet.create({
  brandBlock: { alignItems: 'center', paddingTop: 8, paddingBottom: 16, gap: 6 },
  logo: { width: 160, height: 48, marginBottom: 10 },
  sdgBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#abf3bf', borderRadius: 30, paddingVertical: 4, paddingHorizontal: 10 },
  sdgText: { color: '#00210e', fontSize: 11, fontWeight: '600', letterSpacing: .55 },
  heading: { color: '#001c39', fontSize: 24, lineHeight: 30, fontWeight: '700', textAlign: 'center', letterSpacing: -.6 },
  subtitle: { color: '#434654', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, paddingTop: 20, gap: 16, overflow: 'hidden' },
  accent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: '#0051d5' },
  formField: { gap: 6 },
  label: { color: '#191c1e', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  hint: { color: '#737686', fontSize: 11, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f2f4f6', height: 44, borderRadius: 8, paddingHorizontal: 14 },
  input: { flex: 1, color: '#191c1e', fontSize: 14, fontFamily: 'RobotoFlex', paddingVertical: 0 },
  remember: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkbox: { width: 16, height: 16, borderWidth: 1, borderColor: '#737686', borderRadius: 3 },
  checked: { backgroundColor: '#0051d5', borderColor: '#0051d5' },
  info: { backgroundColor: '#f2f4f6', borderRadius: 8, padding: 12 },
});
