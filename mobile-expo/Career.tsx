import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Text from './theme/FigmaText';
import CareerLearning, { goals, LearningPage } from './CareerLearning';
import CareerAssessment, { AssessmentPage } from './CareerAssessment';
import CareerInterview, { InterviewPage } from './CareerInterview';
import { assessmentOrigin, interviewOrigin, learningOrigin, privacyOrigin } from './careerNavigation';

export type CareerPage = 'career-home' | 'career-skills' | 'career-gap' | 'career-missing' | 'career-priority' | LearningPage | AssessmentPage | InterviewPage;
type Props = { page: CareerPage; navigate: (page: CareerPage | 'student-home') => void; skills: string[]; priority: string[]; setPriority: React.Dispatch<React.SetStateAction<string[]>>; goalId: string; setGoalId: (id: string) => void; completed: string[]; setCompleted: React.Dispatch<React.SetStateAction<string[]>>; answers: Record<number, number>; setAnswers: React.Dispatch<React.SetStateAction<Record<number, number>>>; interviewAnswer: string; setInterviewAnswer: React.Dispatch<React.SetStateAction<string>>; interviewSubmitted: string; setInterviewSubmitted: React.Dispatch<React.SetStateAction<string>> };
const norm = (value: string) => value.trim().toLocaleLowerCase();

function Card({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  return onPress ? <Pressable onPress={onPress} style={s.card} accessibilityRole="button">{children}</Pressable> : <View style={s.card}>{children}</View>;
}
function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" style={[s.button, secondary && s.buttonSecondary]} onPress={onPress}><Text style={[s.buttonText, secondary && s.buttonTextSecondary]}>{title}  →</Text></Pressable>;
}
function Badge({ text, green = false }: { text: string; green?: boolean }) {
  return <View style={[s.badge, green && s.badgeGreen]}><Text style={[s.badgeText, green && s.badgeTextGreen]}>{text}</Text></View>;
}
function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return <Pressable onPress={onBack} accessibilityRole="button" style={s.backRow}><Text style={s.backArrow}>‹</Text><Text style={s.heading}>{title}</Text></Pressable>;
}
function Metric({ title, value, color = '#0051d5' }: { title: string; value: string; color?: string }) {
  return <View style={s.metric}><View style={[s.metricMark, { backgroundColor: color }]} /><Text style={[s.metricNumber, { color }]}>{value}</Text><Text style={s.metricLabel}>{title}</Text></View>;
}
function QuickTile({ glyph, title, note, onPress }: { glyph: string; title: string; note: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.tile}><View style={s.tileIcon}><Text style={s.tileGlyph}>{glyph}</Text></View><Text style={s.tileTitle}>{title}</Text><Text style={s.muted}>{note}</Text></Pressable>;
}

