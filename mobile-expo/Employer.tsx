import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import EmployerJobs, { EmployerJobDraft, EmployerJobPage, emptyEmployerJob } from './EmployerJobs';
import EmployerCandidates, { CandidatePage, Interview } from './EmployerCandidates';

export type EmployerPage = 'employer-login' | 'employer-signup' | 'employer-setup' | 'employer-company' | 'employer-verification' | 'employer-dashboard' | EmployerJobPage | CandidatePage;
type Props = { page: EmployerPage; navigate: (page: EmployerPage) => void; onExit: () => void };
const unavailable = () => Alert.alert('Chưa hỗ trợ', 'Chức năng này chưa được kết nối trong phiên bản React Native.');

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable onPress={onPress} style={[s.button, secondary && s.secondary]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>;
}
function Field({ label, value, onChangeText, placeholder, secure = false, multiline = false }: { label: string; value: string; onChangeText: (v: string) => void; placeholder: string; secure?: boolean; multiline?: boolean }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9098a3" secureTextEntry={secure} multiline={multiline} style={[s.input, multiline && s.multiline]} autoCapitalize="none" /></View>;
}
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function Header({ title, back }: { title: string; back: () => void }) { return <View style={s.header}><Pressable onPress={back}><Text style={s.back}>‹</Text></Pressable><Text style={s.headerTitle}>{title}</Text><Text style={s.headerIcon}>◉</Text></View>; }
function Note() { return <Text style={s.note}>Bản minh họa cục bộ • Chưa kết nối xác thực hoặc dữ liệu doanh nghiệp.</Text>; }

