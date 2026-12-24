import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CandidatePage } from './EmployerCandidates';
import EmployerNavigation, { EmployerHeader } from './EmployerNavigation';
import FigmaText from './theme/FigmaText';
import { ApiError, api } from './api/client';
import { session } from './api/runtime';
import { createEmployerJobsApi, employerJobError, employerJobToDraft, type EmployerJob } from './api/employerJobs';

export type EmployerJobPage = 'employer-jobs' | 'employer-create-one' | 'employer-create-two' | 'employer-job-preview' | 'employer-job-submit' | 'employer-job-pending' | 'employer-job-detail' | 'employer-job-edit';
export type EmployerJobDraft = { title: string; department: string; location: string; minimum: string; maximum: string; openings: string; deadline: string; description: string; type: string; model: string; skills: string; softSkills: string };
export const emptyEmployerJob: EmployerJobDraft = { title: '', department: '', location: '', minimum: '', maximum: '', openings: '', deadline: '', description: '', type: 'Thực tập', model: 'Hybrid', skills: '', softSkills: '' };
type Props = { page: EmployerJobPage; navigate: (page: EmployerJobPage | CandidatePage | 'employer-dashboard' | 'employer-company') => void; draft: EmployerJobDraft; setDraft: (draft: EmployerJobDraft) => void; savedDraft: EmployerJobDraft | null; saveDraft: (draft: EmployerJobDraft, id: string | null) => Promise<EmployerJob>; submitDraft: (id: string) => Promise<EmployerJob> };
const missing = () => Alert.alert('Chưa hỗ trợ', 'Chức năng này chưa được kết nối trong phiên bản React Native.');
function Header({ title, back }: { title: string; back: () => void }) { return <View style={s.header}><Pressable onPress={back}><Text style={s.back}>‹</Text></Pressable><Text style={s.headerTitle}>{title}</Text><Text style={s.headerIcon}>◉</Text></View>; }
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function Button({ label, onPress, secondary }: { label: string; onPress: () => void; secondary?: boolean }) { return <Pressable onPress={onPress} style={[s.button, secondary && s.secondary]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{label}</Text></Pressable>; }
function Field({ label, value, onChange, placeholder, multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; multiline?: boolean }) { return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#89919c" style={[s.input, multiline && s.multiline]} multiline={multiline} /></View>; }
function Choices({ choices, selected, onChange }: { choices: string[]; selected: string; onChange: (v: string) => void }) { return <View style={s.choices}>{choices.map(c => <Pressable key={c} onPress={() => onChange(c)} style={[s.choice, c === selected && s.choiceSelected]}><Text style={[s.choiceText, c === selected && s.choiceSelectedText]}>{c}</Text></Pressable>)}</View>; }

function JobSection({ children }: { children: React.ReactNode }) {
  return <View style={s.jobSection}>{children}</View>;
}
function JobSectionTitle({ children }: { children: React.ReactNode }) {
  return <FigmaText style={s.jobSectionTitle}>{children}</FigmaText>;
}
function JobField({ label, value, onChange, placeholder, multiline = false, numeric = false }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; multiline?: boolean; numeric?: boolean }) {
  return <View style={s.jobField}><FigmaText style={s.jobLabel}>{label}</FigmaText><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#89919c" keyboardType={numeric ? 'numeric' : 'default'} multiline={multiline} style={[s.jobInput, multiline && s.jobInputLong]} /></View>;
}
function JobChoices({ choices, selected, onChange }: { choices: string[]; selected: string; onChange: (value: string) => void }) {
  return <View style={s.jobChoices}>{choices.map(choice => <Pressable accessibilityRole="button" accessibilityState={{ selected: choice === selected }} key={choice} style={[s.jobChoice, choice === selected && s.jobChoiceActive]} onPress={() => onChange(choice)}><FigmaText style={[s.jobChoiceText, choice === selected && s.jobChoiceActiveText]}>{choice}</FigmaText></Pressable>)}</View>;
}
function JobAction({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" style={[s.jobAction, secondary && s.jobActionSecondary]} onPress={onPress}><FigmaText style={[s.jobActionText, secondary && s.jobActionSecondaryText]}>{label}</FigmaText></Pressable>;
}
function JobSkillList({ value, emptyText }: { value: string; emptyText: string }) {
  const skills = value.split(',').map(skill => skill.trim()).filter(Boolean);
  return skills.length ? <View style={s.jobSkills}>{skills.map((skill, index) => <View key={`${skill}-${index}`} style={s.jobSkillRow}><View style={s.jobSkillDot} /><FigmaText style={s.jobSkillText}>{skill}</FigmaText></View>)}</View> : <FigmaText style={s.jobSubtle}>{emptyText}</FigmaText>;
}

export default function EmployerJobs({ page, navigate, draft, setDraft, savedDraft, saveDraft, submitDraft }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Tất cả');
  const [priority, setPriority] = useState(false);
  const [learning, setLearning] = useState(false);
  const [remoteJobs, setRemoteJobs] = useState<EmployerJob[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [listRevision, setListRevision] = useState(0);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<EmployerJob['status']>('DRAFT');
  const [submitting, setSubmitting] = useState(false);
  const saveGate = useRef(false);
  const jobsApi = createEmployerJobsApi(api);
  const withEmployerToken = async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    let auth = session.current();
    if (!auth || auth.user.role !== 'EMPLOYER') throw new Error('Đăng nhập bằng tài khoản nhà tuyển dụng để tiếp tục.');
    try { return await operation(auth.accessToken); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      auth = await session.restore();
      if (!auth || auth.user.role !== 'EMPLOYER') throw error;
      return operation(auth.accessToken);
    }
  };
  useEffect(() => {
    if (page !== 'employer-jobs') return;
    let active = true;
    setListLoading(true); setListError('');
    void withEmployerToken(token => jobsApi.list(token)).then(result => { if (active) setRemoteJobs(result.data); })
      .catch(error => { if (active) setListError(error instanceof ApiError ? employerJobError(error.code) : error instanceof Error ? error.message : 'Không thể tải tin tuyển dụng.'); })
      .finally(() => { if (active) setListLoading(false); });
    return () => { active = false; };
  }, [page, listRevision]);
  const persistDraft = async () => {
    if (saveGate.current) return null;
    saveGate.current = true;
    try {
      const result = await saveDraft(draft, activeJobId);
      setActiveJobId(result.id); setJobStatus(result.status);
      Alert.alert('Đã lưu trên Web', result.status === 'DRAFT' ? 'Tin đã được lưu trong bản nháp của tài khoản doanh nghiệp.' : 'Tin đã được cập nhật trên CareerMatch Web.');
      return result;
    } catch (error) {
      Alert.alert('Không thể lưu tin', error instanceof ApiError ? employerJobError(error.code) : error instanceof Error ? error.message : 'Kiểm tra kết nối rồi thử lại.');
      return null;
    } finally { saveGate.current = false; }
  };
  const requestApproval = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const saved = activeJobId ? null : await persistDraft();
      const id = activeJobId ?? saved?.id;
      if (!id) return;
      const result = await submitDraft(id);
      setActiveJobId(result.id); setJobStatus(result.status);
      Alert.alert('Đã gửi duyệt', 'Tin đã chuyển tới hàng chờ Admin. Tin chưa công khai cho đến khi được duyệt.');
      navigate('employer-job-pending');
    } catch (error) {
      Alert.alert('Chưa thể gửi duyệt', error instanceof ApiError ? employerJobError(error.code) : error instanceof Error ? error.message : 'Kiểm tra kết nối rồi thử lại.');
    } finally { setSubmitting(false); }
  };
  const change = (key: keyof EmployerJobDraft, value: string) => setDraft({ ...draft, [key]: value });
  const next = () => {
    if (!draft.title.trim() || !draft.location.trim() || !draft.description.trim()) { Alert.alert('Thiếu thông tin', 'Nhập chức danh, địa điểm và mô tả công việc để tiếp tục.'); return; }
    if ((draft.minimum && (!Number.isFinite(Number(draft.minimum)) || Number(draft.minimum) < 0)) || (draft.maximum && (!Number.isFinite(Number(draft.maximum)) || Number(draft.maximum) < 0)) || (draft.minimum && draft.maximum && Number(draft.minimum) > Number(draft.maximum))) { Alert.alert('Mức lương chưa hợp lệ', 'Nhập số hợp lệ và đảm bảo mức tối thiểu không lớn hơn mức tối đa.'); return; }
    navigate('employer-create-two');
  };
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">{body}</ScrollView>{page === 'employer-jobs' && <EmployerNavigation current="employer-jobs" navigate={navigate} />}</KeyboardAvoidingView></SafeAreaView>;
  const note = <Text style={s.note}>Tin được lưu bằng tài khoản CareerMatch Web. API hiện chưa lưu riêng hạn nhận hồ sơ hoặc số lượng tuyển; các trường đó chưa được đồng bộ.</Text>;

  if (page === 'employer-jobs') {
    const matches = remoteJobs.filter(job => {
      const statusMatches = filter === 'Tất cả' || (filter === 'Bản nháp' && job.status === 'DRAFT') || (filter === 'Đang mở' && job.status === 'PUBLISHED') || (filter === 'Đã đóng' && job.status === 'CLOSED');
      return statusMatches && job.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    });
    return shell(<><EmployerHeader title="Job Listings" back={() => navigate('employer-dashboard')} profile={() => navigate('employer-company')} /><View style={s.hero}><Text style={s.heroCaption}>HỆ THỐNG TUYỂN DỤNG SDG 8</Text><Text style={s.heroTitle}>Quản trị cơ hội nghề nghiệp</Text><Text style={s.heroBody}>Tin tuyển dụng trong tài khoản CareerMatch Web</Text></View><TextInput accessibilityLabel="Tìm kiếm tin tuyển dụng" style={s.input} value={query} onChangeText={setQuery} placeholder="⌕  Tìm kiếm tin tuyển dụng..." /><View style={s.choices}>{['Tất cả', 'Đang mở', 'Bản nháp', 'Đã đóng'].map(v => <Pressable accessibilityRole="button" accessibilityState={{ selected: filter === v }} key={v} onPress={() => setFilter(v)} style={[s.pill, filter === v && s.pillActive]}><Text style={[s.pillText, filter === v && s.choiceSelectedText]}>{v}</Text></Pressable>)}</View>{listLoading ? <Card><Text style={s.body}>Đang tải tin từ CareerMatch Web…</Text></Card> : listError ? <Card><Text style={s.body}>{listError}</Text><Button label="Thử tải lại" onPress={() => setListRevision(value => value + 1)} secondary /></Card> : matches.length ? matches.map(job => <Card key={job.id}><Text style={s.muted}>{job.status === 'DRAFT' ? 'Bản nháp' : job.status === 'PENDING_APPROVAL' ? 'Chờ Admin duyệt' : job.status === 'PUBLISHED' ? 'Đang tuyển' : job.status === 'CLOSED' ? 'Đã đóng' : 'Bị từ chối'}</Text><Text style={s.cardTitle}>{job.title}</Text><Text style={s.body}>{job.employmentType || '—'} / {job.workMode || '—'}  •  {job.location || '—'}</Text><Text style={s.link}>{job.status === 'DRAFT' ? 'Đã lưu trên CareerMatch Web' : 'Trạng thái do CareerMatch Web trả về'}</Text><Button label="Xem chi tiết tin" onPress={() => { setActiveJobId(job.id); setJobStatus(job.status); setDraft(employerJobToDraft(job)); navigate('employer-job-detail'); }} /><Button label="Tiếp tục chỉnh sửa" onPress={() => { setActiveJobId(job.id); setJobStatus(job.status); setDraft(employerJobToDraft(job)); navigate('employer-create-one'); }} secondary /></Card>) : <Card><Text style={s.cardTitle}>Chưa có tin phù hợp</Text><Text style={s.body}>Danh sách tài khoản Web không có tin khớp bộ lọc này.</Text></Card>}<Button label="＋ Đăng tin tuyển dụng mới" onPress={() => { setActiveJobId(null); setJobStatus('DRAFT'); setDraft({ ...emptyEmployerJob }); navigate('employer-create-one'); }} />{note}</>);
  }
  if (page === 'employer-create-one') return shell(<>
    <EmployerHeader title="Create Job Step 1" back={() => navigate('employer-jobs')} profile={() => navigate('employer-company')} />
    <JobSection>
      <View style={s.jobRowBetween}><FigmaText style={s.jobProgressLabel}>Bước 1/2: Thông tin & Chuẩn mực SDG 8</FigmaText><FigmaText style={s.jobSubtle}>50% Hoàn thành</FigmaText></View>
      <View style={s.jobProgress}><View style={s.progressHalf} /></View>
      <FigmaText style={s.jobHeading}>Thông tin vị trí tuyển dụng</FigmaText>
      <FigmaText style={s.jobBody}>Chuẩn hóa tiêu chuẩn việc làm thỏa đáng, không phân biệt đối xử và lương minh bạch.</FigmaText>
    </JobSection>
    <View style={s.jobSdgBanner}>
      <View style={s.jobSdgMark}><FigmaText style={s.jobSdgMarkText}>8</FigmaText></View>
      <View style={s.jobGrow}><FigmaText style={s.jobSdgTitle}>CAM KẾT SDG 8.5 & 8.6</FigmaText><FigmaText style={s.jobSdgBody}>Thông tin dưới đây là cam kết do nhà tuyển dụng tự khai trong bản demo.</FigmaText></View>
    </View>
    <JobSection>
      <JobField label="Chức danh công việc *" value={draft.title} onChange={v => change('title', v)} placeholder="VD: Backend Developer Intern" />
      <JobField label="Phòng ban / Nhóm dự án" value={draft.department} onChange={v => change('department', v)} placeholder="Tên phòng ban" />
    </JobSection>
    <JobSection>
      <FigmaText style={s.jobLabel}>Hình thức làm việc</FigmaText>
      <JobChoices choices={['Toàn thời gian', 'Bán thời gian', 'Thực tập']} selected={draft.type} onChange={v => change('type', v)} />
      <FigmaText style={s.jobLabel}>Mô hình làm việc</FigmaText>
      <JobChoices choices={['On-site', 'Hybrid', 'Remote']} selected={draft.model} onChange={v => change('model', v)} />
      <JobField label="Thành phố đặt trụ sở / văn phòng *" value={draft.location} onChange={v => change('location', v)} placeholder="VD: TP. Hồ Chí Minh" />
    </JobSection>
    <JobSection>
      <JobSectionTitle>Mức trợ cấp / Lương tháng minh bạch</JobSectionTitle>
      <FigmaText style={s.jobBody}>Điền mức thu nhập bằng VND.</FigmaText>
      <View style={s.jobFieldRow}><View style={s.jobGrow}><JobField label="Từ (VND)" value={draft.minimum} onChange={v => change('minimum', v)} placeholder="8000000" numeric /></View><View style={s.jobGrow}><JobField label="Đến (VND)" value={draft.maximum} onChange={v => change('maximum', v)} placeholder="12000000" numeric /></View></View>
      <View style={s.jobInfo}><FigmaText style={s.jobInfoText}>Minh bạch thù lao là một phần của việc làm thỏa đáng.</FigmaText></View>
    </JobSection>
    <JobSection>
      <View style={s.jobFieldRow}><View style={s.jobGrow}><JobField label="Số lượng cần tuyển" value={draft.openings} onChange={v => change('openings', v)} placeholder="VD: 5" numeric /></View><View style={s.jobGrow}><JobField label="Hạn nhận hồ sơ" value={draft.deadline} onChange={v => change('deadline', v)} placeholder="VD: 30/11/2026" /></View></View>
      <JobField label="Mô tả công việc tóm tắt *" value={draft.description} onChange={v => change('description', v)} placeholder="Mô tả công việc và cơ hội học tập" multiline />
    </JobSection>
    {note}
    <View style={s.jobActions}><View style={s.jobActionSmall}><JobAction label="Lưu nháp" secondary onPress={() => { if (!draft.title.trim()) { Alert.alert('Thiếu thông tin', 'Nhập chức danh để lưu bản nháp.'); return; } void persistDraft(); }} /></View><View style={s.jobActionLarge}><JobAction label="Tiếp tục: Trọng số Kỹ năng  →" onPress={next} /></View></View>
  </>);
  if (page === 'employer-create-two') return shell(<>
    <EmployerHeader title="Create Job Step 2" back={() => navigate('employer-create-one')} profile={() => navigate('employer-company')} />
    <View style={s.jobRowBetween}><View style={s.jobStepLabel}><View style={s.jobStepCircle}><FigmaText style={s.jobStepCircleText}>2</FigmaText></View><FigmaText style={s.jobLabel}>BƯỚC 2 / 2</FigmaText></View><FigmaText style={s.jobStepBadge}>Cấu hình kỹ năng</FigmaText></View>
    <View style={s.jobProgress}><View style={s.progressFull} /></View>
    <View style={s.jobIntro}><FigmaText style={s.jobHeading}>Trọng số Kỹ năng & AI Match Score</FigmaText><FigmaText style={s.jobBody}>Khai báo kỹ năng mong muốn cho vị trí. Chức năng tính điểm AI chưa được kết nối.</FigmaText></View>
    <View style={s.jobInfo}><JobSectionTitle>Kỹ năng cần thiết</JobSectionTitle><FigmaText style={s.jobBody}>Nhập các kỹ năng, phân cách bằng dấu phẩy.</FigmaText></View>
    <View style={s.jobRowBetween}><JobSectionTitle>Kỹ năng cốt lõi bắt buộc</JobSectionTitle><FigmaText style={s.jobTag}>Hard Skills</FigmaText></View>
    <JobSection><JobField label="Kỹ năng kỹ thuật" value={draft.skills} onChange={v => change('skills', v)} placeholder="Ví dụ: Python, PostgreSQL, Docker" multiline /><JobSkillList value={draft.skills} emptyText="Chưa nhập kỹ năng kỹ thuật." /></JobSection>
    <View style={s.jobRowBetween}><JobSectionTitle>Kỹ năng mềm & Phương pháp</JobSectionTitle><FigmaText style={s.jobTag}>Soft Skills</FigmaText></View>
    <JobSection><JobField label="Kỹ năng mềm" value={draft.softSkills} onChange={v => change('softSkills', v)} placeholder="Ví dụ: làm việc nhóm, giải quyết vấn đề" multiline /><JobSkillList value={draft.softSkills} emptyText="Chưa nhập kỹ năng mềm." /></JobSection>
    <View style={s.jobOptions}>
      <JobSectionTitle>Tùy chọn AI & SDG 8</JobSectionTitle>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: priority }} style={s.jobOption} onPress={() => setPriority(!priority)}><View style={[s.jobCheckbox, priority && s.jobCheckboxOn]}>{priority && <FigmaText style={s.jobCheck}>✓</FigmaText>}</View><View style={s.jobGrow}><FigmaText style={s.jobOptionTitle}>Ưu tiên chứng chỉ thực chiến</FigmaText><FigmaText style={s.jobBody}>Tùy chọn minh họa cho bản nháp.</FigmaText></View></Pressable>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: learning }} style={s.jobOption} onPress={() => setLearning(!learning)}><View style={[s.jobCheckbox, learning && s.jobCheckboxOn]}>{learning && <FigmaText style={s.jobCheck}>✓</FigmaText>}</View><View style={s.jobGrow}><FigmaText style={s.jobOptionTitle}>Gợi ý lộ trình đào tạo bù khuyết thiếu</FigmaText><FigmaText style={s.jobBody}>Tùy chọn minh họa, chưa có xử lý AI.</FigmaText></View></Pressable>
    </View>
    {note}
    <View style={s.jobActions}><View style={s.jobActionSmall}><JobAction label="Quay lại" onPress={() => navigate('employer-create-one')} secondary /></View><View style={s.jobActionLarge}><JobAction label="Xem trước tin tuyển dụng  →" onPress={() => navigate('employer-job-preview')} /></View></View>
  </>);
  if (page === 'employer-job-submit') return shell(<>
    <Header title="Xác nhận bản nháp" back={() => navigate('employer-job-preview')} />
    <View style={s.successHero}>
      <View style={s.successOuter}><View style={s.successInner}><Text style={s.successCheck}>✓</Text></View></View>
      <Text style={s.successBadge}>CAM KẾT SDG 8 • VIỆC LÀM THỎA ĐÁNG</Text>
      <Text style={s.successTitle}>Đã lưu tin trên Web</Text>
      <Text style={s.successBody}>Vị trí <Text style={s.link}>{draft.title || 'chưa có tiêu đề'}</Text> đang ở trạng thái {jobStatus}. Tin chỉ công khai sau khi Admin phê duyệt.</Text>
    </View>
    <Card>
      <Text style={s.cardTitle}>{draft.title || 'Chưa có bản nháp'}</Text>
      <View style={s.summaryRow}><Text style={s.label}>ĐỊA ĐIỂM & HÌNH THỨC</Text><Text style={s.body}>{draft.location || 'Chưa nhập'} • {draft.model}</Text></View>
      <View style={s.summaryRow}><Text style={s.label}>MỨC THU NHẬP</Text><Text style={s.body}>{draft.minimum || '—'} – {draft.maximum || '—'} VND</Text></View>
      <View style={s.summaryRow}><Text style={s.label}>KỸ NĂNG</Text><Text style={s.body}>{draft.skills || 'Chưa nhập'}</Text></View>
    </Card>
    <View style={s.matchPanel}><Text style={s.cardTitle}>Cấu hình năng lực</Text><Text style={s.body}>Các kỹ năng trên là nội dung bản nháp. Chưa có xử lý AI hay xét duyệt tự động.</Text></View>
    <Button label={submitting ? 'Đang gửi duyệt…' : 'Gửi tin tới hàng chờ Admin'} onPress={() => void requestApproval()} />
    <Button label="Xem trạng thái tin" onPress={() => navigate('employer-job-pending')} secondary />
    <Button label="Về Bảng điều khiển tuyển dụng" onPress={() => navigate('employer-dashboard')} secondary />
    <Button label="Tạo tin tuyển dụng khác" onPress={() => { setDraft({ ...emptyEmployerJob }); navigate('employer-create-one'); }} secondary />{note}
  </>);
  if (page === 'employer-job-pending') return shell(<>
    <Header title="Trạng thái tin tuyển dụng" back={() => navigate('employer-job-submit')} />
    <View style={s.pendingHero}><View style={s.pendingIcon}><Text style={s.pendingIconText}>◈</Text></View><Text style={s.pendingBadge}>{jobStatus === 'PENDING_APPROVAL' ? 'ĐÃ GỬI ADMIN DUYỆT' : jobStatus === 'PUBLISHED' ? 'ĐANG TUYỂN' : jobStatus === 'REJECTED' ? 'CẦN CHỈNH SỬA' : 'BẢN NHÁP WEB'}</Text><Text style={s.pendingTitle}>Trạng thái tin tuyển dụng</Text><Text style={s.pendingBody}>Trạng thái hiện tại được đọc từ CareerMatch Web.</Text></View>
    <JobSection><FigmaText style={s.jobTag}>{jobStatus}</FigmaText><JobSectionTitle>{savedDraft?.title || draft.title || 'Chưa có bản nháp'}</JobSectionTitle><FigmaText style={s.jobBody}>{savedDraft?.location || draft.location || 'Chưa có địa điểm'} • {savedDraft?.model || draft.model}</FigmaText><View style={s.summaryRow}><FigmaText style={s.jobLabel}>Mức thu nhập dự kiến</FigmaText><FigmaText style={s.jobBody}>{savedDraft?.minimum || draft.minimum || '—'} – {savedDraft?.maximum || draft.maximum || '—'} VND</FigmaText></View></JobSection>
    <JobSection><JobSectionTitle>Tiến trình xử lý trên Web</JobSectionTitle><View style={s.pendingStep}><View style={s.pendingStepNumber}><FigmaText style={s.pendingStepNumberText}>1</FigmaText></View><View style={s.pendingStepBody}><FigmaText style={s.jobLabel}>{jobStatus === 'PENDING_APPROVAL' ? 'Tin đã vào hàng chờ Admin' : jobStatus === 'PUBLISHED' ? 'Admin đã duyệt và tin đang tuyển' : jobStatus === 'REJECTED' ? 'Admin yêu cầu chỉnh sửa' : 'Tin vẫn đang ở bản nháp'}</FigmaText><FigmaText style={s.jobSubtle}>CareerMatch Web</FigmaText></View></View></JobSection>
    <View style={s.jobNotice}><FigmaText style={s.jobLabel}>Trạng thái công khai</FigmaText><FigmaText style={s.jobBody}>{jobStatus === 'PUBLISHED' ? 'Tin đã được Web công khai.' : 'Tin chưa công khai cho sinh viên.'}</FigmaText></View>
    <JobAction label="Chỉnh sửa lại thông tin" onPress={() => navigate('employer-job-edit')} secondary /><JobAction label="Xem chi tiết bản nháp" onPress={() => navigate('employer-job-detail')} /><Button label="Quay lại danh sách tin tuyển dụng" onPress={() => navigate('employer-jobs')} secondary />{note}
  </>);
  if (page === 'employer-job-detail') return shell(<>
    <Header title="Job Detail Employer" back={() => navigate('employer-jobs')} />
    <JobSection><FigmaText style={s.jobTag}>BẢN NHÁP TRONG PHIÊN • CHƯA ĐĂNG TUYỂN</FigmaText><FigmaText style={s.jobHeading}>{savedDraft?.title || draft.title || 'Không tìm thấy bản nháp'}</FigmaText><FigmaText style={s.jobBody}>Hạn nộp: {savedDraft?.deadline || draft.deadline || 'Chưa xác định'}</FigmaText><View style={s.jobMetadata}><FigmaText style={s.jobMetaText}>{savedDraft?.model || draft.model}</FigmaText><FigmaText style={s.jobMetaText}>{savedDraft?.location || draft.location || 'Chưa có địa điểm'}</FigmaText></View></JobSection>
    <View style={s.detailMetrics}>{['Hồ sơ đã nộp', 'AI Match', 'Lượt xem tin'].map(v => <View key={v} style={s.detailMetric}><FigmaText style={s.detailMetricValue}>—</FigmaText><FigmaText style={s.jobSubtle}>{v}</FigmaText></View>)}</View>
    <View style={s.jobActions}><View style={s.jobActionLarge}><JobAction label="Xem ứng viên" onPress={() => navigate('employer-candidates')} /></View><View style={s.jobActionSmall}><JobAction label="Sửa JD" onPress={() => { if (savedDraft) setDraft({ ...savedDraft }); navigate('employer-job-edit'); }} secondary /></View></View>
    <View style={s.detailTab}><FigmaText style={s.jobLabel}>Thông tin JD</FigmaText><FigmaText style={s.jobSubtle}>Trọng số AI</FigmaText><FigmaText style={s.jobSubtle}>Nguồn Talent</FigmaText></View>
    <JobSection><JobSectionTitle>Lương & Phúc lợi</JobSectionTitle><View style={s.summaryRow}><FigmaText style={s.jobLabel}>Thu nhập dự kiến</FigmaText><FigmaText style={s.jobBody}>{savedDraft?.minimum || draft.minimum || '—'} – {savedDraft?.maximum || draft.maximum || '—'} VND / tháng</FigmaText></View><FigmaText style={s.jobSubtle}>Phúc lợi chưa được khai báo.</FigmaText></JobSection>
    <JobSection><JobSectionTitle>Mô tả công việc</JobSectionTitle><FigmaText style={s.jobBody}>{savedDraft?.description || draft.description || 'Chưa có mô tả'}</FigmaText></JobSection>{note}
  </>);
  if (page === 'employer-job-edit') return shell(<>
    <Header title="Edit Job" back={() => { if (savedDraft) setDraft({ ...savedDraft }); navigate('employer-job-detail'); }} />
    <View style={s.jobPreviewRibbon}><View style={s.jobGrow}><FigmaText style={s.jobPreviewText}>CHẾ ĐỘ CẬP NHẬT TIN</FigmaText><FigmaText style={s.jobLabel}>{draft.title || 'Chưa có chức danh'}</FigmaText></View><FigmaText style={s.jobPreviewCode}>Bản nháp</FigmaText></View>
    <View style={s.jobNotice}><FigmaText style={s.jobLabel}>Thông tin trong phiên</FigmaText><FigmaText style={s.jobBody}>Thay đổi chưa được gửi lên hệ thống và không kích hoạt AI Matching.</FigmaText></View>
    <JobSection><View style={s.jobRowBetween}><JobSectionTitle>Thông tin cơ bản</JobSectionTitle><FigmaText style={s.jobSubtle}>Bước 1/3</FigmaText></View><JobField label="Chức danh công việc *" value={draft.title} onChange={v => change('title', v)} placeholder="Chức danh công việc" /><JobField label="Số lượng cần tuyển" value={draft.openings} onChange={v => change('openings', v)} placeholder="Chỉ tiêu" numeric /><JobField label="Hạn nhận hồ sơ" value={draft.deadline} onChange={v => change('deadline', v)} placeholder="Ngày hết hạn" /><View style={s.jobFieldRow}><View style={s.jobGrow}><JobField label="Thu nhập từ (VND)" value={draft.minimum} onChange={v => change('minimum', v)} placeholder="Mức tối thiểu" numeric /></View><View style={s.jobGrow}><JobField label="Thu nhập đến (VND)" value={draft.maximum} onChange={v => change('maximum', v)} placeholder="Mức tối đa" numeric /></View></View></JobSection>
    <JobSection><JobSectionTitle>Trọng số kỹ năng AI</JobSectionTitle><FigmaText style={s.jobSubtle}>Chưa có thuật toán tính trọng số.</FigmaText><JobField label="Kỹ năng cần thiết" value={draft.skills} onChange={v => change('skills', v)} placeholder="Kỹ năng" multiline /><JobSkillList value={draft.skills} emptyText="Chưa nhập kỹ năng." /></JobSection>
    <JobSection><JobSectionTitle>Mô tả & Yêu cầu</JobSectionTitle><JobField label="Mô tả công việc" value={draft.description} onChange={v => change('description', v)} placeholder="Mô tả công việc" multiline /></JobSection>
    <JobSection><JobSectionTitle>Trạng thái tin tuyển dụng</JobSectionTitle><View style={s.summaryRow}><FigmaText style={s.jobLabel}>Bản nháp cục bộ</FigmaText><FigmaText style={s.jobSubtle}>Chưa gửi duyệt hoặc đăng tuyển.</FigmaText></View></JobSection>
    <View style={s.jobActions}><View style={s.jobActionSmall}><JobAction label="Hủy thay đổi" onPress={() => { if (savedDraft) setDraft({ ...savedDraft }); navigate('employer-job-detail'); }} secondary /></View><View style={s.jobActionLarge}><JobAction label="Lưu & Cập nhật bản nháp" onPress={async () => { if (!draft.title.trim()) { Alert.alert('Thiếu thông tin', 'Nhập chức danh công việc.'); return; } const result = await persistDraft(); if (result) { setListRevision(value => value + 1); navigate('employer-job-detail'); } }} /></View></View>{note}
  </>);
  return shell(<>
    <EmployerHeader title="Job Preview" back={() => navigate('employer-create-two')} profile={() => navigate('employer-company')} />
    <View style={s.jobPreviewRibbon}><FigmaText style={s.jobPreviewText}>CHẾ ĐỘ XEM TRƯỚC (BẢN NHÁP)</FigmaText><FigmaText style={s.jobPreviewCode}>EM-10</FigmaText></View>
    <JobSection>
      <View style={s.jobRowBetween}><FigmaText style={s.jobHeading}>{draft.title || 'Chưa có chức danh'}</FigmaText><FigmaText style={s.jobTag}>Bản nháp</FigmaText></View>
      <FigmaText style={s.jobBody}>{draft.department || 'Doanh nghiệp'} • {draft.location || 'Chưa có địa điểm'} ({draft.model})</FigmaText>
      <View style={s.jobInfo}><FigmaText style={s.jobInfoText}>CAM KẾT VIỆC LÀM BỀN VỮNG (SDG 8)</FigmaText><FigmaText style={s.jobBody}>Thông tin do nhà tuyển dụng tự khai trong bản nháp.</FigmaText></View>
      <View style={s.jobMetadata}><FigmaText style={s.jobMetaText}>Hạn nộp: {draft.deadline || 'Chưa xác định'}</FigmaText><FigmaText style={s.jobMetaText}>Chỉ tiêu: {draft.openings || 'Chưa xác định'}</FigmaText><FigmaText style={s.jobMetaText}>{draft.type}</FigmaText></View>
      <FigmaText style={s.jobBody}>Lương: {draft.minimum || '—'} – {draft.maximum || '—'} VND</FigmaText>
    </JobSection>
    <JobSection>
      <JobSectionTitle>Ma trận đối soát năng lực tuyển dụng</JobSectionTitle>
      <FigmaText style={s.jobBody}>Kỹ năng trong bản nháp. Chưa có kết quả tính điểm AI hoặc trọng số.</FigmaText>
      <FigmaText style={s.jobLabel}>Kỹ năng kỹ thuật</FigmaText><JobSkillList value={draft.skills} emptyText="Chưa nhập kỹ năng." />
      <FigmaText style={s.jobLabel}>Kỹ năng mềm</FigmaText><JobSkillList value={draft.softSkills} emptyText="Chưa nhập kỹ năng mềm." />
    </JobSection>
    <JobSection><JobSectionTitle>Mô tả công việc & Cơ hội học tập</JobSectionTitle><FigmaText style={s.jobBody}>{draft.description || 'Chưa có mô tả.'}</FigmaText></JobSection>
    <JobSection><JobSectionTitle>Quyền lợi chuẩn việc làm bền vững</JobSectionTitle><FigmaText style={s.jobBody}>Thông tin quyền lợi chưa được khai báo trong bản nháp.</FigmaText></JobSection>
    <View style={s.jobNotice}><FigmaText style={s.jobBody}>Đây là bản nháp trong phiên, chưa gửi duyệt hoặc đăng tuyển.</FigmaText></View>
    <View style={s.jobActions}><View style={s.jobActionSmall}><JobAction label="Chỉnh sửa lại" onPress={() => navigate('employer-create-two')} secondary /></View><View style={s.jobActionLarge}><JobAction label="Lưu bản nháp và tiếp tục" onPress={() => { void persistDraft().then(result => { if (result) navigate('employer-job-submit'); }); }} /></View></View>
  </>);
}
const s = StyleSheet.create({
  pendingHero: { alignItems: 'center', gap: 10, paddingVertical: 12 }, pendingIcon: { width: 88, height: 88, borderRadius: 44, borderWidth: 5, borderColor: '#d4e3ff', backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, pendingIconText: { color: '#0051d5', fontSize: 38, fontWeight: '700' }, pendingBadge: { color: '#003a91', backgroundColor: '#dbe1ff', overflow: 'hidden', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 5, fontSize: 10, fontWeight: '700' }, pendingTitle: { textAlign: 'center', color: '#002549', fontSize: 22, lineHeight: 29, fontWeight: '700' }, pendingBody: { textAlign: 'center', color: '#43474f', fontSize: 13, lineHeight: 19 }, pendingStep: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' }, pendingStepNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e1e9ff', alignItems: 'center', justifyContent: 'center' }, pendingStepNumberText: { color: '#0051d5', fontWeight: '700' }, pendingStepBody: { flex: 1, backgroundColor: '#f2f4f6', borderRadius: 8, padding: 12, gap: 4 }, detailMetrics: { flexDirection: 'row', gap: 8 }, detailMetric: { flex: 1, minWidth: 0, backgroundColor: 'white', borderRadius: 12, padding: 12, gap: 4 }, detailMetricValue: { color: '#002549', fontSize: 22, fontWeight: '700' }, detailTab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#eceef0', borderRadius: 8, padding: 12, gap: 6 },
  jobSection: { backgroundColor: '#fff', padding: 16, borderRadius: 12, gap: 12 },
  jobSectionTitle: { color: '#002549', fontSize: 15, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  jobHeading: { color: '#002549', fontSize: 20, lineHeight: 28, fontWeight: '700', flexShrink: 1 },
  jobBody: { color: '#43474f', fontSize: 12, lineHeight: 18 },
  jobSubtle: { color: '#69727e', fontSize: 11, lineHeight: 16 },
  jobLabel: { color: '#191c1e', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  jobField: { gap: 6 },
  jobInput: { backgroundColor: '#f2f4f6', color: '#191c1e', borderRadius: 8, minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'RobotoFlex' },
  jobInputLong: { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
  jobFieldRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  jobRowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  jobGrow: { flex: 1 },
  jobChoices: { flexDirection: 'row', gap: 8 },
  jobChoice: { flex: 1, backgroundColor: '#eceef0', minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8, paddingHorizontal: 3 },
  jobChoiceActive: { backgroundColor: '#002549' },
  jobChoiceText: { color: '#43474f', fontSize: 11, textAlign: 'center' },
  jobChoiceActiveText: { color: '#fff' },
  jobProgress: { height: 6, backgroundColor: '#eceef0', borderRadius: 9, overflow: 'hidden' },
  jobProgressLabel: { color: '#0051d5', fontSize: 12, flexShrink: 1 },
  jobSdgBanner: { backgroundColor: '#004423', borderRadius: 12, padding: 16, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  jobSdgMark: { height: 40, width: 40, borderRadius: 20, backgroundColor: '#96f7b5', alignItems: 'center', justifyContent: 'center' },
  jobSdgMarkText: { color: '#004423', fontSize: 20, fontWeight: '700' },
  jobSdgTitle: { color: '#96f7b5', fontSize: 14, lineHeight: 20, fontWeight: '700', letterSpacing: 0.7 },
  jobSdgBody: { color: '#fff', fontSize: 12, lineHeight: 17, marginTop: 4 },
  jobInfo: { borderRadius: 10, backgroundColor: '#d9f8e4', padding: 12, gap: 4 },
  jobInfoText: { color: '#004423', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  jobActions: { flexDirection: 'row', gap: 8 },
  jobActionSmall: { flex: 2 },
  jobActionLarge: { flex: 4 },
  jobAction: { minHeight: 52, borderRadius: 9, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center', padding: 10 },
  jobActionSecondary: { backgroundColor: '#e5e8eb' },
  jobActionText: { color: '#fff', fontWeight: '700', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  jobActionSecondaryText: { color: '#002549' },
  jobStepLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  jobStepCircle: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center' },
  jobStepCircleText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  jobStepBadge: { color: '#358a5c', backgroundColor: '#e1f2e8', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3, fontSize: 10 },
  jobIntro: { gap: 4, paddingVertical: 4 },
  jobTag: { color: '#43474f', backgroundColor: '#eceef0', borderRadius: 4, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, flexShrink: 0 },
  jobSkills: { gap: 6 },
  jobSkillRow: { backgroundColor: '#f2f4f6', borderRadius: 8, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  jobSkillDot: { width: 8, height: 8, backgroundColor: '#0051d5', borderRadius: 4 },
  jobSkillText: { color: '#002549', fontSize: 12, fontWeight: '600', flex: 1 },
  jobOptions: { backgroundColor: '#eceef0', borderRadius: 12, padding: 16, gap: 10 },
  jobOption: { backgroundColor: '#fff', borderRadius: 8, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  jobOptionTitle: { color: '#002549', fontSize: 12, lineHeight: 17, fontWeight: '700' },
  jobCheckbox: { width: 17, height: 17, borderColor: '#75808d', borderWidth: 1, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  jobCheckboxOn: { backgroundColor: '#0051d5', borderColor: '#0051d5' },
  jobCheck: { color: '#fff', fontSize: 12, lineHeight: 15, fontWeight: '700' },
  jobPreviewRibbon: { backgroundColor: '#d4e3ff', borderRadius: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10 },
  jobPreviewText: { color: '#002549', fontSize: 10, fontWeight: '700', flexShrink: 1 },
  jobPreviewCode: { color: '#43474f', fontSize: 10, backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 8 },
  jobMetadata: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  jobMetaText: { color: '#43474f', fontSize: 11, backgroundColor: '#f2f4f6', borderRadius: 5, overflow: 'hidden', padding: 6 },
  jobNotice: { backgroundColor: '#e8edf5', borderRadius: 10, padding: 12 },
  successHero: { alignItems: 'center', gap: 12, paddingVertical: 12 }, successOuter: { width: 128, height: 128, borderRadius: 64, backgroundColor: '#e1e9ff', alignItems: 'center', justifyContent: 'center' }, successInner: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#002549', alignItems: 'center', justifyContent: 'center' }, successCheck: { fontSize: 36, color: '#96f7b5', fontWeight: '700' }, successBadge: { backgroundColor: '#96f7b5', color: '#004a29', borderRadius: 18, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, fontSize: 11, fontWeight: '700' }, successTitle: { color: '#002549', fontSize: 25, fontWeight: '700', textAlign: 'center' }, successBody: { color: '#434c58', fontSize: 14, lineHeight: 21, textAlign: 'center' }, summaryRow: { borderRadius: 8, padding: 12, gap: 4, backgroundColor: '#f0f2f4' }, matchPanel: { borderRadius: 12, padding: 16, gap: 6, backgroundColor: '#e7ebfd' }, safe: { flex: 1, backgroundColor: '#f7f9fb' }, flex: { flex: 1 }, content: { padding: 16, gap: 12, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', gap: 14 }, back: { color: '#002549', fontSize: 32 }, headerTitle: { flex: 1, color: '#002549', fontSize: 17, fontWeight: '700' }, headerIcon: { color: '#002549', fontSize: 22 }, hero: { backgroundColor: '#153b65', borderRadius: 12, padding: 18, gap: 6 }, heroCaption: { color: '#c4dcff', fontSize: 10 }, heroTitle: { color: '#fff', fontSize: 20, fontWeight: '700' }, heroBody: { color: '#c4dcff', fontSize: 12 }, card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, gap: 10 }, cardTitle: { color: '#002549', fontSize: 15, fontWeight: '700' }, heading: { color: '#002549', fontSize: 21, fontWeight: '700' }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 }, muted: { color: '#68727d', fontSize: 11 }, note: { color: '#68727d', fontSize: 11, lineHeight: 16 }, link: { color: '#0051d5', fontSize: 12, fontWeight: '700' }, field: { gap: 6 }, label: { color: '#232b33', fontSize: 12, fontWeight: '600' }, input: { backgroundColor: '#eef0f2', borderRadius: 8, minHeight: 46, paddingHorizontal: 12, color: '#172536', fontSize: 13 }, multiline: { minHeight: 100, textAlignVertical: 'top', paddingTop: 12 }, button: { minHeight: 48, borderRadius: 9, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center', padding: 10 }, buttonText: { color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }, secondary: { backgroundColor: '#e8ebef' }, secondaryText: { color: '#002549' }, choices: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, choice: { flexGrow: 1, backgroundColor: '#e9ebee', borderRadius: 7, padding: 10, alignItems: 'center' }, choiceSelected: { backgroundColor: '#002549' }, choiceText: { fontSize: 11, color: '#434c58' }, choiceSelectedText: { color: '#fff' }, pill: { backgroundColor: '#e7e9eb', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12 }, pillActive: { backgroundColor: '#0051d5' }, pillText: { fontSize: 11, fontWeight: '600', color: '#59616b' }, green: { backgroundColor: '#d9f8e4', borderRadius: 10, padding: 14, gap: 5 }, progress: { backgroundColor: '#e5e7eb', height: 6, borderRadius: 6 }, progressHalf: { width: '50%', height: 6, borderRadius: 6, backgroundColor: '#0051d5' }, progressFull: { width: '100%', height: 6, borderRadius: 6, backgroundColor: '#0051d5' }, preview: { backgroundColor: '#dbe8ff', color: '#003a91', fontSize: 11, padding: 10, borderRadius: 6 }, nav: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 15 }, navActive: { color: '#0051d5', fontWeight: '700', fontSize: 11 } });
