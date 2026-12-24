import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Text from './theme/FigmaText';
import type { CareerPage } from './Career';

export type LearningPage = 'career-resources' | 'career-resource' | 'career-goals' | 'career-goal-detail' | 'career-roadmap';
export type CareerGoal = { id: string; title: string; subtitle: string; description: string; skills: string[] };
type Resource = { id: string; title: string; provider: string; skill: string; duration: string; description: string };
export const goals: CareerGoal[] = [
  { id: 'backend', title: 'Backend Developer', subtitle: 'Intern / Fresher', description: 'Xây dựng API, dịch vụ phía máy chủ và làm việc với cơ sở dữ liệu.', skills: ['Python', 'PostgreSQL', 'Docker & Containerization', 'CI/CD Pipeline', 'Unit Test với PyTest / Mocking'] },
  { id: 'data', title: 'Data Analyst', subtitle: 'Intern / Fresher', description: 'Phân tích dữ liệu và xây dựng báo cáo hỗ trợ quyết định.', skills: ['Python', 'SQL', 'Data Visualization', 'Statistics', 'Power BI'] },
  { id: 'cloud', title: 'Cloud Engineer', subtitle: 'Intern / Fresher', description: 'Vận hành hạ tầng cloud và tự động hóa triển khai.', skills: ['Linux', 'Docker & Containerization', 'AWS', 'Networking', 'CI/CD Pipeline'] },
];
const resources: Resource[] = [
  { id: 'docker', title: 'Docker 101 cho sinh viên CNTT', provider: 'FPT Software Academy', skill: 'Docker & Containerization', duration: '2.5 giờ', description: 'Tìm hiểu container, Dockerfile và đóng gói ứng dụng backend nhỏ.' },
  { id: 'pytest', title: 'Thực chiến PyTest & Mocking', provider: 'Vietnam Open Source Lab', skill: 'Unit Test với PyTest / Mocking', duration: '3 giờ', description: 'Viết unit test, mock dependency và kiểm tra API trong dự án Python.' },
  { id: 'cicd', title: 'CI/CD căn bản với GitHub Actions', provider: 'F-Code & GDSC HCMC', skill: 'CI/CD Pipeline', duration: '4 giờ', description: 'Tạo workflow kiểm thử và triển khai tự động cho ứng dụng mẫu.' },
  { id: 'postgres', title: 'PostgreSQL Query Optimization', provider: 'Khoa CNTT · ĐH Bách Khoa', skill: 'PostgreSQL', duration: '5 giờ', description: 'Ôn tập truy vấn, index và nguyên tắc tối ưu cơ sở dữ liệu.' },
];
const pictures: Record<string, number> = {
  docker: require('./assets/career/docker.jpg'),
  pytest: require('./assets/career/pytest.jpg'),
  cicd: require('./assets/career/cicd.jpg'),
  postgres: require('./assets/career/postgres.jpg'),
};
const steps = [
  { id: 'foundation', title: 'Chặng 1: Nền tảng', description: 'Ôn tập kiến thức nền tảng và cơ sở dữ liệu.' },
  { id: 'practice', title: 'Chặng 2: Thực hành', description: 'Áp dụng kỹ năng vào dự án mẫu.' },
  { id: 'quality', title: 'Chặng 3: Kiểm thử & hoàn thiện', description: 'Kiểm tra, cải tiến và ghi lại kết quả.' },
  { id: 'interview', title: 'Chặng 4: Phỏng vấn', description: 'Chuẩn bị hồ sơ và luyện tập phỏng vấn.' },
];
type ReturnPage = CareerPage;
type Props = { page: LearningPage; navigate: (page: ReturnPage) => void; resourceId: string | null; setResourceId: (id: string) => void; resourceBack: ReturnPage; goalBack: ReturnPage; roadmapBack: ReturnPage; goalId: string; setGoalId: (id: string) => void; completed: string[]; setCompleted: React.Dispatch<React.SetStateAction<string[]>> };
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) { return <Pressable accessibilityRole="button" style={[s.button, secondary && s.secondary]} onPress={onPress}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}  →</Text></Pressable>; }
function Header({ title, onPress }: { title: string; onPress: () => void }) { return <Pressable accessibilityRole="button" style={s.header} onPress={onPress}><Text style={s.back}>‹</Text><Text style={s.heading}>{title}</Text></Pressable>; }
function Tag({ children, green = false }: { children: React.ReactNode; green?: boolean }) { return <View style={[s.tag, green && s.tagGreen]}><Text style={[s.tagText, green && s.tagTextGreen]}>{children}</Text></View>; }