export default function Employer({ page, navigate, onExit }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [size, setSize] = useState('');
  const [company, setCompany] = useState('');
  const [tax, setTax] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [remember, setRemember] = useState(false);
  const [sectors, setSectors] = useState<string[]>([]);
  const [jobDraft, setJobDraft] = useState<EmployerJobDraft>({ ...emptyEmployerJob });
  const [savedJob, setSavedJob] = useState<EmployerJobDraft | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const checkEmail = () => /^\S+@\S+\.\S+$/.test(email.trim());
  const signup = () => {
    if (!name.trim() || !checkEmail() || !phone.trim() || !company.trim() || !tax.trim() || password.length < 8 || password !== confirm || !agreed) {
      Alert.alert('Kiểm tra thông tin', 'Vui lòng điền đầy đủ thông tin hợp lệ, mật khẩu từ 8 ký tự, xác nhận mật khẩu và cam kết.'); return;
    }
    setPassword(''); setConfirm(''); navigate('employer-setup');
  };
  const login = () => {
    if (!checkEmail() || !password) { Alert.alert('Kiểm tra thông tin', 'Nhập email hợp lệ và mật khẩu để xem luồng demo.'); return; }
    setPassword(''); navigate('employer-dashboard');
  };
  const saveSetup = () => {
    if (!company.trim() || !address.trim()) { Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên và địa chỉ doanh nghiệp.'); return; }
    navigate('employer-verification');
  };
  const toggleSector = (item: string) => setSectors(old => old.includes(item) ? old.filter(v => v !== item) : old.length < 5 ? [...old, item] : old);
  const companyName = company.trim() || 'Doanh nghiệp demo';
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{body}</ScrollView></KeyboardAvoidingView></SafeAreaView>;

  if (page === 'employer-jobs' || page === 'employer-create-one' || page === 'employer-create-two' || page === 'employer-job-preview' || page === 'employer-job-submit' || page === 'employer-job-pending' || page === 'employer-job-detail' || page === 'employer-job-edit') return <EmployerJobs page={page} navigate={navigate} draft={jobDraft} setDraft={setJobDraft} savedDraft={savedJob} saveDraft={() => setSavedJob({ ...jobDraft })} />;
  if (page === 'employer-candidates' || page === 'employer-candidate-filters' || page === 'employer-candidate-detail' || page === 'employer-shortlist' || page === 'employer-interview-invite' || page === 'employer-interviews') return <EmployerCandidates page={page} navigate={navigate} selectedId={selectedCandidate} select={setSelectedCandidate} shortlist={shortlist} toggleShortlist={id => setShortlist(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id])} interviews={interviews} addInterview={item => setInterviews(old => [...old, item])} />;

  if (page === 'employer-login') return shell(<>
    <Pressable onPress={onExit}><Text style={s.backLink}>‹  Quay lại chọn vai trò</Text></Pressable>
    <View style={s.brand}><Text style={s.badge}>◈ Cổng kết nối Doanh nghiệp              SDG 8</Text><View style={s.brandRow}><Text style={s.brandIcon}>▣</Text><View style={s.flex}><Text style={s.caption}>CAREERMATCH AI FOR RECRUITERS</Text><Text style={s.brandTitle}>Hệ sinh thái Tuyển dụng 4.0</Text></View></View></View>
    <Text style={s.heading}>Chào mừng trở lại!</Text><Text style={s.lead}>Đăng nhập vào Hệ thống Quản trị Tuyển dụng & Đánh giá Năng lực Sinh viên.</Text>
    <Card><Field label="Email doanh nghiệp (Work Email)" value={email} onChangeText={setEmail} placeholder="hr@doanhnghiep.vn" /><Field label="Mật khẩu tài khoản" value={password} onChangeText={setPassword} placeholder="••••••••••" secure /><View style={s.row}><Pressable onPress={() => setRemember(!remember)}><Text style={s.body}>{remember ? '☑' : '☐'}  Ghi nhớ đăng nhập</Text></Pressable><Pressable onPress={unavailable}><Text style={s.link}>Quên mật khẩu?</Text></Pressable></View><Button title="Đăng nhập vào Cổng Tuyển dụng  →" onPress={login} /><Button title="Đăng nhập nhanh với Face ID / Touch ID" onPress={unavailable} secondary /></Card>
    <Text style={s.centerCaption}>HOẶC ĐĂNG NHẬP ENTERPRISE</Text><View style={s.row}><View style={s.half}><Button title="Google Workspace" onPress={unavailable} secondary /></View><View style={s.half}><Button title="Microsoft Azure" onPress={unavailable} secondary /></View></View>
    <View style={s.green}><Text style={s.sectionTitle}>♧  NĂNG LỰC & MINH BẠCH</Text><Text style={s.body}>Đồng hành cùng việc làm bền vững theo mục tiêu SDG 8.</Text></View><Note /><Pressable onPress={() => navigate('employer-signup')}><Text style={s.centerCaption}>Doanh nghiệp mới tham gia?  <Text style={s.link}>Đăng ký tại đây →</Text></Text></Pressable>
  </>);
  if (page === 'employer-signup') return shell(<>
    <Header title="Đăng ký doanh nghiệp" back={() => navigate('employer-login')} /><View style={s.brand}><Text style={s.brandTitle}>▣  CareerMatch AI  <Text style={s.link}>Recruiter</Text></Text><Text style={s.caption}>Hệ sinh thái tuyển dụng nhân tài bền vững</Text><View style={s.green}><Text style={s.body}>Chuẩn hóa việc làm thỏa đáng & phát triển kinh tế (UN SDG 8)</Text></View></View>
    <Text style={s.heading}>Đăng ký Tài khoản Doanh nghiệp</Text><Text style={s.lead}>Kết nối trực tiếp với nguồn nhân lực trẻ tài năng, minh bạch năng lực thực chiến.</Text>
    <Card><Text style={s.sectionTitle}>♧  Thông tin đại diện nhân sự</Text><Field label="Họ và tên người đại diện *" value={name} onChangeText={setName} placeholder="VD: Nguyễn Mai Lan" /><Field label="Email doanh nghiệp *" value={email} onChangeText={setEmail} placeholder="lan.nguyen@congty.com" /><Field label="Số điện thoại liên hệ *" value={phone} onChangeText={setPhone} placeholder="0988 123 456" /></Card>
    <Card><Text style={s.sectionTitle}>▦  Pháp nhân doanh nghiệp</Text><Field label="Tên pháp nhân công ty *" value={company} onChangeText={setCompany} placeholder="VD: Công ty Cổ phần" /><Field label="Mã số thuế (MST) *" value={tax} onChangeText={setTax} placeholder="0101234567" /></Card>
    <Card><Text style={s.sectionTitle}>♙  Bảo mật tài khoản</Text><Field label="Mật khẩu *" value={password} onChangeText={setPassword} placeholder="Tối thiểu 8 ký tự" secure /><Field label="Nhập lại mật khẩu *" value={confirm} onChangeText={setConfirm} placeholder="Nhập lại mật khẩu" secure /></Card>
    <Pressable onPress={() => setAgreed(!agreed)} style={s.agree}><Text style={s.body}>{agreed ? '☑' : '☐'}  Tôi cam kết tuân thủ nguyên tắc tuyển dụng công bằng và tiêu chuẩn việc làm thỏa đáng.</Text></Pressable><Button title="Tạo tài khoản Doanh nghiệp  →" onPress={signup} /><Note /><Pressable onPress={() => navigate('employer-login')}><Text style={s.centerCaption}>Đã có tài khoản Nhà tuyển dụng?  <Text style={s.link}>Đăng nhập ngay</Text></Text></Pressable>
  </>);
  if (page === 'employer-setup') return shell(<>
    <Header title="Thiết lập tài khoản Nhà tuyển dụng" back={() => navigate('employer-signup')} /><Text style={s.link}>BƯỚC 1 TRÊN 3</Text><Text style={s.heading}>Hồ sơ Pháp nhân & Nhận diện</Text><View style={s.progress}><View style={s.progressFill} /></View><Text style={s.caption}>1. Hồ sơ cơ bản               2. Giấy phép & MST               3. Cam kết SDG 8</Text>
    <Card><Text style={s.sectionTitle}>Logo thương hiệu tuyển dụng *</Text><Text style={s.body}>PNG, SVG (tối đa 5 MB)</Text><Button title="Chọn logo" onPress={unavailable} secondary /></Card>
    <Card><Field label="Tên doanh nghiệp pháp nhân *" value={company} onChangeText={setCompany} placeholder="Tên công ty theo giấy đăng ký" /><Field label="Quy mô nhân sự toàn cầu" value={size} onChangeText={setSize} placeholder="Quy mô nhân sự" /></Card>
    <Card><Text style={s.sectionTitle}>Lĩnh vực hoạt động chuyên môn *</Text><Text style={s.caption}>Chọn tối đa 5 lĩnh vực</Text><View style={s.chips}>{['Công nghệ thông tin', 'Phần mềm & AI', 'Fintech', 'Cloud Services', 'An ninh mạng', 'Khoa học Dữ liệu'].map(x => <Pressable key={x} onPress={() => toggleSector(x)} style={[s.chip, sectors.includes(x) && s.chipSelected]}><Text style={[s.chipText, sectors.includes(x) && s.chipSelectedText]}>{sectors.includes(x) ? '✓ ' : '+ '}{x}</Text></Pressable>)}</View></Card>
    <Card><Field label="Địa chỉ trụ sở chính tại Việt Nam *" value={address} onChangeText={setAddress} placeholder="Địa chỉ doanh nghiệp" /></Card><Card><Text style={s.sectionTitle}>Kênh thông tin trực tuyến</Text><Field label="Website doanh nghiệp" value={website} onChangeText={setWebsite} placeholder="https://example.com" /></Card><Card><Field label="Văn hóa & Sứ mệnh doanh nghiệp" value={description} onChangeText={setDescription} placeholder="Giới thiệu về doanh nghiệp" multiline /></Card><Button title="Tiếp tục: Xem tình trạng thẩm định  →" onPress={saveSetup} /><Button title="Lưu nháp tiến trình" onPress={() => Alert.alert('Đã lưu tạm', 'Thông tin chỉ được giữ trong phiên hiện tại.')} secondary /><Note />
  </>);
  if (page === 'employer-verification') return shell(<>
    <Header title="Company Verification Status" back={() => navigate('employer-setup')} /><Card><Text style={s.badge}>●  MINH HỌA QUY TRÌNH THẨM ĐỊNH SDG 8</Text><Text style={s.headingSmall}>Hồ sơ thẩm định Doanh nghiệp</Text><Text style={s.lead}>Chưa có dữ liệu xác minh thực tế. Các bước bên dưới chỉ minh họa.</Text></Card><Card><Text style={s.sectionTitle}>Tiến trình thẩm định 4 giai đoạn</Text>{['Pháp nhân & Mã số thuế', 'Domain Email & Giấy ủy quyền', 'Cam kết SDG 8 & Đãi ngộ', "Kích hoạt đối tác"].map((v, i) => <View key={v} style={s.step}><Text style={s.stepNumber}>{i + 1}</Text><View style={s.flex}><Text style={s.sectionTitle}>{v}</Text><Text style={s.caption}>Chưa có trạng thái xác minh</Text></View></View>)}</Card><Card><Text style={s.sectionTitle}>Tài liệu đính kèm</Text><Text style={s.caption}>Chưa có tài liệu được tải lên.</Text></Card><Button title="Cập nhật bổ sung giấy tờ" onPress={unavailable} /><Button title="Quay về Bảng điều khiển" onPress={() => navigate('employer-dashboard')} secondary /><Note />
  </>);
  if (page === 'employer-company') return shell(<>
    <Header title="Company Profile" back={() => navigate('employer-dashboard')} /><View style={s.cover}><Text style={s.coverText}>{companyName.slice(0, 2).toUpperCase()}</Text></View><Card><Text style={s.headingSmall}>{companyName}</Text><Text style={s.body}>{address || 'Chưa có địa chỉ doanh nghiệp'}</Text><Text style={s.caption}>Hồ sơ minh họa • Chưa được xác minh</Text></Card><Card><Text style={s.sectionTitle}>Về chúng tôi</Text><Text style={s.body}>{description || 'Chưa có thông tin giới thiệu.'}</Text><Button title="Chỉnh sửa hồ sơ" onPress={() => navigate('employer-setup')} secondary /><Button title="Xem tình trạng thẩm định" onPress={() => navigate('employer-verification')} secondary /></Card><Card><Text style={s.sectionTitle}>Tiêu chuẩn Việc làm Thỏa đáng</Text><Text style={s.body}>Thông tin cam kết chưa được xác minh trong bản demo.</Text></Card><Button title="Tổng quan" onPress={() => navigate('employer-dashboard')} /><Note />
  </>);
  return shell(<>
    <Header title="Employer Dashboard" back={onExit} /><View style={s.tabs}><Text style={s.tabActive}>Tổng quan</Text><Pressable onPress={() => navigate('employer-jobs')}><Text style={s.caption}>Tin tuyển</Text></Pressable><Pressable onPress={() => navigate('employer-candidates')}><Text style={s.caption}>Ứng viên</Text></Pressable><Pressable onPress={() => navigate('employer-interviews')}><Text style={s.caption}>Phỏng vấn</Text></Pressable><Pressable onPress={() => navigate('employer-company')}><Text style={s.caption}>Công ty</Text></Pressable></View><Card><Text style={s.caption}>Chào buổi sáng • Talent Acquisition</Text><Text style={s.headingSmall}>Xin chào, {companyName}</Text><Pressable onPress={() => navigate('employer-verification')}><Text style={s.badge}>♧ Xem tình trạng thẩm định  ›</Text></Pressable></Card><View style={s.metrics}>{['Vị trí đang mở', 'Ứng viên mới nộp', 'Lịch phỏng vấn', 'Tốc độ phản hồi'].map(v => <View style={s.metric} key={v}><Text style={s.caption}>{v}</Text><Text style={s.metricValue}>—</Text><Text style={s.caption}>Chưa có dữ liệu</Text></View>)}</View><View style={s.row}><View style={s.half}><Button title="⊕ Đăng tin mới" onPress={() => navigate('employer-create-one')} /></View><View style={s.half}><Button title="Lọc ứng viên AI" onPress={() => navigate('employer-candidate-filters')} secondary /></View></View><Card><Text style={s.sectionTitle}>Ứng viên tiềm năng phù hợp</Text><Text style={s.body}>Chưa có dữ liệu ứng viên trong phiên demo.</Text></Card><Card><Text style={s.sectionTitle}>Tiến độ tuyển dụng theo chiến dịch</Text><Text style={s.body}>Chưa có chiến dịch tuyển dụng.</Text></Card><Note />
  </>);
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7f9fb' }, flex: { flex: 1 }, content: { padding: 16, paddingBottom: 36, gap: 12 }, header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 8 }, back: { fontSize: 32, color: '#002549' }, backLink: { color: '#0051d5', fontSize: 13 }, headerTitle: { color: '#002549', fontSize: 17, fontWeight: '700', flex: 1 }, headerIcon: { fontSize: 22, color: '#002549' },
  brand: { backgroundColor: '#eef1fa', padding: 16, borderRadius: 14, gap: 8 }, brandRow: { flexDirection: 'row', gap: 12, alignItems: 'center' }, brandIcon: { backgroundColor: '#002549', color: 'white', fontSize: 24, padding: 12, borderRadius: 12 }, brandTitle: { color: '#002549', fontSize: 16, fontWeight: '700' }, badge: { alignSelf: 'flex-start', overflow: 'hidden', backgroundColor: '#c1f8d2', color: '#004a29', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, fontSize: 11, fontWeight: '700' }, caption: { color: '#69727d', fontSize: 11, lineHeight: 16 }, heading: { color: '#002549', fontSize: 25, lineHeight: 30, fontWeight: '800', marginTop: 8 }, headingSmall: { color: '#002549', fontSize: 18, lineHeight: 24, fontWeight: '700', marginVertical: 6 }, lead: { color: '#434c58', fontSize: 14, lineHeight: 20 }, sectionTitle: { color: '#002549', fontSize: 14, fontWeight: '700', marginBottom: 5 }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 9 }, field: { gap: 6, marginTop: 5 }, label: { fontSize: 12, fontWeight: '600', color: '#252c35' }, input: { backgroundColor: '#f0f2f4', minHeight: 48, borderRadius: 8, paddingHorizontal: 12, color: '#15263a', fontSize: 14 }, multiline: { minHeight: 100, textAlignVertical: 'top', paddingTop: 12 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, half: { flex: 1 }, button: { minHeight: 48, marginTop: 8, borderRadius: 9, backgroundColor: '#0051d5', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 }, buttonText: { color: '#fff', textAlign: 'center', fontSize: 13, fontWeight: '700' }, secondary: { backgroundColor: '#e8ebef' }, secondaryText: { color: '#002549' }, link: { color: '#0051d5', fontSize: 12, fontWeight: '700' }, centerCaption: { textAlign: 'center', color: '#5b6470', fontSize: 12, marginTop: 8 }, green: { backgroundColor: '#a4f5bc', borderRadius: 10, padding: 12 }, note: { color: '#68727d', fontSize: 11, lineHeight: 16 }, agree: { padding: 12, backgroundColor: '#eef0f2', borderRadius: 8 }, progress: { height: 6, borderRadius: 4, backgroundColor: '#e0e4e9' }, progressFill: { width: '33%', height: 6, borderRadius: 4, backgroundColor: '#0051d5' }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { backgroundColor: '#edf0f3', paddingVertical: 7, paddingHorizontal: 10, borderRadius: 20 }, chipSelected: { backgroundColor: '#153b65' }, chipText: { color: '#43515e', fontSize: 11 }, chipSelectedText: { color: '#fff' }, step: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 }, stepNumber: { color: '#0051d5', backgroundColor: '#e5edff', overflow: 'hidden', borderRadius: 30, padding: 10, fontWeight: '700' }, cover: { height: 125, backgroundColor: '#dbe8f6', justifyContent: 'flex-end', padding: 16, borderRadius: 12 }, coverText: { color: 'white', backgroundColor: '#153b65', fontSize: 22, padding: 14, overflow: 'hidden', borderRadius: 8, alignSelf: 'flex-start' }, tabs: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#ebedef', padding: 10, borderRadius: 9 }, tabActive: { color: '#002549', fontWeight: '700', fontSize: 11 }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, metric: { width: '48%', minHeight: 88, backgroundColor: '#fff', borderRadius: 12, padding: 12 }, metricValue: { color: '#002549', fontSize: 24, fontWeight: '800' },
});