export default function Career({ page, navigate: navigateRoot, skills, priority, setPriority, goalId, setGoalId, completed, setCompleted, answers, setAnswers, interviewAnswer, setInterviewAnswer, interviewSubmitted, setInterviewSubmitted }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [missingOrigin, setMissingOrigin] = useState<'career-gap' | 'career-priority'>('career-gap');
  const [assessmentBack, setAssessmentBack] = useState<CareerPage>('career-home');
  const [interviewBack, setInterviewBack] = useState<CareerPage>('career-home');
  const [resourceBack, setResourceBack] = useState<CareerPage>('career-resources');
  const [goalBack, setGoalBack] = useState<CareerPage>('career-home');
  const [roadmapBack, setRoadmapBack] = useState<CareerPage>('career-home');
  const [resourceId, setResourceId] = useState<string | null>(null);
  const navigate = (next: CareerPage | 'student-home') => {
    if (next === 'assessment-intro') setAssessmentBack(current => assessmentOrigin(page, current));
    if (next === 'career-interview') setInterviewBack(current => interviewOrigin(page, current));
    if (next === 'career-resource') setResourceBack(current => learningOrigin(page, current, ['career-home', 'career-resources']));
    if (next === 'career-goals') setGoalBack(current => learningOrigin(page, current, ['career-home', 'career-resource']));
    if (next === 'career-roadmap') setRoadmapBack(current => learningOrigin(page, current, ['career-home', 'career-priority', 'career-goal-detail']));
    navigateRoot(next);
  };
  const [privacyBack, setPrivacyBack] = useState<CareerPage>('career-home');
  const navigateInterview = (next: CareerPage) => {
    if (next === 'career-privacy') setPrivacyBack(current => privacyOrigin(page, current));
    navigate(next);
  };
  const goal = goals.find(x => x.id === goalId);
  const required = goal?.skills ?? [];
  const has = (skill: string) => skills.some(value => norm(value) === norm(skill));
  const missing = required.filter(skill => !has(skill));
  const matched = required.length - missing.length;
  const roadmapIds = ['foundation', 'practice', 'quality', 'interview'];
  const roadmapCompleted = roadmapIds.filter(id => completed.includes(id));
  const roadmapNext = roadmapIds.find(id => !completed.includes(id));
  const select = (skill: string) => { setSelected(skill); setMissingOrigin(page === 'career-priority' ? 'career-priority' : 'career-gap'); navigate('career-missing'); };
  const togglePriority = (skill: string) => setPriority(old => old.includes(skill) ? old.filter(x => x !== skill) : [...old, skill]);

  return <>
    {page === 'career-home' && <>
      <View style={s.hero}>
        <Badge text="CẬP NHẬT TRONG PHIÊN" green />
        <Text style={s.heroTitle}>Chào bạn, sẵn sàng nâng tầm sự nghiệp!</Text>
        <Text style={s.heroText}>Mục tiêu: <Text style={s.heroStrong}>{goal?.title ?? 'Chưa chọn'}</Text></Text>
        <Pressable accessibilityRole="button" onPress={() => navigate('career-goals')}><Text style={s.heroLink}>Thay đổi mục tiêu  →</Text></Pressable>
      </View>
      <Card onPress={() => navigate('career-skills')}>
        <View style={s.rowBetween}><View style={s.grow}><Text style={s.caption}>HỒ SƠ KỸ NĂNG</Text><Text style={s.heading}>Mức phù hợp mục tiêu</Text></View><Badge text="Trong phiên" /></View>
        <View style={s.readinessRow}><View style={s.ring}><Text style={s.ringNumber}>{matched}/{required.length}</Text><Text style={s.ringLabel}>kỹ năng trùng</Text></View><View style={s.grow}><View style={s.inset}><Text style={s.body}>{required.length ? `Đã có ${matched} trên ${required.length} kỹ năng tham khảo của mục tiêu.` : 'Chọn mục tiêu để xem kỹ năng tham khảo.'}</Text></View><Text style={s.muted}>Đối chiếu tên kỹ năng đã nhập; không phải điểm AI.</Text><View style={s.track}><View style={[s.fill, { width: required.length ? `${matched / required.length * 100}%` : '0%' }]} /></View></View></View>
      </Card>
      <View style={s.metrics}><Metric value={String(skills.length)} title="Kỹ năng trong hồ sơ" color="#117248" /><Metric value={String(missing.length)} title="Kỹ năng mục tiêu còn thiếu" color="#ba1a1a" /><Metric value={`${roadmapCompleted.length}/4`} title="Chặng tự đánh dấu" /></View>
      <View style={s.sdgPanel}><View style={s.sdgMark}><Text style={s.sdgMarkText}>8</Text></View><View style={s.grow}><Text style={s.sdgTitle}>SDG 8 Focus · Việc làm bền vững</Text><Text style={s.sdgText}>Phát triển kỹ năng và định hướng nghề nghiệp.</Text></View></View>
      <Card><View style={s.rowBetween}><View style={s.grow}><Badge text="GỢI Ý MINH HỌA" green /><Text style={s.heading}>Học liệu cho mục tiêu</Text></View><Image source={require('./assets/career/docker.jpg')} resizeMode="cover" style={s.learningImage} /></View><Text style={s.label}>Docker 101 cho sinh viên CNTT</Text><Text style={s.muted}>Học liệu mẫu · Docker & Containerization</Text><Text style={s.body}>Nội dung gợi ý theo mục tiêu nghề nghiệp đã chọn. Tiến độ học chưa được theo dõi.</Text><Button title="Xem học liệu" onPress={() => { setResourceId('docker'); navigate('career-resource'); }} /></Card>
      <Card><View style={s.rowBetween}><View style={s.grow}><Text style={s.heading}>Lộ trình nghề nghiệp</Text><Text style={s.muted}>Các chặng mẫu theo mục tiêu</Text></View><Pressable accessibilityRole="button" onPress={() => navigate('career-roadmap')}><Text style={s.link}>Chi tiết  →</Text></Pressable></View><View style={s.track}><View style={[s.fill, { width: `${roadmapCompleted.length / 4 * 100}%` }]} /></View><Text style={s.muted}>Bạn đã tự đánh dấu {roadmapCompleted.length} trên 4 chặng trong phiên.</Text>{['foundation', 'practice', 'quality'].map((id, index) => { const done = roadmapCompleted.includes(id); const current = roadmapNext === id; return <View key={id} style={s.roadmapPreview}><View style={[s.roadmapDot, done && s.roadmapDone, current && s.roadmapCurrent]}><Text style={s.roadmapDotText}>{done ? '✓' : String(index + 1)}</Text></View><View style={s.grow}><Text style={s.label}>{['Nền tảng', 'Thực hành', 'Kiểm thử & hoàn thiện'][index]}</Text><Text style={s.muted}>{done ? 'Đã tự đánh dấu hoàn thành' : current ? 'Chặng tiếp theo' : 'Chưa bắt đầu'}</Text></View><Text style={[s.roadmapState, done && s.roadmapStateDone]}>{done ? 'Xong' : current ? 'Tiếp' : 'Sau'}</Text></View>; })}<Button title="Mở lộ trình" secondary onPress={() => navigate('career-roadmap')} /></Card>
      <View style={s.rowBetween}><Text style={s.sectionHeading}>Khám phá nhanh</Text><Text style={s.muted}>Lối tắt</Text></View><View style={s.grid}>
        <QuickTile glyph="✓" title="Kiểm tra kỹ năng" note="Bài đánh giá demo" onPress={() => navigate('assessment-intro')} />
        <QuickTile glyph="⌁" title="Lộ trình học" note="Theo mục tiêu" onPress={() => navigate('career-roadmap')} />
        <QuickTile glyph="▤" title="Tài nguyên học tập" note="Nội dung minh họa" onPress={() => navigate('career-resources')} />
        <QuickTile glyph="✦" title="Luyện phỏng vấn" note="Thực hành demo" onPress={() => navigate('career-interview')} />
      </View>
      <Text style={s.demo}>Dữ liệu và trạng thái trên trang này chỉ lưu trong phiên; chưa kết nối dịch vụ AI.</Text><Text style={s.link} onPress={() => navigateInterview('career-privacy')}>Giới hạn AI và quyền riêng tư</Text>
    </>}

    {page === 'career-skills' && <>
      <Header title="Tổng quan kỹ năng" onBack={() => navigate('career-home')} />
      <Card><View style={s.rowBetween}><Badge text="SDG 8: VIỆC LÀM THỎA ĐÁNG" green /><Text style={s.muted}>Trong phiên</Text></View><View style={s.readinessRow}><View style={s.ring}><Text style={s.ringNumber}>{skills.length}</Text><Text style={s.ringLabel}>kỹ năng</Text></View><View style={s.grow}><Text style={s.caption}>HỒ SƠ KỸ NĂNG</Text><Text style={s.heading}>Kỹ năng của bạn</Text><Text style={s.body}>Danh sách lấy từ hồ sơ trong phiên. Chưa có điểm đánh giá AI.</Text></View></View></Card>
      <View style={s.rowBetween}><Text style={s.sectionHeading}>Các nhóm năng lực</Text><Text style={s.muted}>Chưa đánh giá</Text></View>
      {['Kỹ năng lập trình cốt lõi','Cơ sở dữ liệu & phân tán','DevOps & điện toán đám mây','Kỹ năng mềm & làm việc nhóm'].map((category,index)=><Card key={category}><View style={s.rowBetween}><View style={[s.categoryIcon,{backgroundColor:index===2?'#ffe1df':'#dbe1ff'}]}><Text style={s.categoryGlyph}>{['⌘','▤','◇','♙'][index]}</Text></View><View style={s.grow}><Text style={s.label}>{category}</Text><Text style={s.muted}>Chưa có đánh giá theo nhóm</Text></View><Text style={s.muted}>—</Text></View><View style={s.track}/></Card>)}
      <View style={s.hero}><Text style={s.captionLight}>GỢI Ý PHÁT TRIỂN</Text><Text style={s.heroTitle}>Khám phá kỹ năng cần bổ sung</Text><Text style={s.heroText}>Đối chiếu tên kỹ năng trong hồ sơ với mục tiêu mẫu. Kết quả không đánh giá năng lực hay dự đoán cơ hội tuyển dụng.</Text><Button title="Xem khoảng trống kỹ năng" onPress={() => navigate('career-gap')} /></View>
      <View style={s.rowBetween}><Text style={s.sectionHeading}>Chi tiết các kỹ năng</Text><Text style={s.caption}>{skills.length} kỹ năng</Text></View>
      {skills.length ? skills.map(skill => <Card key={skill}><View style={s.rowBetween}><View style={s.grow}><Text style={s.label}>{skill}</Text><Text style={s.muted}>Tự nhập trong hồ sơ</Text></View><Badge text={required.some(item => norm(item) === norm(skill)) ? 'Theo mục tiêu' : 'Hồ sơ'} /></View></Card>) : <Card><Text style={s.body}>Bạn chưa nhập kỹ năng trong hồ sơ.</Text><Text style={s.link} onPress={() => navigate('student-home')}>Quay lại hồ sơ để bổ sung</Text></Card>}
      <Button title="Làm bài đánh giá demo" onPress={() => navigate('assessment-intro')} /><Button title="Xem thứ tự ưu tiên" secondary onPress={() => navigate('career-priority')} />
    </>}

    {page === 'career-gap' && <>
      <Header title="Tổng hợp khoảng trống" onBack={() => navigate('career-skills')} />
      <Card><Text style={s.caption}>ĐỐI SÁNH NĂNG LỰC MẪU</Text><Text style={s.heading}>{goal?.title ?? 'Chưa chọn mục tiêu'}</Text><Text style={s.body}>Danh sách yêu cầu minh họa</Text></Card>
      <Card><Text style={s.caption}>KỸ NĂNG THEO MỤC TIÊU</Text><Text style={s.bigNumber}>{matched}/{required.length}</Text><View style={s.track}><View style={[s.fill, { width: required.length ? `${matched / required.length * 100}%` : '0%' }]} /></View><Text style={s.muted}>Đối chiếu tên kỹ năng với hồ sơ trong phiên.</Text></Card>
      <View style={s.hero}><Text style={s.captionLight}>PHÂN TÍCH MINH HỌA</Text><Text style={s.heroText}>Còn {missing.length} kỹ năng chưa tìm thấy trong hồ sơ. Không đánh giá cấp độ hoặc độ phù hợp tuyển dụng.</Text></View>
      <View style={s.rowBetween}><Text style={s.sectionHeading}>Chi tiết khoảng trống</Text><Text style={s.muted}>{missing.length} kỹ năng</Text></View>
      {missing.length ? missing.map((skill, index) => <Card key={skill}><View style={s.rowBetween}><Badge text={`Kỹ năng ${index + 1}`} /><Text style={s.caption}>CHƯA CÓ</Text></View><Text style={s.heading}>{skill}</Text><Text style={s.body}>Chưa tìm thấy tên kỹ năng trong hồ sơ phiên này.</Text><Button title="Xem chi tiết" secondary onPress={() => select(skill)} /></Card>) : <Card><Text style={s.body}>Đã tìm thấy đủ các tên kỹ năng trong mẫu.</Text></Card>}
      <Button title="Xem thứ tự ưu tiên" onPress={() => navigate('career-priority')} />
    </>}

    {page === 'career-missing' && (selected && required.includes(selected) ? <>
      <Header title="Chi tiết kỹ năng" onBack={() => navigate(missingOrigin)} />
      <View style={s.hero}><Badge text="KỸ NĂNG TRONG MẪU" /><Text style={s.heroTitle}>{selected}</Text><Text style={s.heroText}>{has(selected) ? 'Đã có trong hồ sơ phiên này' : 'Chưa tìm thấy trong hồ sơ phiên này'}</Text></View>
      <Card><Text style={s.heading}>Đối chiếu năng lực</Text><Text style={s.body}>Yêu cầu công việc là ví dụ; cần tự xác minh mức độ và nội dung học phù hợp.</Text></Card>
      <Card><Text style={s.heading}>Gợi ý các bước học</Text><Text style={s.body}>1. Tìm hiểu kiến thức nền tảng{'\n'}2. Thực hành với một dự án nhỏ{'\n'}3. Tự đánh giá và cập nhật hồ sơ</Text></Card>
      <Button title={priority.includes(selected) ? 'Bỏ khỏi danh sách ưu tiên' : 'Thêm vào danh sách ưu tiên'} onPress={() => togglePriority(selected)} /><Button title="Xem tài nguyên học tập" secondary onPress={() => navigate('career-resources')} /><Button title="Tự đánh giá kỹ năng demo" secondary onPress={() => navigate('assessment-intro')} />
    </> : <Card><Text style={s.heading}>Không tìm thấy kỹ năng.</Text><Text style={s.link} onPress={() => navigate('career-gap')}>Quay lại</Text></Card>)}

    {page === 'career-priority' && <>
      <Header title="Ưu tiên kỹ năng" onBack={() => navigate('career-gap')} /><View style={s.hero}><Badge text="SDG 8: Việc làm thỏa đáng" green /><Text style={s.heroTitle}>Ưu tiên phát triển kỹ năng</Text><Text style={s.heroText}>Danh sách gợi ý minh họa, không phải dự đoán AI.</Text></View>
      <View style={s.rowBetween}><Text style={s.sectionHeading}>Kỹ năng theo mục tiêu</Text><Badge text={`${priority.length} đã chọn`} /></View>
      {required.map((skill, index) => <Card key={skill}><View style={s.rowBetween}><Badge text={`KỸ NĂNG ${index + 1}`} /><Text style={s.muted}>{has(skill) ? 'Đã có trong hồ sơ' : 'Chưa có trong hồ sơ'}</Text></View><Text style={s.heading}>{skill}</Text><View style={s.rowBetween}><Text style={s.link} onPress={() => select(skill)}>Xem chi tiết  ›</Text><Text style={s.link} onPress={() => togglePriority(skill)}>{priority.includes(skill) ? '✓ Đã thêm' : '+ Thêm ưu tiên'}</Text></View></Card>)}
      <Text style={s.demo}>Lựa chọn lưu trong phiên. Chưa tạo lộ trình trên máy chủ.</Text><Button title="Xem lộ trình" onPress={() => navigate('career-roadmap')} />
    </>}

    {(page === 'career-resources' || page === 'career-resource' || page === 'career-goals' || page === 'career-goal-detail' || page === 'career-roadmap') && <CareerLearning page={page} navigate={navigate} resourceId={resourceId} setResourceId={setResourceId} resourceBack={resourceBack} goalBack={goalBack} roadmapBack={roadmapBack} goalId={goalId} setGoalId={setGoalId} completed={completed} setCompleted={setCompleted} />}
    {(page === 'career-milestones' || page === 'career-milestone-detail' || page === 'career-progress' || page === 'assessment-intro' || page === 'assessment-question' || page === 'assessment-result') && <CareerAssessment page={page} navigate={navigate} assessmentBack={assessmentBack} completed={completed} setCompleted={setCompleted} answers={answers} setAnswers={setAnswers} />}
    {page === 'assessment-result' && <Button title="Luyện phỏng vấn demo" onPress={() => navigate('career-interview')} />}
    {(page === 'career-interview' || page === 'interview-question' || page === 'interview-feedback' || page === 'career-privacy') && <CareerInterview page={page} navigate={navigateInterview} privacyBack={privacyBack} interviewBack={interviewBack} answer={interviewAnswer} setAnswer={setInterviewAnswer} submitted={interviewSubmitted} setSubmitted={setInterviewSubmitted} />}
  </>;
}