export default function CareerLearning({ page, navigate, resourceId, setResourceId, resourceBack, goalBack, roadmapBack, goalId, setGoalId, completed, setCompleted }: Props) {
  const [resourceFilter, setResourceFilter] = useState<'Tất cả' | 'Docker' | 'Kiểm thử' | 'CI/CD' | 'Cơ sở dữ liệu'>('Tất cả');
  const goal = goals.find(x => x.id === goalId);
  const resource = resources.find(x => x.id === resourceId);
  const openResource = (id: string) => { setResourceId(id); navigate('career-resource'); };
  const toggle = (id: string) => setCompleted(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const count = steps.filter(step => completed.includes(step.id)).length;
  const nextStep = steps.find(step => !completed.includes(step.id))?.id;
  const filteredResources = resources.filter(item => resourceFilter === 'Tất cả' || (resourceFilter === 'Docker' && item.id === 'docker') || (resourceFilter === 'Kiểm thử' && item.id === 'pytest') || (resourceFilter === 'CI/CD' && item.id === 'cicd') || (resourceFilter === 'Cơ sở dữ liệu' && item.id === 'postgres'));

  return <>
    {page === 'career-resources' && <>
      <Header title="Kho học liệu" onPress={() => navigate('career-home')} />
      <Card><View style={s.rowBetween}><Tag green>SDG 8 Aligned</Tag><Tag>Nội dung demo</Tag></View><Text style={s.heading}>Kho Học Liệu Cá Nhân Hóa</Text><Text style={s.body}>Danh sách khóa học dưới đây là nội dung demo, chưa kết nối nền tảng học tập.</Text><View style={s.inset}><Text style={s.label}>Kỹ năng theo mục tiêu</Text><Text style={s.muted}>{goal?.skills.join(' · ') ?? 'Chưa chọn mục tiêu'}</Text></View></Card>
      <View style={s.filterRow}>{(['Tất cả','Docker','Kiểm thử','CI/CD','Cơ sở dữ liệu'] as const).map(filter=><Pressable key={filter} accessibilityRole="radio" accessibilityState={{checked:resourceFilter===filter}} onPress={()=>setResourceFilter(filter)} style={[s.filterChip,resourceFilter===filter&&s.filterActive]}><Text style={[s.filterText,resourceFilter===filter&&s.filterActiveText]}>{filter}</Text></Pressable>)}</View>
      <View style={s.sectionRow}><Text style={s.section}>Tài nguyên học tập</Text><Tag>{filteredResources.length} học liệu</Tag></View>
      {filteredResources.map(item => <Card key={item.id}><View style={s.rowBetween}><Tag>Học liệu minh họa</Tag><Tag green>Nội dung demo</Tag></View><View style={s.resourceRow}><Image source={pictures[item.id]} style={s.resourceImage} /><View style={s.flex}><Text style={s.label}>{item.title}</Text><Text style={s.caption}>{item.provider}</Text><Text style={s.muted}>{item.duration} · {item.skill}</Text></View></View><Text style={s.body}>{item.description}</Text><Button title="Xem khóa học" secondary onPress={() => openResource(item.id)} /></Card>)}
      <View style={s.green}><Text style={s.greenTitle}>Cam kết SDG 8 vì tương lai người học</Text><Text style={s.greenText}>Tài nguyên trong phiên này là nội dung minh họa; hãy tự kiểm tra thông tin học liệu trước khi đăng ký.</Text></View>
    </>}

    {page === 'career-resource' && (resource ? <>
      <Header title="Chi tiết học liệu" onPress={() => navigate(resourceBack)} />
      <Image source={pictures[resource.id]} style={s.detailImage} /><View style={s.resourceTitle}><Tag>Nội dung minh họa</Tag><Text style={s.bigTitle}>{resource.title}</Text><Text style={s.muted}>{resource.provider} · {resource.duration}</Text></View>
      <View style={s.hero}><Text style={s.heroCaption}>KỸ NĂNG TRONG HỌC LIỆU</Text><Text style={s.heroTitle}>Kỹ năng tham khảo</Text><Text style={s.heroText}>{resource.skill}</Text><Text style={s.heroText}>Nội dung mô phỏng, không có đánh giá AI thực tế.</Text></View>
      <Card><Text style={s.heading}>Nội dung minh họa</Text><Text style={s.body}>{resource.description}</Text></Card>
      <View style={s.sectionRow}><Text style={s.section}>Lộ trình bài học</Text><Text style={s.caption}>Nội dung mẫu</Text></View>
      {['Kiến thức nền tảng', 'Thực hành', 'Ôn tập'].map((title, index) => <Card key={title}><View style={s.stepRow}><View style={s.number}><Text style={s.numberText}>0{index + 1}</Text></View><View style={s.flex}><Text style={s.label}>{title}</Text><Text style={s.muted}>Học phần minh họa</Text></View></View></Card>)}
      <Text style={s.demo}>Bản demo không đăng ký khóa học hay cấp chứng chỉ.</Text><Button title="Xem mục tiêu nghề nghiệp" onPress={() => navigate('career-goals')} />
    </> : <Card><Text style={s.heading}>Không tìm thấy học liệu.</Text><Text style={s.link} onPress={() => navigate('career-resources')}>Quay lại danh sách</Text></Card>)}

    {page === 'career-goals' && <>
      <Header title="Chọn mục tiêu nghề nghiệp" onPress={() => navigate(goalBack)} />
      <View style={s.hero}><Tag green>ĐỊNH HƯỚNG NGHỀ NGHIỆP</Tag><Text style={s.heroTitle}>Tái cấu trúc lộ trình nghề nghiệp</Text><Text style={s.heroText}>Chọn một mục tiêu mẫu để xem kỹ năng liên quan.</Text></View>
      <View style={s.sectionRow}><Text style={s.section}>Vị trí đề xuất phù hợp</Text><Tag>{goals.length} mục tiêu</Tag></View>
      {goals.map(item => <Pressable key={item.id} onPress={() => { setGoalId(item.id); navigate('career-goal-detail'); }} accessibilityRole="button" style={[s.goalCard, goalId === item.id && s.selectedGoal]}><View style={s.rowBetween}><View style={s.flex}><Text style={s.heading}>{item.title}</Text><Text style={s.muted}>{item.subtitle}</Text></View><View style={[s.radio, goalId === item.id && s.radioSelected]}>{goalId === item.id && <Text style={s.radioTick}>✓</Text>}</View></View><Text style={s.body}>{item.description}</Text><View style={s.inset}><Text style={s.muted}>Trọng tâm: {item.skills.join(' · ')}</Text></View><Text style={s.link}>Chọn và xem chi tiết  →</Text></Pressable>)}
      <Card><Text style={s.heading}>Mục tiêu hiện tại</Text><Text style={s.body}>{goal?.title ?? 'Chưa chọn'}</Text><Text style={s.demo}>Chọn mục tiêu chỉ lưu trong phiên, không cập nhật máy chủ.</Text></Card>
    </>}

    {page === 'career-goal-detail' && (goal ? <>
      <Header title="Chi tiết mục tiêu" onPress={() => navigate('career-goals')} />
      <Card><Tag>Nghề nghiệp minh họa</Tag><Text style={s.bigTitle}>{goal.title}</Text><Text style={s.body}>{goal.subtitle}</Text><View style={s.inset}><Text style={s.body}>{goal.description}</Text></View></Card>
      <View style={s.hero}><Text style={s.heroCaption}>ĐỊNH HƯỚNG NGHỀ NGHIỆP</Text><Text style={s.heroTitle}>Phát triển theo mục tiêu của bạn</Text><Text style={s.heroText}>Đây là mục tiêu mẫu; chưa có đánh giá hồ sơ hoặc dự báo AI.</Text></View>
      <Card><Text style={s.heading}>Chuẩn năng lực tham khảo</Text><Text style={s.muted}>Các kỹ năng liên quan tới mục tiêu đã chọn</Text>{goal.skills.map(skill => <View key={skill} style={s.skillRow}><View style={s.skillDot} /><Text style={s.body}>{skill}</Text></View>)}</Card>
      <Button title="Xem lộ trình chi tiết" onPress={() => navigate('career-roadmap')} /><Button title="Thay đổi mục tiêu khác" secondary onPress={() => navigate('career-goals')} />
    </> : <Card><Text style={s.heading}>Không tìm thấy mục tiêu.</Text><Text style={s.link} onPress={() => navigate('career-goals')}>Chọn mục tiêu</Text></Card>)}

    {page === 'career-roadmap' && (goal ? <>
      <Header title="Lộ trình nghề nghiệp" onPress={() => navigate(roadmapBack)} />
      <View style={s.hero}><View style={s.rowBetween}><Tag>MỤC TIÊU MẪU</Tag><Tag green>SDG 8</Tag></View><Text style={s.heroTitle}>{goal.title}</Text><Text style={s.heroText}>Lộ trình mẫu · Các mốc được lưu trong phiên</Text></View>
      <Card><View style={s.rowBetween}><View style={s.flex}><Text style={s.caption}>TIẾN ĐỘ TỔNG HỢP</Text><Text style={s.label}>Đã đánh dấu {count}/{steps.length} chặng</Text></View><Text style={s.progressText}>{Math.round(count / steps.length * 100)}%</Text></View><View style={s.track}><View style={[s.fill, { width: `${count / steps.length * 100}%` }]} /></View><Text style={s.muted}>Tiến độ do bạn tự đánh dấu trong phiên.</Text></Card>
      <View style={s.greenLight}><Text style={s.greenLightText}>CAM KẾT SDG 8 · Việc làm bền vững</Text></View>
      <View style={s.sectionRow}><Text style={s.section}>Lộ trình học tập chi tiết</Text><Text style={s.caption}>{steps.length} chặng</Text></View>
      {steps.map((step, index) => <View key={step.id} style={s.roadmapRow}><View style={[s.stepNumber, completed.includes(step.id) && s.stepDone]}><Text style={s.stepNumberText}>{completed.includes(step.id) ? '✓' : index + 1}</Text></View><View style={[s.roadmapCard, step.id === nextStep && s.activeRoadmapCard]}><View style={s.rowBetween}><Text style={s.caption}>{`CHẶNG 0${index + 1}`}</Text><Tag green={completed.includes(step.id)}>{completed.includes(step.id) ? 'Hoàn thành' : 'Trong phiên'}</Tag></View><Text style={s.heading}>{step.title}</Text><Text style={s.body}>{step.description}</Text><Button title={step.id === 'practice' ? 'Xem nhiệm vụ trong chặng' : completed.includes(step.id) ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'} secondary={step.id !== nextStep} onPress={() => step.id === 'practice' ? navigate('career-milestones') : toggle(step.id)} /></View></View>)}
      <Text style={s.demo}>Tiến độ là thao tác tự đánh dấu, chưa đồng bộ máy chủ.</Text><Button title="Xem học liệu minh họa" onPress={() => navigate('career-resources')} />
    </> : <Card><Text style={s.heading}>Không tìm thấy mục tiêu.</Text><Text style={s.link} onPress={() => navigate('career-goals')}>Chọn mục tiêu</Text></Card>)}
  </>;
}

const s = StyleSheet.create({
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, filterChip: { backgroundColor: '#eceef0', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 8 }, filterActive: { backgroundColor: '#002549' }, filterText: { fontSize: 10, color: '#43474f', fontWeight: '600' }, filterActiveText: { color: '#fff' },
  card: { padding: 16, backgroundColor: '#fff', borderRadius: 12, gap: 10, shadowColor: '#000', shadowOpacity: .05, shadowRadius: 2, elevation: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 }, back: { fontSize: 28, lineHeight: 32, color: '#002549' },
  hero: { padding: 16, backgroundColor: '#002549', borderRadius: 12, gap: 9 }, heroTitle: { fontSize: 19, lineHeight: 25, fontWeight: '700', color: '#fff' }, heroText: { fontSize: 12, lineHeight: 18, color: '#d4e3ff' }, heroCaption: { fontSize: 11, color: '#85a6d6', fontWeight: '700' },
  heading: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: '#002549' }, bigTitle: { fontSize: 23, lineHeight: 29, fontWeight: '700', color: '#002549' }, section: { fontSize: 16, fontWeight: '700', color: '#002549' }, label: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#002549' },
  body: { fontSize: 12, lineHeight: 19, color: '#43474f' }, muted: { fontSize: 11, lineHeight: 16, color: '#68717a' }, demo: { fontSize: 11, lineHeight: 16, color: '#73777f' }, link: { fontSize: 12, color: '#0051d5', fontWeight: '700' }, caption: { fontSize: 11, color: '#0051d5', fontWeight: '700' },
  button: { minHeight: 42, paddingHorizontal: 12, backgroundColor: '#0051d5', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, secondary: { backgroundColor: '#edf1f6' }, buttonText: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center' }, secondaryText: { color: '#002549' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#dbe1ff', borderRadius: 999 }, tagText: { fontSize: 10, color: '#003479', fontWeight: '700' }, tagGreen: { backgroundColor: '#96f7b5' }, tagTextGreen: { color: '#00522c' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, flex: { flex: 1, gap: 4 }, inset: { padding: 10, backgroundColor: '#f2f4f6', borderRadius: 8, gap: 4 },
  resourceRow: { flexDirection: 'row', gap: 12 }, resourceImage: { width: 86, height: 86, borderRadius: 8, resizeMode: 'cover' }, detailImage: { width: '100%', height: 180, borderRadius: 12, resizeMode: 'cover' }, resourceTitle: { gap: 6 },
  goalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10, borderWidth: 1, borderColor: 'transparent' }, selectedGoal: { borderColor: '#0051d5' }, radio: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#e6e8ea', alignItems: 'center', justifyContent: 'center' }, radioSelected: { backgroundColor: '#0051d5' }, radioTick: { color: '#fff', fontSize: 11, fontWeight: '700' },
  green: { padding: 16, backgroundColor: '#004423', borderRadius: 12, gap: 6 }, greenTitle: { color: '#fff', fontSize: 15, fontWeight: '700' }, greenText: { color: '#d2efdd', fontSize: 12, lineHeight: 18 }, greenLight: { backgroundColor: '#e6f6ea', padding: 12, borderRadius: 8 }, greenLightText: { color: '#00522c', fontSize: 11, fontWeight: '700' },
  skillRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, skillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#0051d5' },
  stepRow: { flexDirection: 'row', gap: 12, alignItems: 'center' }, number: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center' }, numberText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  track: { height: 7, backgroundColor: '#e6e8ea', borderRadius: 8, overflow: 'hidden' }, fill: { height: 7, backgroundColor: '#0051d5', borderRadius: 8 }, progressText: { fontSize: 22, color: '#0051d5', fontWeight: '700' },
  roadmapRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 }, stepNumber: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center', marginTop: 12 }, stepDone: { backgroundColor: '#57b77b' }, stepNumberText: { color: '#fff', fontSize: 12, fontWeight: '700' }, roadmapCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10, borderWidth: 1, borderColor: '#e6e8ea' }, activeRoadmapCard: { borderColor: '#0051d5' },
});
