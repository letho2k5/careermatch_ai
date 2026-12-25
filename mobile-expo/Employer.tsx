import React, { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Alert, ImageBackground, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import EmployerJobs, { EmployerJobDraft, EmployerJobPage, emptyEmployerJob } from './EmployerJobs';
import EmployerCandidates, { CandidatePage, Interview, candidates } from './EmployerCandidates';
import EmployerApplications from './EmployerApplications';
import EmployerNavigation, { EmployerHeader } from './EmployerNavigation';
import { EmployerFile, EmployerFileKind, validateEmployerFile } from './employerFiles';
import DemoRecovery from './DemoRecovery';
import { ApiError, api } from './api/client';
import { authApi, session } from './api/runtime';
import { registerAndRequestVerification } from './api/auth';
import { isValidAccountPassword } from './api/passwordPolicy';
import { createCompaniesApi, type CompanyInput, type CompanyProfile } from './api/companies';
import { createEmployerJobsApi, employerJobInput } from './api/employerJobs';

export type EmployerPage = 'employer-login' | 'employer-signup' | 'employer-email-verify' | 'employer-setup' | 'employer-company' | 'employer-verification' | 'employer-dashboard' | EmployerJobPage | CandidatePage;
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
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [sectors, setSectors] = useState<string[]>([]);
  const [jobDraft, setJobDraft] = useState<EmployerJobDraft>({ ...emptyEmployerJob });
  const [savedJob, setSavedJob] = useState<EmployerJobDraft | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [logoFile, setLogoFile] = useState<EmployerFile | null>(null);
  const [documents, setDocuments] = useState<EmployerFile[]>([]);
  const [pickingFile, setPickingFile] = useState(false);
  const [verificationEmailFailed, setVerificationEmailFailed] = useState(false);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const companiesApi = createCompaniesApi(api);
  const employerJobsApi = createEmployerJobsApi(api);
  const withEmployerToken = async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    let current = session.current();
    if (!current || current.user.role !== 'EMPLOYER') throw new Error('Đăng nhập bằng tài khoản nhà tuyển dụng đã xác minh email.');
    try { return await operation(current.accessToken); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      current = await session.restore();
      if (!current || current.user.role !== 'EMPLOYER') throw error;
      return operation(current.accessToken);
    }
  };
  useEffect(() => {
    if (!['employer-dashboard', 'employer-company', 'employer-verification'].includes(page)) return;
    let active = true;
    setCompanyLoading(true);
    void withEmployerToken(token => companiesApi.mine(token)).then(value => { if (active) { setCompanyProfile(value); setCompany(value.name); setAddress(value.address ?? ''); setWebsite(value.website ?? ''); setDescription(value.description ?? ''); } })
      .catch(() => { if (active) setCompanyProfile(null); })
      .finally(() => { if (active) setCompanyLoading(false); });
    return () => { active = false; };
  }, [page]);
  const pickFile = async (kind: EmployerFileKind) => {
    if (pickingFile) return;
    setPickingFile(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: kind === 'logo' ? ['image/png', 'image/svg+xml'] : ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        multiple: false, copyToCacheDirectory: false,
      });
      if (result.canceled) return;
      const file = result.assets?.[0];
      const metadata = validateEmployerFile(file?.name, file?.size, kind);
      if (!metadata) { Alert.alert('Tệp không hợp lệ', kind === 'logo' ? 'Chọn PNG hoặc SVG có dung lượng từ 1 byte đến 5 MB.' : 'Chọn PDF, DOC hoặc DOCX có dung lượng từ 1 byte đến 5 MB.'); return; }
      if (kind === 'logo') setLogoFile(metadata);
      else setDocuments(old => [...old.filter(item => item.name !== metadata.name), metadata]);
    } catch (_) {
      Alert.alert('Không thể chọn tệp', 'Vui lòng thử lại.');
    } finally {
      setPickingFile(false);
    }
  };
  const checkEmail = () => /^\S+@\S+\.\S+$/.test(email.trim());
  const signup = async () => {
    if (!name.trim() || !checkEmail() || !phone.trim() || !company.trim() || !tax.trim() || !isValidAccountPassword(password) || password !== confirm || !agreed) {
      Alert.alert('Kiểm tra thông tin', 'Vui lòng điền đầy đủ thông tin hợp lệ, mật khẩu từ 12 đến 128 ký tự, xác nhận mật khẩu và cam kết.'); return;
    }
    try {
      const result = await registerAndRequestVerification(authApi, { fullName: name, email, password, role: 'EMPLOYER' });
      setPassword(''); setConfirm(''); setVerificationEmailFailed(!result.verificationSent); navigate('employer-email-verify');
      if (result.verificationSent) Alert.alert('Kiểm tra email', 'CareerMatch đã yêu cầu gửi liên kết xác minh. Mở liên kết trong email rồi đăng nhập để hoàn tất hồ sơ doanh nghiệp.');
      else Alert.alert('Chưa gửi được email', 'Tài khoản đã được tạo. Hãy dùng nút gửi lại liên kết; nếu vẫn lỗi, Backend cần kiểm tra cấu hình SMTP.');
    } catch (error) {
      Alert.alert('Không thể tạo tài khoản', error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS' ? 'Email đã được đăng ký. Hãy đăng nhập hoặc yêu cầu gửi lại liên kết xác minh.' : error instanceof Error ? error.message : 'Kiểm tra kết nối và thử lại.');
    }
  };
  const login = async () => {
    if (!checkEmail() || !password) { Alert.alert('Kiểm tra thông tin', 'Nhập email hợp lệ và mật khẩu để xem luồng demo.'); return; }
    try {
      const current = await session.login(email, password, remember);
      if (current.user.role !== 'EMPLOYER') { await session.logout(); Alert.alert('Sai vai trò', 'Tài khoản này không phải nhà tuyển dụng.'); return; }
      setPassword(''); navigate('employer-dashboard');
    } catch (error) {
      Alert.alert('Không thể đăng nhập', error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED' ? 'Hãy xác minh email từ liên kết trước khi đăng nhập.' : 'Kiểm tra email, mật khẩu và kết nối Backend.');
    }
  };
  const saveSetup = async () => {
    if (!company.trim() || !address.trim()) { Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên và địa chỉ doanh nghiệp.'); return; }
    const input: CompanyInput = { name: company.trim(), address: address.trim(), location: address.trim(), ...(website.trim() ? { website: website.trim() } : {}), ...(description.trim() ? { description: description.trim() } : {}), ...(size.trim() ? { companySize: size.trim() } : {}), ...(email.trim() ? { contactEmail: email.trim() } : {}), ...(phone.trim() ? { contactPhone: phone.trim() } : {}), ...(tax.trim() ? { taxCode: tax.trim() } : {}) };
    try {
      const saved = await withEmployerToken(async token => {
        try { return await companiesApi.update(token, input); }
        catch (error) { if (error instanceof ApiError && error.status === 404) return companiesApi.create(token, input); throw error; }
      });
      setCompanyProfile(saved); navigate('employer-verification');
    } catch (error) { Alert.alert('Không thể lưu hồ sơ doanh nghiệp', error instanceof ApiError && error.code === 'TAX_CODE_EXISTS' ? 'Mã số thuế đã thuộc về hồ sơ khác.' : error instanceof Error ? error.message : 'Kiểm tra kết nối rồi thử lại.'); }
  };
  const toggleSector = (item: string) => setSectors(old => old.includes(item) ? old.filter(v => v !== item) : old.length < 5 ? [...old, item] : old);
  const companyName = company.trim() || 'Doanh nghiệp demo';
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{body}</ScrollView>{(page === 'employer-dashboard' || page === 'employer-company') && <EmployerNavigation current={page} navigate={navigate} />}</KeyboardAvoidingView></SafeAreaView>;

  if (page === 'employer-email-verify') return shell(<>
    <Header title="Xác minh email doanh nghiệp" back={() => navigate('employer-login')} />
    <Card><Text style={s.headingSmall}>Kiểm tra hộp thư của bạn</Text><Text style={s.body}>Mở liên kết xác minh được gửi tới {email}. Liên kết sẽ xác nhận tài khoản trước khi bạn thiết lập hồ sơ công ty.</Text>
      {verificationEmailFailed && <Text style={s.caption}>Tài khoản đã được tạo nhưng lần gửi email vừa rồi thất bại. Bạn có thể yêu cầu gửi lại; không cần đăng ký lại.</Text>}
      <Button title="Gửi lại liên kết xác minh" onPress={async () => { try { await authApi.resendVerification(email); setVerificationEmailFailed(false); Alert.alert('Đã yêu cầu gửi email', 'Nếu địa chỉ này có tài khoản chưa xác minh, hãy kiểm tra hộp thư đến và thư rác.'); } catch (error) { setVerificationEmailFailed(true); Alert.alert('Chưa gửi được email', error instanceof Error ? error.message : 'Kiểm tra kết nối Backend và thử lại.'); } }} secondary />
      <Button title="Tôi đã xác minh — đăng nhập" onPress={() => navigate('employer-login')} />
    </Card>
  </>);

  if (page === 'employer-jobs' || page === 'employer-create-one' || page === 'employer-create-two' || page === 'employer-job-preview' || page === 'employer-job-submit' || page === 'employer-job-pending' || page === 'employer-job-detail' || page === 'employer-job-edit') return <EmployerJobs page={page} navigate={navigate} draft={jobDraft} setDraft={setJobDraft} savedDraft={savedJob} saveDraft={async (value, id) => {
    const input = employerJobInput(value);
    const job = await withEmployerToken(token => id ? employerJobsApi.updateDraft(token, id, input) : employerJobsApi.createDraft(token, input));
    setSavedJob({ ...value });
    return job;
  }} submitDraft={id => withEmployerToken(token => employerJobsApi.submitForApproval(token, id))} />;
  if (page === 'employer-candidates' || page === 'employer-interview-invite' || page === 'employer-interviews') return <EmployerApplications page={page} selectedId={selectedApplicationId} select={setSelectedApplicationId} navigate={navigate} />;
  if (page === 'employer-candidate-filters' || page === 'employer-candidate-detail' || page === 'employer-shortlist') return <EmployerCandidates page={page} navigate={navigate} selectedId={selectedCandidate} select={setSelectedCandidate} shortlist={shortlist} toggleShortlist={id => setShortlist(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id])} interviews={interviews} addInterview={item => setInterviews(old => [...old, item])} />;

  if (page === 'employer-login') return shell(<>
    <Pressable onPress={onExit}><Text style={s.backLink}>‹  Quay lại chọn vai trò</Text></Pressable>
    <View style={s.loginBrand}><View style={s.row}><Text style={s.loginPartner}>◈ Cổng kết nối Doanh nghiệp</Text><Text style={s.badge}>SDG 8</Text></View><View style={s.brandRow}><Text style={s.brandIcon}>▣</Text><View style={s.flex}><Text style={s.caption}>CAREERMATCH AI FOR RECRUITERS</Text><Text style={s.brandTitle}>Hệ sinh thái Tuyển dụng 4.0</Text></View></View></View>
    <Text style={s.heading}>Chào mừng trở lại!</Text><Text style={s.lead}>Đăng nhập vào Hệ thống Quản trị Tuyển dụng & Đánh giá Năng lực Sinh viên.</Text>
    <Card><Field label="Email doanh nghiệp (Work Email)" value={email} onChangeText={setEmail} placeholder="hr@doanhnghiep.vn" /><Field label="Mật khẩu tài khoản" value={password} onChangeText={setPassword} placeholder="••••••••••" secure /><View style={s.row}><Pressable onPress={() => setRemember(!remember)}><Text style={s.body}>{remember ? '☑' : '☐'}  Ghi nhớ đăng nhập</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setRecoveryOpen(true)}><Text style={s.link}>Quên mật khẩu?</Text></Pressable></View><Button title="Đăng nhập vào Cổng Tuyển dụng  →" onPress={login} /><Button title="Đăng nhập nhanh với Face ID / Touch ID" onPress={unavailable} secondary /><DemoRecovery visible={recoveryOpen} onClose={() => setRecoveryOpen(false)} /></Card>
    <Text style={s.centerCaption}>HOẶC ĐĂNG NHẬP ENTERPRISE</Text><View style={s.row}><View style={s.half}><Button title="Google Workspace" onPress={unavailable} secondary /></View><View style={s.half}><Button title="Microsoft Azure" onPress={unavailable} secondary /></View></View>
    <View style={s.green}><Text style={s.sectionTitle}>♧  NĂNG LỰC & MINH BẠCH</Text><Text style={s.body}>Đồng hành cùng việc làm bền vững theo mục tiêu SDG 8.</Text></View><View style={s.loginImages}><ImageBackground source={require('./assets/employer-interview.jpg')} style={s.loginImage} imageStyle={s.loginImageRadius}><View style={s.imageOverlay}><Text style={s.imageCaption}>Phỏng vấn trực tiếp</Text></View></ImageBackground><ImageBackground source={require('./assets/employer-match-radar.jpg')} style={s.loginImage} imageStyle={s.loginImageRadius}><View style={[s.imageOverlay, s.imageOverlayBlue]}><Text style={s.imageCaption}>AI Match Radar</Text></View></ImageBackground></View><Note /><Pressable onPress={() => navigate('employer-signup')}><Text style={s.centerCaption}>Doanh nghiệp mới tham gia?  <Text style={s.link}>Đăng ký tại đây →</Text></Text></Pressable>
  </>);
  if (page === 'employer-signup') return shell(<>
    <View style={s.signupNav}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại đăng nhập" onPress={() => navigate('employer-login')} style={s.signupBack}><Text style={s.signupBackText}>‹</Text></Pressable><Text style={s.partnerBadge}>◈ ĐỐI TÁC TUYỂN DỤNG</Text></View>
    <View style={s.signupBrand}><View style={s.brandRow}><Text style={s.brandIcon}>▣</Text><View style={s.flex}><Text style={s.brandTitle}>CareerMatch AI  <Text style={s.link}>Recruiter</Text></Text><Text style={s.caption}>Hệ sinh thái tuyển dụng nhân tài bền vững</Text></View></View><View style={s.green}><Text style={s.body}>Chuẩn hóa việc làm thỏa đáng & phát triển kinh tế (UN SDG 8)</Text></View></View>
    <Text style={s.heading}>Đăng ký Tài khoản Doanh nghiệp</Text><Text style={s.lead}>Kết nối trực tiếp với nguồn nhân lực trẻ tài năng, minh bạch năng lực thực chiến.</Text>
    <Card><Text style={s.sectionTitle}>♧  Thông tin đại diện nhân sự</Text><Field label="Họ và tên người đại diện *" value={name} onChangeText={setName} placeholder="VD: Nguyễn Mai Lan" /><Field label="Email doanh nghiệp *" value={email} onChangeText={setEmail} placeholder="lan.nguyen@congty.com" /><Field label="Số điện thoại liên hệ *" value={phone} onChangeText={setPhone} placeholder="0988 123 456" /></Card>
    <Card><Text style={s.sectionTitle}>▦  Pháp nhân doanh nghiệp</Text><Field label="Tên pháp nhân công ty *" value={company} onChangeText={setCompany} placeholder="VD: Công ty Cổ phần" /><Field label="Mã số thuế (MST) *" value={tax} onChangeText={setTax} placeholder="0101234567" /></Card>
    <Card><Text style={s.sectionTitle}>♙  Bảo mật tài khoản</Text><Field label="Mật khẩu *" value={password} onChangeText={setPassword} placeholder="Từ 12 đến 128 ký tự" secure /><Field label="Nhập lại mật khẩu *" value={confirm} onChangeText={setConfirm} placeholder="Nhập lại mật khẩu" secure /></Card>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={s.agree}><Text style={s.body}>{agreed ? '☑' : '☐'}  Tôi cam kết tuân thủ nguyên tắc tuyển dụng công bằng và tiêu chuẩn việc làm thỏa đáng.</Text></Pressable><Button title="Tạo tài khoản Doanh nghiệp  →" onPress={signup} /><Text style={s.centerCaption}>Hoặc đăng ký nhanh qua SSO doanh nghiệp</Text><View style={s.row}><View style={s.half}><Button title="Workspace" onPress={unavailable} secondary /></View><View style={s.half}><Button title="Microsoft 365" onPress={unavailable} secondary /></View></View><Note /><Pressable onPress={() => navigate('employer-login')}><Text style={s.centerCaption}>Đã có tài khoản Nhà tuyển dụng?  <Text style={s.link}>Đăng nhập ngay</Text></Text></Pressable>
  </>);
  if (page === 'employer-setup') return shell(<>
    <Header title="Thiết lập tài khoản Nhà tuyển dụng" back={() => navigate('employer-signup')} /><View style={s.setupBanner}><Text style={s.setupBannerText}>◈ Thiết lập tài khoản Nhà tuyển dụng chuẩn SDG 8</Text><Text style={s.setupRequired}>Bắt buộc</Text></View><Card><Text style={s.link}>BƯỚC 1 TRÊN 3</Text><Text style={s.headingSmall}>Hồ sơ Pháp nhân & Nhận diện</Text><View style={s.progress}><View style={s.progressFill} /></View><Text style={s.caption}>1. Hồ sơ cơ bản      2. Giấy phép & MST      3. Cam kết SDG 8</Text></Card>
    <Card><Text style={s.sectionTitle}>Logo thương hiệu tuyển dụng *</Text><Text style={s.body}>PNG, SVG (tối đa 5 MB)</Text><Text style={s.caption}>{logoFile ? `Đã chọn trong phiên: ${logoFile.name}` : 'Chưa chọn logo.'} Chưa tải lên máy chủ.</Text><Button title={pickingFile ? 'Đang mở bộ chọn tệp…' : logoFile ? 'Chọn logo khác' : 'Chọn logo'} onPress={() => { void pickFile('logo'); }} secondary />{logoFile && <Pressable accessibilityRole="button" onPress={() => setLogoFile(null)}><Text style={s.link}>Bỏ chọn logo</Text></Pressable>}</Card>
    <Card><Field label="Tên doanh nghiệp pháp nhân *" value={company} onChangeText={setCompany} placeholder="Tên công ty theo giấy đăng ký" /><Field label="Quy mô nhân sự toàn cầu" value={size} onChangeText={setSize} placeholder="Quy mô nhân sự" /></Card>
    <Card><Text style={s.sectionTitle}>Lĩnh vực hoạt động chuyên môn *</Text><Text style={s.caption}>Chọn tối đa 5 lĩnh vực</Text><View style={s.chips}>{['Công nghệ thông tin', 'Phần mềm & AI', 'Fintech', 'Cloud Services', 'An ninh mạng', 'Khoa học Dữ liệu'].map(x => <Pressable key={x} onPress={() => toggleSector(x)} style={[s.chip, sectors.includes(x) && s.chipSelected]}><Text style={[s.chipText, sectors.includes(x) && s.chipSelectedText]}>{sectors.includes(x) ? '✓ ' : '+ '}{x}</Text></Pressable>)}</View></Card>
    <Card><Field label="Địa chỉ trụ sở chính tại Việt Nam *" value={address} onChangeText={setAddress} placeholder="Địa chỉ doanh nghiệp" /></Card><Card><Text style={s.sectionTitle}>Kênh thông tin trực tuyến</Text><Field label="Website doanh nghiệp" value={website} onChangeText={setWebsite} placeholder="https://example.com" /></Card><Card><Field label="Văn hóa & Sứ mệnh doanh nghiệp" value={description} onChangeText={setDescription} placeholder="Giới thiệu về doanh nghiệp" multiline /></Card><Button title="Tiếp tục: Xem tình trạng thẩm định  →" onPress={saveSetup} /><Button title="Lưu nháp tiến trình" onPress={() => Alert.alert('Đã lưu tạm', 'Thông tin chỉ được giữ trong phiên hiện tại.')} secondary /><Note />
  </>);
  if (page === 'employer-verification') return shell(<>
    <Header title="Company Verification Status" back={() => navigate('employer-setup')} /><Card><Text style={s.badge}>●  MINH HỌA QUY TRÌNH THẨM ĐỊNH SDG 8</Text><Text style={s.headingSmall}>Hồ sơ thẩm định Doanh nghiệp</Text><Text style={s.lead}>Chưa có dữ liệu xác minh thực tế. Các bước bên dưới chỉ minh họa.</Text></Card><Card><Text style={s.sectionTitle}>Tiến trình thẩm định 4 giai đoạn</Text>{['Pháp nhân & Mã số thuế', 'Domain Email & Giấy ủy quyền', 'Cam kết SDG 8 & Đãi ngộ', "Kích hoạt đối tác"].map((v, i) => <View key={v} style={s.step}><Text style={s.stepNumber}>{i + 1}</Text><View style={s.flex}><Text style={s.sectionTitle}>{v}</Text><Text style={s.caption}>Chưa có trạng thái xác minh</Text></View></View>)}</Card><Card><Text style={s.sectionTitle}>Tài liệu đính kèm trong phiên</Text>{documents.length ? documents.map(file => <View style={s.row} key={file.name}><Text style={[s.body, s.flex]}>{file.name}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Bỏ chọn ${file.name}`} onPress={() => setDocuments(old => old.filter(item => item.name !== file.name))}><Text style={s.link}>Bỏ chọn</Text></Pressable></View>) : <Text style={s.caption}>Chưa chọn tài liệu.</Text>}<Text style={s.caption}>Chỉ lưu tên và kích thước trong phiên; chưa tải lên hoặc gửi xác minh.</Text></Card><Button title={pickingFile ? 'Đang mở bộ chọn tệp…' : 'Chọn giấy tờ từ thiết bị'} onPress={() => { void pickFile('document'); }} /><Button title="Quay về Bảng điều khiển" onPress={() => navigate('employer-dashboard')} secondary /><Note />
  </>);
  if (page === 'employer-company') return shell(<>
    <EmployerHeader title="Company Profile" back={() => navigate('employer-dashboard')} profile={() => navigate('employer-setup')} /><View style={s.cover}><Text style={s.coverText}>{companyName.slice(0, 2).toUpperCase()}</Text></View><Card><Text style={s.headingSmall}>{companyName}</Text><Text style={s.body}>{address || 'Chưa có địa chỉ doanh nghiệp'}</Text><Text style={s.caption}>{companyLoading ? '?ang t?i tr?ng th?i t? Web?' : companyProfile ? `Tr?ng th?i x?c minh Web: ${companyProfile.verificationStatus}` : 'Ch?a c? h? s? c?ng ty tr?n Web'}</Text></Card><View style={s.metrics}>{['Vị trí đang tuyển', 'Ứng viên đã nộp', 'Đánh giá môi trường'].map(label => <View key={label} style={s.companyMetric}><Text style={s.metricValue}>—</Text><Text style={s.caption}>{label}</Text></View>)}</View><Card><Text style={s.sectionTitle}>Về chúng tôi</Text><Text style={s.body}>{description || 'Chưa có thông tin giới thiệu.'}</Text><Button title="Chỉnh sửa hồ sơ" onPress={() => navigate('employer-setup')} secondary /><Button title="Xem tình trạng thẩm định" onPress={() => navigate('employer-verification')} secondary /></Card><Card><Text style={s.sectionTitle}>Tiêu chuẩn Việc làm Thỏa đáng</Text><Text style={s.body}>Thông tin cam kết chưa được xác minh trong bản demo.</Text></Card><Note />
  </>);
  return shell(<>
    <EmployerHeader title="Employer Dashboard" back={onExit} profile={() => navigate('employer-company')} /><View style={s.tabs}><Text style={s.tabActive}>Tổng quan</Text><Pressable onPress={() => navigate('employer-jobs')}><Text style={s.caption}>Tin tuyển</Text></Pressable><Pressable onPress={() => navigate('employer-candidates')}><Text style={s.caption}>Ứng viên</Text></Pressable><Pressable onPress={() => navigate('employer-interviews')}><Text style={s.caption}>Phỏng vấn</Text></Pressable><Pressable onPress={() => navigate('employer-company')}><Text style={s.caption}>Công ty</Text></Pressable></View><Card><View style={s.brandRow}><Text style={s.coverText}>{companyName.slice(0, 2).toUpperCase()}</Text><View style={s.flex}><Text style={s.caption}>{companyProfile ? `Trạng thái công ty: ${companyProfile.verificationStatus}` : companyLoading ? 'Đang tải hồ sơ Web…' : 'Chưa tìm thấy hồ sơ công ty trên Web'}</Text><Text style={s.headingSmall}>Xin chào, {companyName}</Text></View></View><Pressable accessibilityRole="button" onPress={() => navigate('employer-verification')} style={s.verificationLink}><Text style={s.verificationText}>♧ Xem tình trạng thẩm định SDG 8  ›</Text></Pressable></Card><View style={s.metrics}>{['Vị trí đang mở', 'Ứng viên mới nộp', 'Lịch phỏng vấn', 'Tốc độ phản hồi'].map(v => <View style={s.metric} key={v}><Text style={s.caption}>{v}</Text><Text style={s.metricValue}>—</Text><Text style={s.caption}>Chưa có dữ liệu</Text></View>)}</View><View style={s.row}><View style={s.half}><Button title="⊕ Đăng tin mới" onPress={() => navigate('employer-create-one')} /></View><View style={s.half}><Button title="Lọc ứng viên demo" onPress={() => navigate('employer-candidate-filters')} secondary /></View></View><Card><Text style={s.sectionTitle}>Ứng viên và hồ sơ</Text><Text style={s.body}>Xem hồ sơ đã nộp từ tài khoản Web và gửi lịch phỏng vấn thật.</Text><Button title="Mở danh sách hồ sơ" onPress={() => navigate('employer-candidates')} secondary /></Card><Card><Text style={s.sectionTitle}>Tiến độ tuyển dụng theo chiến dịch</Text><Text style={s.body}>Chưa có chiến dịch tuyển dụng.</Text></Card><Note />
  </>);
}

const s = StyleSheet.create({
  signupNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }, signupBack: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eceef0' }, signupBackText: { color: '#002549', fontSize: 25 }, partnerBadge: { color: '#001c39', backgroundColor: '#d4e3ff', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, fontSize: 11, fontWeight: '600', overflow: 'hidden' }, signupBrand: { backgroundColor: 'white', borderRadius: 12, padding: 16, gap: 8 }, loginBrand: { backgroundColor: '#f2f4f6', padding: 16, borderRadius: 12, gap: 12 }, loginPartner: { color: '#002549', backgroundColor: '#e0e3e5', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4, fontSize: 11, overflow: 'hidden' }, setupBanner: { backgroundColor: '#dbe1ff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }, setupBannerText: { flex: 1, color: '#00174b', fontSize: 11, lineHeight: 14 }, setupRequired: { color: '#0051d5', backgroundColor: 'white', borderRadius: 4, padding: 4, overflow: 'hidden', fontSize: 11, fontWeight: '600' },
  verificationLink: { backgroundColor: '#d5f8e1', borderRadius: 8, padding: 9 }, verificationText: { color: '#004a29', fontSize: 11, fontWeight: '600' }, companyMetric: { flex: 1, minWidth: 90, backgroundColor: 'white', borderRadius: 12, padding: 12, alignItems: 'center', gap: 4 }, loginImages: { flexDirection: 'row', gap: 8 }, loginImage: { flex: 1, height: 96, overflow: 'hidden', borderRadius: 8 }, loginImageRadius: { borderRadius: 8 }, imageOverlay: { flex: 1, justifyContent: 'flex-end', padding: 8, backgroundColor: '#00254966' }, imageOverlayBlue: { backgroundColor: '#0051d566' }, imageCaption: { fontFamily: 'RobotoFlex', fontSize: 11, color: '#fff' },
  safe: { flex: 1, backgroundColor: '#f7f9fb' }, flex: { flex: 1 }, content: { padding: 16, paddingBottom: 36, gap: 12 }, header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 8 }, back: { fontSize: 32, color: '#002549' }, backLink: { color: '#0051d5', fontSize: 13 }, headerTitle: { color: '#002549', fontSize: 17, fontWeight: '700', flex: 1 }, headerIcon: { fontSize: 22, color: '#002549' },
  brand: { backgroundColor: '#eef1fa', padding: 16, borderRadius: 14, gap: 8 }, brandRow: { flexDirection: 'row', gap: 12, alignItems: 'center' }, brandIcon: { backgroundColor: '#002549', color: 'white', fontSize: 24, padding: 12, borderRadius: 12 }, brandTitle: { color: '#002549', fontSize: 16, fontWeight: '700' }, badge: { alignSelf: 'flex-start', overflow: 'hidden', backgroundColor: '#c1f8d2', color: '#004a29', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, fontSize: 11, fontWeight: '700' }, caption: { color: '#69727d', fontSize: 11, lineHeight: 16 }, heading: { color: '#002549', fontSize: 25, lineHeight: 30, fontWeight: '800', marginTop: 8 }, headingSmall: { color: '#002549', fontSize: 18, lineHeight: 24, fontWeight: '700', marginVertical: 6 }, lead: { color: '#434c58', fontSize: 14, lineHeight: 20 }, sectionTitle: { color: '#002549', fontSize: 14, fontWeight: '700', marginBottom: 5 }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 9 }, field: { gap: 6, marginTop: 5 }, label: { fontSize: 12, fontWeight: '600', color: '#252c35' }, input: { backgroundColor: '#f0f2f4', minHeight: 48, borderRadius: 8, paddingHorizontal: 12, color: '#15263a', fontSize: 14 }, multiline: { minHeight: 100, textAlignVertical: 'top', paddingTop: 12 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, half: { flex: 1 }, button: { minHeight: 48, marginTop: 8, borderRadius: 9, backgroundColor: '#0051d5', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 }, buttonText: { color: '#fff', textAlign: 'center', fontSize: 13, fontWeight: '700' }, secondary: { backgroundColor: '#e8ebef' }, secondaryText: { color: '#002549' }, link: { color: '#0051d5', fontSize: 12, fontWeight: '700' }, centerCaption: { textAlign: 'center', color: '#5b6470', fontSize: 12, marginTop: 8 }, green: { backgroundColor: '#a4f5bc', borderRadius: 10, padding: 12 }, note: { color: '#68727d', fontSize: 11, lineHeight: 16 }, agree: { padding: 12, backgroundColor: '#eef0f2', borderRadius: 8 }, progress: { height: 6, borderRadius: 4, backgroundColor: '#e0e4e9' }, progressFill: { width: '33%', height: 6, borderRadius: 4, backgroundColor: '#0051d5' }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { backgroundColor: '#edf0f3', paddingVertical: 7, paddingHorizontal: 10, borderRadius: 20 }, chipSelected: { backgroundColor: '#153b65' }, chipText: { color: '#43515e', fontSize: 11 }, chipSelectedText: { color: '#fff' }, step: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10 }, stepNumber: { color: '#0051d5', backgroundColor: '#e5edff', overflow: 'hidden', borderRadius: 30, padding: 10, fontWeight: '700' }, cover: { height: 125, backgroundColor: '#dbe8f6', justifyContent: 'flex-end', padding: 16, borderRadius: 12 }, coverText: { color: 'white', backgroundColor: '#153b65', fontSize: 22, padding: 14, overflow: 'hidden', borderRadius: 8, alignSelf: 'flex-start' }, tabs: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#ebedef', padding: 10, borderRadius: 9 }, tabActive: { color: '#002549', fontWeight: '700', fontSize: 11 }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, metric: { width: '48%', minHeight: 88, backgroundColor: '#fff', borderRadius: 12, padding: 12 }, metricValue: { color: '#002549', fontSize: 24, fontWeight: '800' },
});