const s = StyleSheet.create({
  categoryIcon: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  categoryGlyph: { fontSize: 18, color: '#0051d5', fontWeight: '700' },
  card: { padding: 16, backgroundColor: '#fff', borderRadius: 12, gap: 12, shadowColor: '#000', shadowOpacity: .05, shadowRadius: 2, elevation: 1 },
  hero: { padding: 16, backgroundColor: '#002549', borderRadius: 12, gap: 8 },
  heroTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#fff' },
  heroText: { fontSize: 12, lineHeight: 18, color: '#c5d6ed' },
  heroStrong: { color: '#fff', fontWeight: '700' }, heroLink: { color: '#b7d0ff', fontSize: 12, fontWeight: '600' },
  captionLight: { fontSize: 11, color: '#85a6d6', fontWeight: '700' },
  caption: { fontSize: 11, color: '#0051d5', fontWeight: '700', letterSpacing: .4 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: '#002549' },
  sectionHeading: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: '#002549' },
  label: { fontSize: 14, fontWeight: '700', color: '#002549' },
  body: { fontSize: 12, lineHeight: 18, color: '#43474f' }, muted: { fontSize: 11, lineHeight: 16, color: '#68717a' },
  demo: { fontSize: 11, lineHeight: 16, color: '#73777f' }, link: { fontSize: 12, color: '#0051d5', fontWeight: '700' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, backArrow: { fontSize: 28, lineHeight: 32, color: '#002549' },
  button: { minHeight: 44, paddingHorizontal: 12, backgroundColor: '#0051d5', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buttonSecondary: { backgroundColor: '#edf1f6' }, buttonText: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center' }, buttonTextSecondary: { color: '#002549' },
  badge: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 9, backgroundColor: '#dbe1ff', borderRadius: 999 }, badgeGreen: { backgroundColor: '#96f7b5' },
  badgeText: { fontSize: 10, color: '#003479', fontWeight: '700' }, badgeTextGreen: { color: '#00522c' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, grow: { flex: 1, gap: 5 },
  readinessRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ring: { height: 92, width: 92, borderRadius: 46, borderWidth: 8, borderColor: '#0051d5', alignItems: 'center', justifyContent: 'center' },
  ringNumber: { color: '#002549', fontWeight: '700', fontSize: 25, lineHeight: 29 }, ringLabel: { fontSize: 10, color: '#43474f' },
  inset: { backgroundColor: '#f1f3f5', borderRadius: 8, padding: 8 },
  track: { height: 6, backgroundColor: '#e6e8ea', borderRadius: 4, overflow: 'hidden' }, fill: { height: 6, backgroundColor: '#0051d5', borderRadius: 4 }, bigNumber: { fontSize: 24, color: '#002549', fontWeight: '700' },
  metrics: { flexDirection: 'row', gap: 8 }, metric: { flex: 1, minHeight: 105, backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 4 }, metricMark: { width: 14, height: 14, borderRadius: 4 }, metricNumber: { fontSize: 20, fontWeight: '700' }, metricLabel: { color: '#43474f', fontSize: 10, lineHeight: 14 },
  sdgPanel: { backgroundColor: '#004423', borderRadius: 12, padding: 14, gap: 12, flexDirection: 'row', alignItems: 'center' }, sdgMark: { width: 38, height: 38, borderRadius: 9, backgroundColor: '#96f7b5', alignItems: 'center', justifyContent: 'center' }, sdgMarkText: { color: '#00522c', fontSize: 18, fontWeight: '800' }, sdgTitle: { color: '#96f7b5', fontSize: 12, fontWeight: '700' }, sdgText: { color: '#fff', fontSize: 11, lineHeight: 16, marginTop: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, tile: { width: '48%', minHeight: 112, backgroundColor: '#fff', padding: 12, borderRadius: 12, gap: 5 }, tileIcon: { width: 28, height: 28, borderRadius: 7, backgroundColor: '#dbe7ff', alignItems: 'center', justifyContent: 'center', marginBottom: 2 }, tileGlyph: { color: '#0051d5', fontSize: 16, fontWeight: '700' }, tileTitle: { color: '#002549', fontWeight: '700', fontSize: 12 },
  learningImage: { width: 58, height: 58, borderRadius: 10 }, roadmapPreview: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e4e8ed', paddingVertical: 4 }, roadmapDot: { width: 27, height: 27, borderRadius: 14, backgroundColor: '#e6e8ea', alignItems: 'center', justifyContent: 'center' }, roadmapDone: { backgroundColor: '#27a66a' }, roadmapCurrent: { backgroundColor: '#0051d5' }, roadmapDotText: { color: '#fff', fontSize: 11, fontWeight: '700' }, roadmapState: { color: '#68717a', fontSize: 10, fontWeight: '600' }, roadmapStateDone: { color: '#117248' },
});
