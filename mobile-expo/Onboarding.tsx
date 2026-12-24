import React, { useState } from 'react';
import { figmaCanvas, figmaColors } from './theme/figmaTokens';
import { Image, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import Text from './theme/FigmaText';
import { Image as ExpoImage } from 'expo-image';
import { roleIcons } from './theme/roleIcons';
import { welcomeIcons } from './theme/welcomeIcons';
import { roleDestination } from './roleNavigation';

export type OnboardingPage = 'onboarding-one' | 'onboarding-two' | 'choose-role';
type Props = { page: OnboardingPage; navigate: (page: OnboardingPage) => void; onStudent: () => void; onEmployer: () => void; onAdmin: () => void };

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.buttonText}>{title}  →</Text></Pressable>;
}
function Note({ title, children, icon, tintColor }: { title: string; children: string; icon: string; tintColor: string }) {
  return <View style={s.note}><View style={s.noteIcon}><ExpoImage source={{ uri: icon }} tintColor={tintColor} style={z.noteImage} contentFit="contain" /></View><View style={s.flex}><Text style={s.noteTitle}>{title}</Text><Text style={s.noteText}>{children}</Text></View></View>;
}
function OnboardingOne({ navigate }: Pick<Props, 'navigate'>) {
  return <><View style={s.top}><View style={z.progressGroup}><View style={z.progressActive} /><View style={z.progressDot} /></View><Text onPress={() => navigate('choose-role')} style={s.skip}>Bỏ qua</Text></View>
    <View style={s.graphic}>
      <View style={s.profile}><Image source={require('./assets/figma-student.png')} style={s.avatar} /><View style={s.flex}><Text style={s.profileTitle}>Hồ sơ năng lực</Text><Text style={s.small}>Hồ sơ minh họa · chưa đối chiếu</Text></View><Text style={s.tag}>Bản mẫu</Text></View>
      <Text style={s.connector}>✣</Text>
      <View style={s.job}><View style={s.row}><Text style={s.jobIcon}>▣</Text><View style={s.flex}><Text style={s.profileTitle} numberOfLines={1}>Junior Product Analyst</Text><Text style={s.small}>Vị trí và doanh nghiệp minh họa</Text></View><Text style={s.tag}>Chưa tính Match</Text></View><Text style={s.tags}>Kỹ năng mẫu: SQL & Python · Phân tích hành vi</Text><Text style={s.greenTag}>SDG 8 · nguyên tắc tham khảo</Text></View>
    </View>
    <Text style={s.heading}>Khám phá việc làm phù hợp thực tế</Text><Text style={s.body}>Bản demo minh họa cách hồ sơ và yêu cầu công việc có thể được trình bày để bạn tự xem xét. Màn hình này chưa đối chiếu hồ sơ với tin tuyển dụng thật.</Text>
    <View style={s.notes}><Note icon={welcomeIcons.match} tintColor={figmaColors.secondary} title="Tiêu chí hiển thị rõ ràng">Chỉ dữ liệu đã có mới được đối chiếu; thông tin chưa có sẽ không được tự suy ra thành điểm phù hợp.</Note><Note icon={roleIcons['role-advisor']} tintColor="#188052" title="Bạn toàn quyền quyết định">Kết quả minh họa không thay thế đánh giá của nhà tuyển dụng và không tự động quyết định cơ hội của ứng viên.</Note></View>
    <Button title="Tiếp tục" onPress={() => navigate('onboarding-two')} /><Text style={s.centerSmall}>Bước 1 trên 2 • Giới thiệu hệ thống</Text>
  </>;
}
function OnboardingTwo({ navigate }: Pick<Props, 'navigate'>) {
  return <><View style={s.top}><View style={z.stepRow}><Text style={z.stepNumber}>2</Text><Text style={s.step}>BƯỚC 2 / 2</Text></View><Text onPress={() => navigate('choose-role')} style={s.skip}>Bỏ qua</Text></View><View style={z.dots}><View style={z.progressDot} /><View style={z.progressActive} /></View>
    <View style={s.matrix}><View style={s.row}><Text style={s.tag}>⌁ Skill Matrix minh họa</Text><Text style={s.greenTag}>SDG 8 · tham khảo</Text></View><Text style={s.sampleNote}>SỐ LIỆU MẪU · CHƯA ĐÁNH GIÁ HỒ SƠ</Text><View style={s.chart}><View style={s.row}><Text style={s.chartTitle}>Phân tích dữ liệu kinh doanh (SQL/BI)</Text><Text style={s.blue}>88% / 95%</Text></View><View style={s.track}><View style={[s.bar, { width: '88%' }]} /></View><Text style={s.chartCaption}>Ví dụ minh họa · không phải kết quả hồ sơ</Text><View style={[s.row, s.chartSpace]}><Text style={s.chartTitle}>Quản lý vòng đời sản phẩm (Agile)</Text><Text style={s.red}>54% / 85%</Text></View><View style={s.track}><View style={[s.bar, { width: '54%', backgroundColor: '#ffd4d4' }]} /></View><Text style={s.chartCaption}>Ví dụ minh họa · chưa có phân tích thật</Text><View style={s.course}><Text style={s.courseTitle}>▣  Mô-đun kỹ năng minh họa về Agile</Text><Text style={s.small}>     Nguồn học và chứng nhận chưa xác minh</Text></View><View style={z.stages}><View style={z.stageComplete}><Text style={z.stageCompleteText}>✓</Text></View><View style={z.stageLine} /><View style={z.stageCurrent}><Text style={z.stageCurrentText}>•</Text></View><View style={z.stageLineMuted} /><View style={z.stagePending}><Text style={z.stagePendingText}>3</Text></View></View><View style={z.stageLabels}><Text style={z.stageLabel}>Đánh giá</Text><Text style={z.stageLabelActive}>Lấp lỗ hổng</Text><Text style={z.stageLabel}>Ứng tuyển</Text></View><Text style={s.sampleNote}>Luồng minh họa · chưa lưu tiến độ</Text></View></View>
    <Text style={[s.heading, s.center]}>Nhận diện khoảng trống & lộ trình kỹ năng</Text><Text style={[s.body, s.center]}>Màn hình minh họa cách khoảng trống kỹ năng và tài nguyên học tập có thể được trình bày. Hiện chưa có đánh giá hồ sơ thật; bạn có thể tự xem thông tin trước khi quyết định.</Text><View style={z.chips}><Text style={z.featureChip}>⌕ Xem khoảng trống kỹ năng</Text><Text style={z.featureChip}>▣ Khám phá học liệu mẫu</Text><Text style={z.featureChip}>✦ Luyện phỏng vấn demo</Text></View><Button title="Bắt đầu chọn vai trò" onPress={() => navigate('choose-role')} /><View style={z.privacyHint}><ExpoImage source={{ uri: welcomeIcons.security }} style={z.privacyIcon} contentFit="contain" /><Text style={z.privacyText}>Tìm hiểu về nguyên tắc AI có trách nhiệm</Text></View>
  </>;
}
const roles = [
  { title: 'Sinh viên & Người tìm việc', badge: 'Ứng viên', desc: 'Khám phá cơ hội minh họa, quản lý hồ sơ và xem lộ trình phát triển kỹ năng.', detail: 'Dữ liệu ứng viên', value: 'Lưu trong phiên demo', icon: roleIcons['role-student'], width: 23.833, height: 19.5 },
  { title: 'Doanh nghiệp & Recruiter', badge: 'HR & Lead', desc: 'Khám phá luồng quản lý tin tuyển dụng và hồ sơ ứng viên mẫu.', detail: 'Chức năng tuyển dụng', value: 'Bản demo', icon: roleIcons['role-employer'], width: 19.5, height: 19.5 },
  { title: 'Cố vấn học tập & Quản trị', badge: 'Đại học', desc: 'Mở khu vực quản trị demo. Chức năng cố vấn học tập chưa được kết nối.', detail: 'Khu vực quản trị', value: 'Bản demo', icon: roleIcons['role-advisor'], width: 21.667, height: 17.333 },
];
function ChooseRole({ navigate, onStudent, onEmployer, onAdmin }: Pick<Props, 'navigate' | 'onStudent' | 'onEmployer' | 'onAdmin'>) {
  const [selected, setSelected] = useState(0);
  const continueWith = (index: number) => {
    const destination = roleDestination(index);
    if (destination === 'signup') onStudent();
    else if (destination === 'employer-login') onEmployer();
    else if (destination === 'admin-login') onAdmin();
  };
  return <><View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => navigate('onboarding-two')} style={s.back}><ExpoImage source={{ uri: roleIcons['role-back'] }} style={{ width: 16, height: 16 }} /></Pressable><Text style={s.tag}>✦ Bước 1/3</Text></View><Text style={s.roleTag}>▣ SDG 8 • Việc làm bền vững</Text><Text style={s.heading}>Chọn vai trò của bạn</Text><Text style={s.body}>Trải nghiệm giao diện sẽ được tối ưu theo vai trò bạn lựa chọn.</Text>
    {roles.map((role, index) => <Pressable accessibilityRole="radio" accessibilityState={{ selected: selected === index }} key={role.title} onPress={() => { setSelected(index); if (index !== 0) continueWith(index); }} style={[s.role, selected === index && s.roleSelected]}><View style={s.row}><View style={[s.roleIcon, selected === index && s.roleIconActive]}><ExpoImage source={{ uri: role.icon }} tintColor={selected === index ? '#ffffff' : figmaColors.primary} style={{ width: role.width, height: role.height }} /></View>{selected === index && <View style={z.roleStatus}><Text style={s.recommended}>✿ Khuyên dùng</Text><View style={z.roleCheck}><Text style={z.roleCheckText}>✓</Text></View></View>}</View><Text style={s.roleTitle}>{role.title} <Text style={s.roleBadge}>{role.badge}</Text></Text><Text style={s.roleDesc}>{role.desc}</Text><View style={s.roleDetail}><Text style={s.detailText}>✧  {role.detail}</Text><Text style={s.detailText}>{role.value}</Text></View></Pressable>)}
    <Text style={s.roleHint}>ⓘ  Chọn vai trò để mở luồng demo tương ứng.</Text><Button title={selected === 0 ? 'Tiếp tục với tư cách Sinh viên' : 'Tiếp tục'} onPress={() => continueWith(selected)} />
  </>;
}
export default function Onboarding({ page, navigate, onStudent, onEmployer, onAdmin }: Props) {
  return <SafeAreaView style={s.safe}><ScrollView contentContainerStyle={s.container}>{page === 'onboarding-one' ? <OnboardingOne navigate={navigate} /> : page === 'onboarding-two' ? <OnboardingTwo navigate={navigate} /> : <ChooseRole navigate={navigate} onStudent={onStudent} onEmployer={onEmployer} onAdmin={onAdmin} />}</ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:figmaCanvas},container:{paddingHorizontal:16,paddingBottom:32},flex:{flex:1},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},top:{height:56,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},progress:{color:figmaColors.brandPrimary,fontSize:14},skip:{color:figmaColors.onSurfaceVariant,fontSize:14,fontWeight:'600',padding:8},step:{fontSize:12,color:figmaColors.onSurfaceVariant,fontWeight:'600'},dots:{textAlign:'center',color:figmaColors.brandPrimary,marginBottom:14},graphic:{backgroundColor:'#f0f2f5',padding:16,borderRadius:12,gap:12},profile:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'white',padding:12,borderRadius:12},avatar:{width:44,height:44,borderRadius:8},profileTitle:{color:figmaColors.primary,fontWeight:'700',fontSize:17},small:{color:figmaColors.onSurfaceVariant,fontSize:12,lineHeight:16},tag:{overflow:'hidden',backgroundColor:figmaColors.secondaryTone90,color:figmaColors.primary,paddingHorizontal:8,paddingVertical:4,borderRadius:20,fontSize:11,fontWeight:'600'},connector:{alignSelf:'center',backgroundColor:figmaColors.secondary,color:'white',overflow:'hidden',textAlign:'center',textAlignVertical:'center',width:32,height:32,borderRadius:16,fontSize:20},job:{backgroundColor:'white',borderRadius:12,padding:12,gap:10},jobIcon:{backgroundColor:figmaColors.surfaceContainer,borderRadius:8,overflow:'hidden',padding:10,color:figmaColors.brandPrimary},tags:{color:figmaColors.onSurfaceVariant,fontSize:11},greenTag:{alignSelf:'flex-end',overflow:'hidden',backgroundColor:'#d8f9e2',paddingHorizontal:8,paddingVertical:4,borderRadius:20,color:'#188052',fontSize:11},heading:{fontSize:26,lineHeight:34,letterSpacing:-.65,color:figmaColors.primary,fontWeight:'700',marginTop:20},body:{fontSize:14,lineHeight:23,color:figmaColors.onSurfaceVariant,marginTop:4},center:{textAlign:'center'},notes:{gap:8,marginTop:16},note:{backgroundColor:'#f2f4f6',padding:12,borderRadius:12,flexDirection:'row',gap:12},noteIcon:{backgroundColor:'white',width:32,height:32,borderRadius:8,alignItems:'center',justifyContent:'center'},icon:{color:figmaColors.secondary},noteTitle:{fontSize:17,lineHeight:24,fontWeight:'600',color:figmaColors.onSurface},noteText:{fontSize:12,lineHeight:16,color:figmaColors.onSurfaceVariant},button:{marginTop:24,height:48,backgroundColor:figmaColors.brandPrimary,borderRadius:8,alignItems:'center',justifyContent:'center'},buttonText:{fontSize:14,color:'white',fontWeight:'600'},centerSmall:{fontSize:11,color:figmaColors.onSurfaceVariant,textAlign:'center',marginTop:12},matrix:{backgroundColor:'white',borderRadius:12,padding:16},sampleNote:{fontSize:9,lineHeight:13,color:figmaColors.onSurfaceVariant,fontWeight:'700',letterSpacing:.35,marginTop:6},chart:{backgroundColor:'#f2f4f6',padding:12,borderRadius:12,marginTop:12},chartTitle:{fontSize:11,color:figmaColors.onSurface,fontWeight:'600',flex:1},blue:{fontSize:11,color:figmaColors.secondary,fontWeight:'700'},red:{fontSize:11,color:'#be2020',fontWeight:'700'},track:{height:9,backgroundColor:'#dfe1e2',borderRadius:8,marginTop:5},bar:{height:9,borderRadius:8,backgroundColor:'#316bf3'},chartCaption:{fontSize:10,color:'#56846b',marginTop:5},chartSpace:{marginTop:12},course:{backgroundColor:'white',borderRadius:8,padding:10,marginTop:12},courseTitle:{fontWeight:'700',fontSize:12,color:figmaColors.onSurface},stages:{textAlign:'center',color:figmaColors.secondary,marginTop:18},stageLabels:{fontSize:9,color:figmaColors.outline,textAlign:'center',marginTop:4},chips:{textAlign:'center',color:figmaColors.onSurfaceVariant,fontSize:12,lineHeight:25,marginTop:14},back:{backgroundColor:figmaColors.surfaceContainer,width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:22,overflow:'hidden'},roleTag:{alignSelf:'flex-start',overflow:'hidden',backgroundColor:figmaColors.tertiaryTone90,borderRadius:20,paddingHorizontal:10,paddingVertical:4,color:figmaColors.tertiaryTone30,fontSize:11},role:{backgroundColor:'white',borderRadius:12,padding:16,marginTop:12,borderWidth:2,borderColor:'transparent'},roleSelected:{borderColor:figmaColors.secondary},roleIcon:{width:48,height:48,alignItems:'center',justifyContent:'center',borderRadius:12,overflow:'hidden',backgroundColor:figmaColors.surfaceContainerHigh},roleIconActive:{backgroundColor:figmaColors.secondary},recommended:{fontSize:11,color:figmaColors.primary,fontWeight:'600'},roleTitle:{fontSize:18,fontWeight:'700',color:figmaColors.primary,marginTop:8},roleBadge:{fontSize:10,color:figmaColors.onSurfaceVariant,backgroundColor:figmaColors.surfaceContainer},roleDesc:{color:figmaColors.onSurfaceVariant,fontSize:14,lineHeight:23,marginTop:4},roleDetail:{marginTop:12,backgroundColor:'#f2f4f6',borderRadius:8,padding:8,flexDirection:'row',justifyContent:'space-between'},detailText:{color:figmaColors.onSurfaceVariant,fontSize:11,fontWeight:'600'},roleHint:{backgroundColor:figmaColors.surfaceContainer,borderRadius:8,overflow:'hidden',padding:10,color:figmaColors.onSurfaceVariant,fontSize:11,marginTop:16},
});
const z = StyleSheet.create({
  progressGroup: { height: 24, flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressActive: { width: 28, height: 8, borderRadius: 8, backgroundColor: figmaColors.brandPrimary },
  progressDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#c3c6d0' },
  noteImage: { width: 18, height: 18 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepNumber: { width: 28, height: 28, borderRadius: 14, backgroundColor: figmaColors.secondaryTone90, color: figmaColors.primary, fontWeight: '700', textAlign: 'center', textAlignVertical: 'center', fontSize: 12 },
  dots: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 14 },
  stages: { flexDirection: 'row', alignItems: 'center', marginTop: 18, paddingHorizontal: 8 },
  stageComplete: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#00522c', alignItems: 'center', justifyContent: 'center' },
  stageCompleteText: { color: 'white', fontSize: 13, fontWeight: '700' },
  stageLine: { height: 2, backgroundColor: '#96f7b5', flex: 1 },
  stageCurrent: { width: 24, height: 24, borderRadius: 12, backgroundColor: figmaColors.secondary, borderWidth: 4, borderColor: figmaColors.secondaryTone90, alignItems: 'center', justifyContent: 'center' },
  stageCurrentText: { color: 'white', fontSize: 10 },
  stageLineMuted: { height: 2, backgroundColor: '#dfe1e2', flex: 1 },
  stagePending: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#e6e8ea', alignItems: 'center', justifyContent: 'center' },
  stagePendingText: { color: '#73777f', fontSize: 10 },
  stageLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, gap: 8 },
  stageLabel: { color: '#73777f', fontSize: 9 },
  stageLabelActive: { color: figmaColors.secondary, fontSize: 9, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14 },
  featureChip: { backgroundColor: '#e6e8ea', color: figmaColors.onSurface, borderRadius: 16, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5, fontSize: 11, fontWeight: '600' },
  privacyHint: { marginTop: 12, minHeight: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  privacyIcon: { width: 14, height: 16 },
  privacyText: { color: figmaColors.onSurfaceVariant, fontSize: 11, textDecorationLine: 'underline' },
  roleStatus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roleCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: figmaColors.secondary, alignItems: 'center', justifyContent: 'center' },
  roleCheckText: { color: 'white', fontSize: 14, fontWeight: '700' },
});
