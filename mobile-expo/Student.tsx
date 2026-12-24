import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Text from './theme/FigmaText';
import { studentNavIcons } from './theme/studentNavIcons';
import Cv, { CvPage } from './Cv';
import Jobs, { JobsPage, useJobsSession } from './Jobs';
import { DemoApplication } from './Apply';
import Career, { CareerPage } from './Career';
import { cvEntryOrigin } from './studentNavigation';
import { useStudentProfile } from './api/useStudentProfile';
import { experienceDraftsToProfile, parseEducationDate, parseGraduationYear, type ExperienceDraft, type ProfileChanges } from './api/studentProfile';
import { api, ApiError } from './api/client';
import { createNotificationsApi, notificationDestination, type WebNotification } from './api/notifications';
import { session } from './api/runtime';

export type StudentPage = 'student-home' | 'profile-one' | 'profile-two' | 'education' | 'skills' | 'experience' | CvPage | JobsPage | CareerPage;
type Props = { page: StudentPage; navigate: (page: StudentPage) => void; onExit: () => void };
const pending = () => Alert.alert('Tài khoản sinh viên', session.current()?.user.role === 'STUDENT' ? 'Bạn đang đăng nhập vào CareerMatch Web.' : 'Chưa có phiên đăng nhập sinh viên.');
const notificationsApi=createNotificationsApi(api);

function Button({ title, onPress }: { title: string; onPress: () => void }) { return <Pressable accessibilityRole="button" style={s.button} onPress={onPress}><Text style={s.buttonText}>{title}  →</Text></Pressable>; }
function Card({ title, children }: { title?: string; children: React.ReactNode }) { return <View style={s.card}>{title && <Text style={s.cardTitle}>{title}</Text>}{children}</View>; }
function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) { return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput style={s.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#a6adb8" /></View>; }
function Choice({ selected, title, detail, onPress, trailing }: { selected: boolean; title: string; detail: string; onPress: () => void; trailing?: boolean }) { return <Pressable accessibilityRole="checkbox" accessibilityState={{checked:selected}} style={[s.choice, selected && s.choiceSelected]} onPress={onPress}>{!trailing&&<View style={[s.radioCircle,selected&&s.radioSelected]}>{selected&&<Text style={s.radioTick}>✓</Text>}</View>}<View style={s.flex}><Text style={s.label}>{title}</Text>{!!detail&&<Text style={s.small}>{detail}</Text>}</View>{trailing&&<View style={[s.radioCircle,selected&&s.radioSelected]}>{selected&&<Text style={s.radioTick}>✓</Text>}</View>}</Pressable>; }
function ProfileHeader({step,title,onBack}:{step:number;title:string;onBack:()=>void}){return <><View style={s.profileHeader}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={s.profileBack}><Text style={s.back}>‹</Text></Pressable><View style={s.flex}><Text style={[s.cardTitle,s.center]}>Thiết lập hồ sơ</Text><Text style={[s.link,s.center]}>{title}</Text></View><Text style={s.profileStep}>{step===1?'33%':'66%'}</Text></View><View style={s.track}><View style={[s.fill,{width:step===1?'33%':'66%'}]}/></View></>;}
function Home({ navigate, values, skills }: { navigate: Props['navigate']; values: Record<string,string>; skills: string[] }) {
  const profileFields = [values.name, values.phone, values.school, values.major, values.role, skills.length ? 'added' : ''];
  const completedFields = profileFields.filter(value => Boolean(value?.trim())).length;
  const profilePercent = Math.round((completedFields / profileFields.length) * 100);
  const profileComplete = Boolean(values.name?.trim() && values.phone?.trim() && values.school?.trim() && values.major?.trim());
  const goalsComplete = Boolean(values.role?.trim());
  const steps = [
    {title:'Tài khoản sinh viên', detail:session.current()?.user.role==='STUDENT'?'Đang đăng nhập CareerMatch Web':'Chưa đăng nhập', icon:require('./assets/figma-icons/st11-done.svg'), width:15, height:15, onPress:pending, complete:session.current()?.user.role==='STUDENT'},
    {title:'Thông tin cá nhân & trường học', detail:profileComplete?'Thông tin đã nhập trong phiên này':'Bổ sung tên, liên hệ và học vấn', icon:require('./assets/figma-icons/st11-education.svg'), width:16.5, height:13.5, onPress:()=>navigate('profile-one'), complete:profileComplete},
    {title:'Mục tiêu nghề nghiệp & kỹ năng', detail:goalsComplete?'Mục tiêu do bạn nhập trong phiên':'Thêm vị trí bạn đang quan tâm', icon:require('./assets/figma-icons/st11-goal.svg'), width:14.2588, height:15, onPress:()=>navigate('profile-two'), complete:goalsComplete},
    {title:'CV và hồ sơ năng lực', detail:'Quản lý CV trong tài khoản Web', icon:require('./assets/figma-icons/st11-document.svg'), width:12, height:15, onPress:()=>navigate('cv-upload'), complete:false},
  ];
  return <>
    <View style={home.card}>
      <View style={home.row}>
        <View><Image source={require('./assets/figma-student-home.png')} style={home.avatar}/><View style={home.avatarBadge}><ExpoImage source={require('./assets/figma-icons/st11-badge.svg')} style={home.badgeIcon} contentFit="contain"/></View></View>
        <View style={s.flex}><Text style={home.greeting}>{values.name?.trim() ? `Chào ${values.name.trim()}! 👋` : 'Chào bạn! 👋'}</Text><Text style={home.description}>Hoàn thiện thông tin để quản lý hồ sơ và khám phá việc làm trên CareerMatch.</Text></View>
      </View>
      <View style={home.progress}>
        <View style={home.progressRing}><Text style={home.progressPercent}>{profilePercent}%</Text></View>
        <View style={s.flex}><Text style={home.progressTitle}>{profilePercent ? `${profilePercent}% thông tin đã điền` : 'Bắt đầu hồ sơ'}</Text><Text style={home.description}>Tính từ các trường hiện có trong phiên</Text></View>
        <Pressable accessibilityRole="button" onPress={()=>navigate('profile-one')} style={home.continue}><Text style={home.continueText}>Tiếp tục</Text></Pressable>
      </View>
    </View>
    <View style={home.banner}>
      <View style={home.bannerTop}><View style={home.aiBadge}><ExpoImage source={require('./assets/figma-icons/st11-sparkle.svg')} style={home.sparkle} contentFit="contain"/><Text style={home.aiBadgeText}>CV · CAREERMATCH WEB</Text></View><View style={home.scanCircle}><ExpoImage source={require('./assets/figma-icons/st11-scan.svg')} style={home.scan} contentFit="contain"/></View></View>
      <View style={home.bannerCopy}><Text style={home.bannerTitle}>Thêm CV vào hồ sơ</Text><Text style={home.bannerDescription}>Tải CV lên tài khoản Web và chọn phân tích khi bạn đồng ý.</Text></View>
      <Pressable accessibilityRole="button" onPress={()=>navigate('cv-upload')} style={home.uploadButton}><ExpoImage source={require('./assets/figma-icons/st11-upload.svg')} style={home.uploadIcon} contentFit="contain"/><Text style={home.uploadText}>Tải CV lên (PDF, DOCX)</Text></Pressable>
    </View>
    <View style={home.card}>
      <View style={home.checklistHeader}><Text style={home.heading}>Lộ trình hoàn thiện</Text><Text style={home.stepBadge}>Demo</Text></View>
      <Text style={home.description}>Trạng thái bên dưới phản ánh dữ liệu nhập trong phiên, không phải xác minh tài khoản.</Text>
      <View style={home.steps}>{steps.map((step,index)=><Pressable accessibilityRole="button" accessibilityLabel={step.title} key={step.title} onPress={step.onPress} style={[home.step,step.complete&&home.activeStep]}><View style={[home.stepIcon,step.complete&&home.activeIcon]}><ExpoImage source={step.icon} style={{width:step.width,height:step.height}} contentFit="contain"/></View><View style={s.flex}><Text style={home.stepTitle}>{step.title}</Text><Text style={[home.stepDetail,step.complete&&home.activeDetail]}>{step.detail}</Text></View>{index===1&&!profileComplete&&<ExpoImage source={require('./assets/figma-icons/st11-next.svg')} style={home.nextIcon} contentFit="contain"/>}</Pressable>)}</View>
    </View>
    <View style={home.sectionHeading}><Text style={[home.heading,s.flex]}>Việc làm nổi bật</Text></View>
    <View style={home.lockedCard}><View style={home.matchIcon}><ExpoImage source={require('./assets/figma-icons/st11-match.svg')} style={home.matchImage} contentFit="contain"/></View><Text style={home.matchTitle}>Khám phá việc làm</Text><Text style={home.matchDescription}>Mở khu vực việc làm để xem danh sách từ CareerMatch Web.</Text><Pressable accessibilityRole="button" onPress={()=>navigate('jobs-home')} style={home.jobsButton}><Text style={home.jobsButtonText}>Mở việc làm</Text></Pressable></View>
    <View style={home.sdgCard}><View style={home.sdgIcon}><ExpoImage source={require('./assets/figma-icons/st11-sdg.svg')} style={home.sdgImage} contentFit="contain"/></View><View style={s.flex}><Text style={home.sdgTitle}>SDG 8 · nguyên tắc tham khảo</Text><Text style={home.sdgDescription}>Nội dung minh họa, không phải chứng nhận hay xác minh chính thức.</Text></View></View>
  </>;
}
const home=StyleSheet.create({
  card:{backgroundColor:'#fff',borderRadius:12,padding:16,gap:12,shadowColor:'#000',shadowOpacity:.05,shadowRadius:2,shadowOffset:{width:0,height:1},elevation:1},
  row:{flexDirection:'row',alignItems:'flex-start',gap:12},avatar:{width:56,height:56,borderRadius:28},avatarBadge:{position:'absolute',right:-4,bottom:-4,width:20,height:20,borderRadius:10,backgroundColor:'#004423',alignItems:'center',justifyContent:'center'},badgeIcon:{width:11.9167,height:11.375},greeting:{fontSize:18,lineHeight:24,fontWeight:'600',letterSpacing:-.45,color:'#002549'},description:{fontSize:12,lineHeight:19,color:'#43474f'},
  progress:{backgroundColor:'#f2f4f6',borderRadius:8,padding:12,flexDirection:'row',alignItems:'center',gap:12},progressRing:{height:48,width:48,borderWidth:4,borderColor:'#dbe1ff',borderRadius:24,alignItems:'center',justifyContent:'center'},progressPercent:{fontSize:12,fontWeight:'700',color:'#0051d5'},progressTitle:{fontSize:14,lineHeight:20,fontWeight:'600',color:'#002549'},continue:{backgroundColor:'#dbe1ff',borderRadius:30,paddingVertical:8,paddingHorizontal:14},continueText:{fontSize:11,lineHeight:14,fontWeight:'600',color:'#00174b'},
  banner:{backgroundColor:'#002549',borderRadius:12,padding:16,gap:12,overflow:'hidden',shadowColor:'#000',shadowOpacity:.1,shadowRadius:6,shadowOffset:{width:0,height:4},elevation:3},bannerTop:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between'},aiBadge:{backgroundColor:'#0051d5',borderRadius:20,paddingVertical:4,paddingHorizontal:10,flexDirection:'row',alignItems:'center',gap:6},sparkle:{width:13,height:13},aiBadgeText:{fontSize:11,lineHeight:14,color:'#fff',fontWeight:'500'},scanCircle:{height:40,width:40,borderRadius:20,backgroundColor:'#ffffff1a',alignItems:'center',justifyContent:'center'},scan:{width:18.333,height:20.167},bannerCopy:{gap:4},bannerTitle:{fontSize:18,lineHeight:24,fontWeight:'600',color:'#fff'},bannerDescription:{fontSize:12,lineHeight:16,color:'#85a6d6'},uploadButton:{backgroundColor:'#0051d5',borderRadius:8,minHeight:44,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,marginTop:4},uploadIcon:{width:13.333,height:16.667},uploadText:{fontSize:14,lineHeight:20,fontWeight:'600',color:'#fff'},
  checklistHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},heading:{fontSize:18,lineHeight:24,color:'#002549',fontWeight:'600'},stepBadge:{fontSize:11,color:'#43474f',backgroundColor:'#eceef0',overflow:'hidden',borderRadius:20,paddingHorizontal:10,paddingVertical:4},steps:{gap:8},step:{backgroundColor:'#f2f4f699',borderRadius:8,padding:8,flexDirection:'row',alignItems:'center',gap:12},activeStep:{backgroundColor:'#dbe1ff4d'},stepIcon:{width:32,height:32,borderRadius:16,backgroundColor:'#e1e4e7',alignItems:'center',justifyContent:'center'},activeIcon:{backgroundColor:'#316bf3'},stepTitle:{fontSize:12,lineHeight:16,color:'#191c1e',fontWeight:'600'},stepDetail:{fontSize:12,lineHeight:16,color:'#73777f'},activeDetail:{color:'#0051d5',fontWeight:'500'},nextIcon:{height:10,width:6.16667},
  sectionHeading:{flexDirection:'row',alignItems:'center'},lockedCard:{minHeight:128,backgroundColor:'#fff',borderRadius:12,alignItems:'center',justifyContent:'center',gap:6,padding:16},matchIcon:{width:40,height:36,borderRadius:20,backgroundColor:'#dbe1ff',alignItems:'center',justifyContent:'center'},matchImage:{width:18.333,height:14.167},matchTitle:{fontSize:12,lineHeight:16,color:'#002549',fontWeight:'700',textAlign:'center'},matchDescription:{fontSize:12,lineHeight:16,color:'#43474f',textAlign:'center'},jobsButton:{marginTop:4,backgroundColor:'#d4e3ff',borderRadius:20,paddingHorizontal:14,paddingVertical:8},jobsButtonText:{color:'#002549',fontSize:12,fontWeight:'600'},sdgCard:{backgroundColor:'#96f7b54d',borderRadius:12,padding:12,flexDirection:'row',alignItems:'center',gap:12},sdgIcon:{width:40,height:40,borderRadius:20,backgroundColor:'#00522c',alignItems:'center',justifyContent:'center'},sdgImage:{width:18.342,height:16.667},sdgTitle:{fontSize:12,lineHeight:16,fontWeight:'700',color:'#00522c'},sdgDescription:{fontSize:12,lineHeight:16,color:'#002c15'}
});
function ProfileOne({ navigate, values, setValues, onSave }: { navigate: Props['navigate']; values: Record<string,string>; setValues: React.Dispatch<React.SetStateAction<Record<string,string>>>; onSave: (changes: ProfileChanges) => Promise<unknown> }) {
  const status = Number(values.status ?? '-1');
  const setStatus = (value: number) => setValues(old => ({ ...old, status: String(value) }));
  const change = (key: string) => (value: string) => setValues(old => ({ ...old, [key]: value }));
  const continueToGoals = async () => {
    if (![values.name, values.phone, values.school, values.major, values.year].every(value => value?.trim())) {
      Alert.alert('Còn thiếu thông tin', 'Hãy nhập tên, số điện thoại, trường, chuyên ngành và niên khóa trước khi tiếp tục.');
      return;
    }
    try {
      const graduationYear = parseGraduationYear(values.year ?? '');
      if (!graduationYear) { Alert.alert('Niên khóa chưa hợp lệ', 'Nhập năm dự kiến tốt nghiệp, ví dụ 2025 hoặc 2021 - 2025.'); return; }
      await onSave({ fullName: values.name.trim(), graduationYear });
      navigate('profile-two');
    } catch (error) {
      Alert.alert('Không thể lưu hồ sơ', error instanceof Error ? error.message : 'Hãy kiểm tra kết nối rồi thử lại.');
    }
  };
  return <>
    <ProfileHeader step={1} title="Bước 1/3: Cá nhân & Học vấn" onBack={()=>navigate('student-home')}/>
    <View style={s.banner}>
      <Text style={s.label}>Hồ sơ cá nhân · CareerMatch Web</Text>
      <Text style={s.small}>Tên và niên khóa được đồng bộ khi lưu. Số điện thoại chưa có trường tương ứng trên API hồ sơ.</Text>
    </View>
    <View style={s.profilePhotoBlock}>
      <Image source={require('./assets/figma-student-profile.png')} style={s.profileAvatar}/>
      <Text style={[s.small,s.center]}>Ảnh minh họa của giao diện</Text>
    </View>
    <Card title="♙ Thông tin cá nhân">
      <Field label="Họ và tên *" value={values.name ?? ''} onChange={change('name')} placeholder="Nhập họ và tên"/>
      <Field label="Số điện thoại *" value={values.phone ?? ''} onChange={change('phone')} placeholder="Nhập số điện thoại"/>
      <Field label="Email" value={values.email ?? ''} onChange={change('email')} placeholder="Email của bạn"/>
    </Card>
    <Card title="▣ Thông tin học vấn">
      <Field label="Trường đại học / cao đẳng *" value={values.school ?? ''} onChange={change('school')} placeholder="Nhập tên trường"/>
      <Field label="Chuyên ngành đào tạo *" value={values.major ?? ''} onChange={change('major')} placeholder="Nhập chuyên ngành"/>
      <Field label="Niên khóa dự kiến tốt nghiệp *" value={values.year ?? ''} onChange={change('year')} placeholder="Ví dụ: 2021 - 2025"/>
    </Card>
    <Card title="◉ Tình trạng tìm việc">
      <Text style={s.small}>Chọn trạng thái phù hợp với bạn.</Text>
      <Choice selected={status===0} title="Đang tìm thực tập" detail="Tìm cơ hội thực tập hoặc kỳ thực tập tốt nghiệp" onPress={() => setStatus(0)}/>
      <Choice selected={status===1} title="Đang tìm việc Full-time" detail="Bạn chủ động chọn nếu đang tìm việc chính thức" onPress={() => setStatus(1)}/>
      <Choice selected={status===2} title="Chỉ tham khảo thị trường" detail="Chưa sẵn sàng ứng tuyển" onPress={() => setStatus(2)}/>
    </Card>
    <Button title="Tiếp tục bước 2: Kỹ năng & Mục tiêu" onPress={continueToGoals}/>
    <Text style={s.demo}>Bạn có thể quay lại chỉnh sửa; thay đổi hồ sơ được gửi khi tiếp tục.</Text>
  </>;
}
function ProfileTwo({ navigate, values, setValues, onSave }: { navigate: Props['navigate']; values: Record<string,string>; setValues: React.Dispatch<React.SetStateAction<Record<string,string>>>; onSave: (changes: ProfileChanges) => Promise<unknown> }) {
  const roles = values.roles ? values.roles.split('|').filter(Boolean) : (values.role?.trim() ? [values.role.trim()] : []);
  const modes = values.modes ? values.modes.split('|').filter(Boolean) : [];
  const areas = values.locationAreas ? values.locationAreas.split('|').filter(Boolean) : [];
  const availability = Number(values.availability ?? '-1');
  const [roleDraft,setRoleDraft] = useState('');
  const setAvailability = (value: number) => setValues(old => ({ ...old, availability: String(value) }));
  const toggleMode = (item: string) => setValues(old => {
    const current = old.modes ? old.modes.split('|').filter(Boolean) : [];
    return { ...old, modes: (current.includes(item) ? current.filter(x => x !== item) : [...current, item]).join('|') };
  });
  const toggleArea = (item: string) => setValues(old => {
    const current = old.locationAreas ? old.locationAreas.split('|').filter(Boolean) : [];
    return { ...old, locationAreas: (current.includes(item) ? current.filter(x => x !== item) : [...current, item]).join('|') };
  });
  const addRole = () => {
    const nextRole = roleDraft.trim();
    if (!nextRole) return;
    if (roles.some(role => role.toLowerCase() === nextRole.toLowerCase())) { setRoleDraft(''); return; }
    if (roles.length >= 3) { Alert.alert('Đã đủ vị trí', 'Bạn có thể lưu tối đa 3 vị trí mong muốn.'); return; }
    const next = [...roles, nextRole];
    setValues(old => ({ ...old, role: next[0], roles: next.join('|') }));
    setRoleDraft('');
  };
  const removeRole = (item: string) => {
    const next = roles.filter(role => role !== item);
    setValues(old => ({ ...old, role: next[0] ?? '', roles: next.join('|') }));
  };
  const continueToEducation = async () => {
    if (!roles.length) { Alert.alert('Thiếu mục tiêu', 'Nhập ít nhất một vị trí bạn mong muốn.'); return; }
    if (!modes.length) { Alert.alert('Chưa chọn hình thức', 'Chọn ít nhất một hình thức làm việc.'); return; }
    try {
      await onSave({ careerGoal: roles.join(' · '), location: values.location?.trim() || null });
      navigate('education');
    } catch (error) {
      Alert.alert('Không thể lưu mục tiêu', error instanceof Error ? error.message : 'Hãy kiểm tra kết nối rồi thử lại.');
    }
  };
  return <>
    <ProfileHeader step={2} title="Bước 2/3: Định hướng" onBack={()=>navigate('profile-one')}/>
    <View style={s.banner}><Text style={s.label}>Định hướng & Mục tiêu nghề nghiệp</Text><Text style={s.small}>Thông tin này do bạn chọn. Chưa có phân tích AI hoặc kết nối dữ liệu tuyển dụng.</Text></View>
    <Card title="Vị trí mong muốn *">
      <Text style={s.small}>Tối đa 3 vị trí</Text>
      <View style={s.roleEntry}><TextInput accessibilityLabel="Vị trí mong muốn" style={[s.input,s.flex]} value={roleDraft} onChangeText={setRoleDraft} placeholder="Ví dụ: Backend Developer" placeholderTextColor="#73777f"/><Pressable accessibilityRole="button" onPress={addRole} style={s.addRole}><Text style={s.addRoleText}>Thêm</Text></Pressable></View>
      {!!roles.length && <View style={s.profileChips}>{roles.map(item=><Pressable accessibilityRole="button" accessibilityLabel={'Xóa vị trí ' + item} key={item} onPress={()=>removeRole(item)} style={s.profileChip}><Text style={s.profileChipText}>{item}</Text><Text style={s.profileChipClose}>×</Text></Pressable>)}</View>}
    </Card>
    <Card title="Hình thức làm việc">
      {['Tại văn phòng (On-site)','Linh hoạt (Hybrid)','Hoàn toàn từ xa (Remote)'].map(item=><Choice trailing key={item} title={item} detail="" selected={modes.includes(item)} onPress={()=>toggleMode(item)}/>)}
    </Card>
    <Card title="Địa điểm ưu tiên">
      <Field label="Tỉnh / thành phố" value={values.location ?? ''} onChange={value=>setValues(old=>({...old,location:value}))} placeholder="Nhập địa điểm bạn quan tâm"/>
      <Text style={s.small}>Gợi ý khu vực trong thiết kế · tùy chọn</Text>
      <View style={s.profileChips}>{['Tân Bình','Bình Thạnh','Quận 7'].map(item=><Pressable accessibilityRole="button" accessibilityState={{selected:areas.includes(item)}} key={item} onPress={()=>toggleArea(item)} style={[s.profileChip,areas.includes(item)&&s.profileChipSelected]}><Text style={s.profileChipText}>{areas.includes(item)?'✓ ':''}{item}</Text></Pressable>)}</View>
    </Card>
    <Card title="Mức trợ cấp / lương mong đợi">
      <Text style={s.small}>Tùy chọn · không có mức lương thị trường được tải</Text>
      <View style={s.salaryFields}><View style={s.flex}><Field label="Từ (triệu/tháng)" value={values.salaryMin ?? ''} onChange={value=>setValues(old=>({...old,salaryMin:value}))} placeholder="0"/></View><View style={s.flex}><Field label="Đến (triệu/tháng)" value={values.salaryMax ?? ''} onChange={value=>setValues(old=>({...old,salaryMax:value}))} placeholder="Thỏa thuận"/></View></View>
    </Card>
    <Card title="Thời gian có thể bắt đầu làm việc">
      {['Sẵn sàng ngay trong 2 tuần tới','Sau 1 tháng / sau kỳ thi tốt nghiệp','Linh hoạt theo thỏa thuận tuyển dụng'].map((item,index)=><Choice key={item} title={item} detail="" selected={availability===index} onPress={()=>setAvailability(index)}/>)}
    </Card>
    <View style={s.profileActions}><Pressable accessibilityRole="button" onPress={()=>navigate('profile-one')} style={s.profileSecondary}><Text style={s.profileSecondaryText}>← Quay lại</Text></Pressable><View style={s.flex}><Button title="Tiếp tục (Bước 3)" onPress={continueToEducation}/></View></View>
    <Text style={s.demo}>Mục tiêu và địa điểm được đồng bộ khi tiếp tục. Lương, khu vực và thời gian hiện chỉ lưu trong phiên.</Text>
  </>;
}function Education({navigate,values,setValues,onSave}:{navigate:Props['navigate'];values:Record<string,string>;setValues:React.Dispatch<React.SetStateAction<Record<string,string>>>;onSave:(changes:ProfileChanges)=>Promise<unknown>}) {
  const change=(key:string)=>(value:string)=>setValues(old=>({...old,[key]:value}));
  const showGpa=values.showGpa==='true';
  const save=async()=>{
    if(!values.school?.trim()||!values.degree?.trim()||!values.major?.trim()) {
      Alert.alert('Thiếu thông tin học vấn','Nhập trường, bậc đào tạo và chuyên ngành trước khi lưu.');
      return;
    }
    const startDate = parseEducationDate(values.eduStart ?? '');
    const endDate = parseEducationDate(values.eduEnd ?? values.year ?? '');
    if (!startDate) { Alert.alert('Thiếu thời điểm bắt đầu', 'Nhập tháng/năm bắt đầu theo dạng MM/YYYY để lưu học vấn.'); return; }
    if ((values.eduEnd ?? '').trim() && !endDate) { Alert.alert('Ngày kết thúc chưa hợp lệ', 'Dùng định dạng MM/YYYY hoặc YYYY.'); return; }
    if (endDate && endDate < startDate) { Alert.alert('Khoảng thời gian chưa hợp lệ', 'Thời điểm kết thúc phải sau thời điểm bắt đầu.'); return; }
    try {
      const graduationYear = parseGraduationYear(values.eduEnd ?? values.year ?? '');
      await onSave({ education: [{ institution: values.school.trim(), qualification: values.degree.trim(), fieldOfStudy: values.major.trim(), startDate, ...(endDate ? { endDate } : {}), description: values.thesis?.trim() || null }], ...(graduationYear ? { graduationYear } : {}) });
      navigate('skills');
    } catch (error) {
      Alert.alert('Không thể lưu học vấn', error instanceof Error ? error.message : 'Hãy kiểm tra kết nối rồi thử lại.');
    }
  };
  return <>
    <View style={s.pageHeading}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={()=>navigate('profile-two')}><Text style={s.back}>‹</Text></Pressable>
      <View style={s.flex}><Text style={s.cardTitle}>Học vấn & Bằng cấp</Text><Text style={s.small}>Bước 3/3 · thông tin bạn tự nhập</Text></View>
      <Text style={s.educationStep}>3/3</Text>
    </View>
    <View style={s.educationBanner}>
      <Text style={s.educationBadge}>HỌC VẤN</Text>
      <Text style={s.educationCopy}>Thêm thông tin học tập để hoàn thiện hồ sơ của bạn.</Text>
      <Text style={s.educationNote}>Thông tin do bạn cung cấp, chưa được xác minh với cơ sở đào tạo.</Text>
    </View>
    <View style={s.educationCard}>
      <View style={s.educationCardHeader}><View style={s.educationMark}><Text style={s.educationMarkText}>H</Text></View><View style={s.flex}><Text style={s.cardTitle}>Thông tin học vấn</Text><Text style={s.small}>Bản nháp được lưu trong phiên</Text></View></View>
      <Field label="Trường Đại học / Cao đẳng *" value={values.school??''} onChange={change('school')} placeholder="Tên trường"/>
      <Field label="Bậc đào tạo *" value={values.degree??''} onChange={change('degree')} placeholder="Ví dụ: Cử nhân"/>
      <Field label="Chuyên ngành đào tạo *" value={values.major??''} onChange={change('major')} placeholder="Chuyên ngành"/>
      <View style={s.profileChips}><Text style={s.small}>Gợi ý lĩnh vực:</Text>{['AI & Data Science','Cloud Systems'].map(item=><Pressable key={item} accessibilityRole="button" onPress={()=>setValues(old=>({...old,major:old.major?.split(' · ').includes(item)?old.major:old.major?.trim()?old.major+' · '+item:item}))} style={s.profileChip}><Text style={s.profileChipText}>{item}</Text></Pressable>)}</View>
      <View style={s.educationDates}><View style={s.flex}><Field label="Từ tháng" value={values.eduStart??''} onChange={change('eduStart')} placeholder="MM/YYYY"/></View><View style={s.flex}><Field label="Dự kiến tốt nghiệp" value={values.eduEnd??values.year??''} onChange={change('eduEnd')} placeholder="MM/YYYY"/></View></View>
      <Pressable accessibilityRole="switch" accessibilityState={{checked:showGpa}} onPress={()=>setValues(old=>({...old,showGpa:showGpa?'false':'true'}))} style={s.educationToggle}><View style={s.flex}><Text style={s.label}>Có điểm trung bình tích lũy</Text><Text style={s.small}>GPA tùy chọn, do bạn cung cấp</Text></View><View style={[s.toggleTrack,showGpa&&s.toggleTrackOn]}><View style={[s.toggleThumb,showGpa&&s.toggleThumbOn]}/></View></Pressable>
      {showGpa&&<Field label="GPA" value={values.gpa??''} onChange={change('gpa')} placeholder="Ví dụ: 3.42 / 4.0"/>}
      <View style={s.field}><Text style={s.label}>Đề tài tốt nghiệp / Nghiên cứu khoa học</Text><TextInput accessibilityLabel="Đề tài tốt nghiệp" value={values.thesis??''} onChangeText={change('thesis')} placeholder="Mô tả đề tài (không bắt buộc)" placeholderTextColor="#73777f" multiline textAlignVertical="top" style={s.educationTextarea}/></View>
      <View style={s.educationPrivacy}><Text style={s.educationPrivacyText}>Thông tin học vấn được đồng bộ lên hồ sơ Web khi lưu. GPA chưa có trường tương ứng trong API.</Text></View>
    </View>
    {!!(values.school?.trim()||values.degree?.trim()||values.major?.trim())&&<View style={s.educationInset}><Text style={s.label}>Bản xem trước hồ sơ</Text><Text style={s.small}>{[values.degree,values.major,values.school].filter(Boolean).join(' · ')}</Text></View>}
    <View style={s.profileActions}><Pressable accessibilityRole="button" onPress={()=>navigate('profile-two')} style={s.profileSecondary}><Text style={s.profileSecondaryText}>← Hủy</Text></Pressable><View style={s.flex}><Button title="Lưu thông tin học vấn" onPress={save}/></View></View>
    <Text style={s.demo}>Bạn có thể quay lại sửa thông tin trước khi chuyển sang kỹ năng.</Text>
  </>;
}function Skills({navigate,skills,setSkills,skillTypes,setSkillTypes,onSave}:{navigate:Props['navigate'];skills:string[];setSkills:React.Dispatch<React.SetStateAction<string[]>>;skillTypes:Record<string,'hard'|'soft'>;setSkillTypes:React.Dispatch<React.SetStateAction<Record<string,'hard'|'soft'>>>;onSave:(names:string[])=>Promise<unknown>}) {
  const [input,setInput]=useState('');
  const [category,setCategory]=useState<'hard'|'soft'>('hard');
  const add=(name:string,type=category)=>{
    const value=name.trim();
    if(!value)return;
    const existing=skills.find(item=>item.toLowerCase()===value.toLowerCase());
    if(existing) {
      setSkillTypes(old=>({...old,[existing]:type}));
      setInput('');
      return;
    }
    setSkills(old=>[...old,value]);
    setSkillTypes(old=>({...old,[value]:type}));
    setInput('');
  };
  const remove=(name:string)=>{
    setSkills(old=>old.filter(item=>item!==name));
    setSkillTypes(old=>{const next={...old};delete next[name];return next;});
  };
  const hard=skills.filter(item=>skillTypes[item]!=='soft');
  const soft=skills.filter(item=>skillTypes[item]==='soft');
  const confirm=async()=>{
    try { await onSave(skills); navigate('experience'); }
    catch(error) { Alert.alert('Không thể đồng bộ kỹ năng',error instanceof Error?error.message:'Hãy kiểm tra kết nối rồi thử lại.'); }
  };
  return <>
    <View style={s.pageHeading}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={()=>navigate('education')}><Text style={s.back}>‹</Text></Pressable>
      <View style={s.flex}><Text style={s.cardTitle}>Kỹ năng của bạn</Text><Text style={s.small}>Kỹ năng do bạn tự khai báo</Text></View>
      <Text style={s.link} onPress={confirm}>Lưu thay đổi</Text>
    </View>
    <View style={s.skillSummary}>
      <View style={s.skillSummaryIcon}><Text style={s.skillSummaryIconText}>{skills.length}</Text></View>
      <View style={s.flex}><Text style={s.label}>{skills.length ? 'Kỹ năng trong hồ sơ' : 'Chưa có kỹ năng được thêm'}</Text><Text style={s.small}>Kỹ năng được lưu theo đúng danh mục CareerMatch Web.</Text></View>
    </View>
    <View style={s.searchSkills}>
      <TextInput accessibilityLabel="Tìm hoặc thêm kỹ năng" value={input} onChangeText={setInput} onSubmitEditing={()=>add(input)} placeholder="Tìm kiếm kỹ năng (ví dụ: Python, React, SQL)" placeholderTextColor="#73777f" style={s.skillInput}/>
      <Pressable accessibilityRole="button" accessibilityLabel="Thêm kỹ năng" onPress={()=>add(input)} style={s.addRole}><Text style={s.addRoleText}>Thêm</Text></Pressable>
    </View>
    <View style={s.skillCategorySwitch}>
      <Pressable accessibilityRole="button" accessibilityState={{selected:category==='hard'}} onPress={()=>setCategory('hard')} style={[s.skillCategoryButton,category==='hard'&&s.skillCategorySelected]}><Text style={[s.skillCategoryText,category==='hard'&&s.skillCategoryTextSelected]}>Chuyên môn</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{selected:category==='soft'}} onPress={()=>setCategory('soft')} style={[s.skillCategoryButton,category==='soft'&&s.skillCategorySelected]}><Text style={[s.skillCategoryText,category==='soft'&&s.skillCategoryTextSelected]}>Kỹ năng mềm</Text></Pressable>
    </View>
    <Card title={'Kỹ năng chuyên môn ('+hard.length+')'}>
      {hard.length ? <View style={s.skillChips}>{hard.map(item=><Pressable accessibilityRole="button" accessibilityLabel={'Xóa kỹ năng '+item} key={item} style={s.skillChip} onPress={()=>remove(item)}><Text style={s.skillChipText}>{item}</Text><Text style={s.skillRemove}>×</Text></Pressable>)}</View> : <Text style={s.small}>Chưa thêm kỹ năng chuyên môn.</Text>}
    </Card>
    <Card title={'Kỹ năng mềm ('+soft.length+')'}>
      {soft.length ? <View style={s.skillChips}>{soft.map(item=><Pressable accessibilityRole="button" accessibilityLabel={'Xóa kỹ năng '+item} key={item} style={s.skillChip} onPress={()=>remove(item)}><Text style={s.skillChipText}>{item}</Text><Text style={s.skillRemove}>×</Text></Pressable>)}</View> : <Text style={s.small}>Chưa thêm kỹ năng mềm.</Text>}
    </Card>
    <View style={s.suggestionBox}>
      <Text style={s.label}>Gợi ý từ thiết kế · bạn chọn để thêm</Text>
      <Text style={s.small}>Đây là ví dụ tĩnh, không phải gợi ý được cá nhân hóa.</Text>
      <View style={s.skillChips}>{['Docker','Redis','Agile/Scrum','Tiếng Anh B2'].map(item=><Pressable key={item} onPress={()=>add(item,item==='Tiếng Anh B2'?'soft':'hard')} style={s.skillChip}><Text style={s.skillChipText}>+ {item}</Text></Pressable>)}</View>
    </View>
    <View style={s.educationPrivacy}><Text style={s.educationPrivacyText}>Chỉ kỹ năng khớp với catalog Web mới được đồng bộ. Kỹ năng không có trong danh mục vẫn giữ trong form.</Text></View>
    <Button title="Xác nhận kỹ năng" onPress={confirm}/>
    <Text style={s.demo}>Chạm một kỹ năng đã thêm để xóa khỏi danh sách phiên này.</Text>
  </>;
}function Experience({navigate,values,setValues,onSave}:{navigate:Props['navigate'];values:Record<string,string>;setValues:React.Dispatch<React.SetStateAction<Record<string,string>>>;onSave:(changes:ProfileChanges)=>Promise<unknown>}) {
  type Item = ExperienceDraft;
  const [saving,setSaving]=useState(false);
  const change=(key:string)=>(value:string)=>setValues(old=>({...old,[key]:value}));
  const items:Item[] =(()=>{try{const value=JSON.parse(values.expItems??'[]') as unknown;return Array.isArray(value)?value as Item[]:[];}catch{return [];}})();
  const hasDraft=Boolean([values.expTitle,values.expRole,values.expOrg,values.expTime,values.expDesc].some(value=>value?.trim()));
  const saveDraft=async(finish:boolean)=>{
    if(saving) return;
    const submittedDraft={expTitle:values.expTitle??'',expRole:values.expRole??'',expOrg:values.expOrg??'',expTime:values.expTime??'',expDesc:values.expDesc??''};
    const title=values.expTitle?.trim()??'';
    const role=values.expRole?.trim()??'';
    if(!title||!role) {
      if(finish&&!hasDraft) { navigate('cv-upload'); return; }
      Alert.alert('Chưa đủ thông tin','Nhập tên hoạt động và vai trò, hoặc chọn bỏ qua nếu chưa có kinh nghiệm muốn ghi.');
      return;
    }
    const next:Item[]=[...items,{id:Date.now().toString(),title,role,org:values.expOrg?.trim()??'',time:values.expTime?.trim()??'',description:values.expDesc?.trim()??''}];
    setSaving(true);
    try {
      await onSave({experience:experienceDraftsToProfile(next)});
      setValues(old=>{
        const draftKeys:Array<keyof typeof submittedDraft>=['expTitle','expRole','expOrg','expTime','expDesc'];
        const unchanged=draftKeys.every(key=>(old[key]??'')===submittedDraft[key]);
        return {...old,expItems:JSON.stringify(next),...(unchanged?{expTitle:'',expRole:'',expOrg:'',expTime:'',expDesc:''}:{})};
      });
      if(finish) navigate('cv-upload');
    } catch(error) {
      Alert.alert('Không thể lưu kinh nghiệm',error instanceof Error?error.message:'Kiểm tra kết nối rồi thử lại.');
    } finally { setSaving(false); }
  };
  const remove=async(id:string)=>{
    if(saving) return;
    const next=items.filter(item=>item.id!==id);
    setSaving(true);
    try { await onSave({experience:experienceDraftsToProfile(next)}); setValues(old=>({...old,expItems:JSON.stringify(next)})); }
    catch(error) { Alert.alert('Không thể cập nhật kinh nghiệm',error instanceof Error?error.message:'Kiểm tra kết nối rồi thử lại.'); }
    finally { setSaving(false); }
  };
  return <>
    <View style={s.pageHeading}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={()=>navigate('skills')}><Text style={s.back}>‹</Text></Pressable>
      <View style={s.flex}><Text style={s.cardTitle}>Kinh nghiệm & Hoạt động</Text><Text style={s.small}>Bước 3/4 · đồng bộ với hồ sơ CareerMatch Web</Text></View>
      <Pressable accessibilityRole="button" disabled={saving} onPress={()=>void saveDraft(false)} style={s.addRole}><Text style={s.addRoleText}>+ Thêm</Text></Pressable>
    </View>
    <View style={s.educationBanner}>
      <Text style={s.educationBadge}>MẸO HỒ SƠ · THAM KHẢO</Text>
      <Text style={s.educationCopy}>Dự án môn học, nghiên cứu và hoạt động câu lạc bộ cũng có thể được ghi lại.</Text>
      <Text style={s.educationNote}>Đây là gợi ý nội dung; chưa có phân tích hồ sơ tự động.</Text>
    </View>
    <View style={s.experienceSummary}>
      <Text style={s.label}>{items.length} hoạt động trong hồ sơ Web</Text>
      <Text style={s.small}>{hasDraft?'Bản nháp hiện tại chưa được lưu.':'Bạn có thể thêm một hoạt động hoặc bỏ qua bước này.'}</Text>
    </View>
    {items.map(item=><View key={item.id} style={s.experienceItem}>
      <View style={s.experienceItemHeader}><View style={s.flex}><Text style={s.label}>{item.title}</Text><Text style={s.small}>{[item.role,item.org,item.time].filter(Boolean).join(' · ')}</Text></View><Pressable accessibilityRole="button" disabled={saving} accessibilityLabel={'Xóa '+item.title} onPress={()=>void remove(item.id)} style={s.removeExperience}><Text style={s.removeExperienceText}>×</Text></Pressable></View>
      {!!item.description&&<Text style={s.small}>{item.description}</Text>}
    </View>)}
    <View style={s.educationCard}>
      <Text style={s.cardTitle}>Thêm kinh nghiệm hoặc hoạt động</Text>
      <Field label="Tên dự án / hoạt động *" value={values.expTitle??''} onChange={change('expTitle')} placeholder="Tên hoạt động"/>
      <Field label="Vai trò *" value={values.expRole??''} onChange={change('expRole')} placeholder="Vai trò của bạn"/>
      <Field label="Tổ chức / câu lạc bộ *" value={values.expOrg??''} onChange={change('expOrg')} placeholder="Tên tổ chức"/>
      <Field label="Thời gian *" value={values.expTime??''} onChange={change('expTime')} placeholder="Ví dụ: 09/2023 - 12/2023"/>
      <View style={s.field}><Text style={s.label}>Mô tả</Text><TextInput accessibilityLabel="Mô tả kinh nghiệm" value={values.expDesc??''} onChangeText={change('expDesc')} placeholder="Mô tả đóng góp hoặc kết quả" placeholderTextColor="#73777f" multiline textAlignVertical="top" style={s.educationTextarea}/></View>
      <Pressable accessibilityRole="button" disabled={saving} onPress={()=>void saveDraft(false)} style={s.saveExperience}><Text style={s.saveExperienceText}>{saving?'Đang đồng bộ…':'Lưu hoạt động vào hồ sơ Web'}</Text></Pressable>
    </View>
    <View style={s.suggestionBox}>
      <Text style={s.label}>Tự động nhập dự án</Text>
      <Text style={s.small}>Kết nối GitHub chưa được triển khai. Hãy nhập thông tin thủ công ở trên.</Text>
    </View>
    <Button title="Lưu & Hoàn tất kinh nghiệm" onPress={()=>void saveDraft(true)}/>
    <Pressable accessibilityRole="button" onPress={()=>navigate('cv-upload')} style={s.skipExperience}><Text style={s.profileSecondaryText}>Bỏ qua bước này</Text></Pressable>
    <Text style={s.demo}>Thông tin này được lưu trên CareerMatch Web sau khi máy chủ xác nhận.</Text>
  </>;
}export default function Student({page,navigate,onExit}:Props){ const jobsSession=useJobsSession(); const [notifications,setNotifications]=useState<WebNotification[]>([]); const [unreadCount,setUnreadCount]=useState(0); const [notificationsOpen,setNotificationsOpen]=useState(false); const [notificationsLoading,setNotificationsLoading]=useState(false); const [notificationsError,setNotificationsError]=useState(''); const [values,setValues]=useState<Record<string,string>>({}); const [skills,setSkillsState]=useState<string[]>([]); const skillsEdited=useRef(false); const setSkills:React.Dispatch<React.SetStateAction<string[]>>=next=>{skillsEdited.current=true;setSkillsState(next);}; const profileApi=useStudentProfile(setValues,setSkillsState,skillsEdited); const [skillTypes,setSkillTypes]=useState<Record<string,'hard'|'soft'>>({}); const [priority,setPriority]=useState<string[]>([]); const [answers,setAnswers]=useState<Record<number,number>>({}); const [interviewAnswer,setInterviewAnswer]=useState(''); const [interviewSubmitted,setInterviewSubmitted]=useState(''); const [goalId,setGoalId]=useState('backend'); const [completedByGoal,setCompletedByGoal]=useState<Record<string,string[]>>({}); const completed=completedByGoal[goalId]??[]; const setCompleted:React.Dispatch<React.SetStateAction<string[]>>=(next)=>setCompletedByGoal(old=>({...old,[goalId]:typeof next=== 'function'?next(old[goalId]??[]):next})); const [saved,setSaved]=useState<string[]>([]); const [applications,setApplications]=useState<DemoApplication[]>([]); const [cvOrigin,setCvOrigin]=useState<StudentPage>('experience'); const openCv=(next:StudentPage)=>{if(next==='cv-upload')setCvOrigin(old=>cvEntryOrigin(page,old));navigate(next);}; const isCv=page==='cv-upload'||page==='cv-progress'||page==='cv-result'||page==='cv-skills'; const isJobs=page==='jobs-home'||page==='jobs-search'||page==='jobs-suggestions'||page==='jobs-results'||page==='jobs-filters'||page==='jobs-sort'||page==='job-detail'||page==='company-detail'||page==='jobs-recommended'||page==='job-match'||page==='compare-skills'||page==='jobs-saved'||page==='save-confirmation'||page==='apply-step'||page==='apply-cv'||page==='apply-review'||page==='apply-success'||page==='applications'||page==='application-detail'||page==='application-timeline'; const isCareer=page==='career-home'||page==='career-skills'||page==='career-gap'||page==='career-missing'||page==='career-priority'||page==='career-resources'||page==='career-resource'||page==='career-goals'||page==='career-goal-detail'||page==='career-roadmap'||page==='career-milestones'||page==='career-milestone-detail'||page==='career-progress'||page==='assessment-intro'||page==='assessment-question'||page==='assessment-result'||page==='career-interview'||page==='interview-question'||page==='interview-feedback'||page==='career-privacy'; const hideStudentHeader=['jobs-search','jobs-suggestions','jobs-filters','jobs-sort','job-detail','company-detail','job-match','compare-skills','save-confirmation','apply-step','apply-cv','apply-review','apply-success','application-detail','application-timeline'].includes(page);const hideStudentNav=['jobs-search','jobs-suggestions','jobs-filters','jobs-sort','job-detail','company-detail','compare-skills','save-confirmation','apply-step','apply-cv','apply-review','apply-success','application-detail','application-timeline'].includes(page);const withStudentToken=async<T,>(operation:(token:string)=>Promise<T>):Promise<T>=>{let auth=session.current();if(!auth||auth.user.role!=='STUDENT')throw new Error('Đăng nhập tài khoản sinh viên để xem thông báo.');try{return await operation(auth.accessToken);}catch(error){if(!(error instanceof ApiError)||error.status!==401)throw error;auth=await session.restore();if(!auth||auth.user.role!=='STUDENT')throw error;return operation(auth.accessToken);}}; useEffect(()=>{let active=true;void withStudentToken(token=>notificationsApi.unreadCount(token)).then(result=>{if(active)setUnreadCount(result.unreadCount);}).catch(()=>{});return()=>{active=false;};},[]); const loadNotifications=async()=>{setNotificationsLoading(true);setNotificationsError('');try{const result=await withStudentToken(token=>notificationsApi.list(token));setNotifications(result.items);setUnreadCount(result.unreadCount);}catch(error){setNotificationsError(error instanceof Error?error.message:'Không thể tải thông báo từ Web.');}finally{setNotificationsLoading(false);}}; const openNotifications=()=>{setNotificationsOpen(true);void loadNotifications();}; const openNotification=async(item:WebNotification)=>{try{let read=item;if(!item.readAt)read=await withStudentToken(token=>notificationsApi.markRead(token,item.id));setNotifications(old=>old.map(value=>value.id===item.id?read:value));if(!item.readAt)setUnreadCount(old=>Math.max(0,old-1));setNotificationsOpen(false);const destination=notificationDestination(item.data);if(destination?.kind==='application'){jobsSession.setApplicationId(destination.id);navigate('application-detail');}else if(destination?.kind==='job'){jobsSession.setSelectedId(destination.id);navigate('job-detail');}}catch(error){Alert.alert('Không thể mở thông báo',error instanceof Error?error.message:'Kiểm tra kết nối rồi thử lại.');}}; const markNotificationsRead=async()=>{try{await withStudentToken(token=>notificationsApi.markAllRead(token));setNotifications(old=>old.map(item=>item.readAt?item:{...item,readAt:new Date().toISOString()}));setUnreadCount(0);}catch(error){Alert.alert('Không thể cập nhật thông báo',error instanceof Error?error.message:'Kiểm tra kết nối rồi thử lại.');}};
return <SafeAreaView style={s.safe}>{!hideStudentHeader&&<View style={s.header}><Image source={require('./assets/figma-logo.png')} style={s.logo}/><Text style={s.headerTitle}>CareerMatch AI</Text><Pressable accessibilityRole="button" accessibilityLabel={unreadCount?`Thông báo, ${unreadCount} chưa đọc`:"Thông báo"} onPress={openNotifications} style={studentNotificationStyles.bell}><Text style={s.headerIcon}>♧</Text>{unreadCount>0&&<View style={studentNotificationStyles.badge}><Text style={studentNotificationStyles.badgeText}>{unreadCount>99?"99+":unreadCount}</Text></View>}</Pressable><Text onPress={onExit} style={s.headerIcon}>↪</Text></View>}<KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{page==='student-home'?<Home navigate={openCv} values={values} skills={skills}/>:page==='profile-one'?<ProfileOne navigate={navigate} values={values} setValues={setValues} onSave={profileApi.saveProfile}/>:page==='profile-two'?<ProfileTwo navigate={navigate} values={values} setValues={setValues} onSave={profileApi.saveProfile}/>:page==='education'?<Education navigate={navigate} values={values} setValues={setValues} onSave={profileApi.saveProfile}/>:page==='skills'?<Skills navigate={navigate} skills={skills} setSkills={setSkills} skillTypes={skillTypes} setSkillTypes={setSkillTypes} onSave={profileApi.saveSkills}/> :page==='experience'?<Experience navigate={openCv} values={values} setValues={setValues} onSave={profileApi.saveProfile}/>:isCv?<Cv page={page} navigate={navigate} onBack={()=>navigate(cvOrigin)} skills={skills} setSkills={setSkills} onSaveSkills={profileApi.saveSkills}/>:isJobs?<Jobs session={jobsSession} page={page} navigate={openCv} saved={saved} setSaved={setSaved} skills={skills} profile={profileApi.profile} applications={applications} setApplications={setApplications}/>:isCareer?<Career page={page} navigate={navigate} skills={skills} priority={priority} setPriority={setPriority} goalId={goalId} setGoalId={setGoalId} completed={completed} setCompleted={setCompleted} answers={answers} setAnswers={setAnswers} interviewAnswer={interviewAnswer} setInterviewAnswer={setInterviewAnswer} interviewSubmitted={interviewSubmitted} setInterviewSubmitted={setInterviewSubmitted}/>:null}</ScrollView></KeyboardAvoidingView>{!hideStudentNav&&<View style={s.nav}>{(['Home','Jobs','Growth','Applied','Profile'] as const).map((item,index)=>{const applied=page==='applications'||page==='application-detail'||page==='application-timeline';const selected=index===0&&page==='student-home'||index===1&&isJobs&&!applied||index===2&&isCareer||index===3&&applied||index===4&&!isJobs&&!isCareer&&page!=='student-home';const icon=[studentNavIcons.home,studentNavIcons.jobs,studentNavIcons.growth,studentNavIcons.applied,studentNavIcons.profile][index];const target:StudentPage[]=['student-home','jobs-home','career-home','applications','profile-one'];return <Pressable accessibilityRole="button" accessibilityLabel={item} accessibilityState={{selected}} key={item} onPress={()=>navigate(target[index])} style={s.navButton}><ExpoImage source={{uri:icon}} contentFit="contain" style={[s.navIcon,{tintColor:selected?'#0051d5':'#43474f'}]}/><Text style={[s.navItem,selected&&s.navSelected]}>{item}</Text></Pressable>})}</View>}<Modal visible={notificationsOpen} transparent animationType="slide" onRequestClose={()=>setNotificationsOpen(false)}><View style={studentNotificationStyles.backdrop}><View style={studentNotificationStyles.sheet}><View style={studentNotificationStyles.header}><View style={s.flex}><Text style={studentNotificationStyles.title}>Thông báo</Text><Text style={studentNotificationStyles.subtitle}>{unreadCount} chưa đọc · từ CareerMatch Web</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng thông báo" onPress={()=>setNotificationsOpen(false)}><Text style={studentNotificationStyles.close}>×</Text></Pressable></View><Pressable accessibilityRole="button" disabled={!unreadCount} onPress={()=>void markNotificationsRead()} style={studentNotificationStyles.markAll}><Text style={studentNotificationStyles.markAllText}>Đánh dấu tất cả đã đọc</Text></Pressable>{notificationsLoading&&<View style={studentNotificationStyles.center}><ActivityIndicator/><Text style={s.small}>Đang tải thông báo…</Text></View>}{!!notificationsError&&<View style={studentNotificationStyles.center}><Text style={s.small}>{notificationsError}</Text><Pressable accessibilityRole="button" onPress={()=>void loadNotifications()}><Text style={s.link}>Thử lại</Text></Pressable></View>}<ScrollView keyboardShouldPersistTaps="handled" style={studentNotificationStyles.list}>{!notificationsLoading&&!notificationsError&&notifications.length===0&&<View style={studentNotificationStyles.center}><Text style={s.label}>Chưa có thông báo</Text></View>}{notifications.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:!item.readAt}} onPress={()=>void openNotification(item)} style={[studentNotificationStyles.item,!item.readAt&&studentNotificationStyles.unread]}><View style={studentNotificationStyles.itemHeader}><Text style={studentNotificationStyles.itemTitle}>{item.title}</Text><Text style={studentNotificationStyles.dot}>{item.readAt?'○':'●'}</Text></View><Text style={s.small}>{item.body}</Text><Text style={studentNotificationStyles.date}>{new Date(item.createdAt).toLocaleString()}</Text></Pressable>)}</ScrollView></View></View></Modal></SafeAreaView>; }
const s=StyleSheet.create({experienceItem:{backgroundColor:'#fff',padding:12,borderRadius:10,gap:8},experienceItemHeader:{flexDirection:'row',alignItems:'flex-start',gap:10},removeExperience:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:'#f2f4f6'},removeExperienceText:{fontSize:20,color:'#73777f'},saveExperience:{minHeight:44,marginTop:8,alignItems:'center',justifyContent:'center',backgroundColor:'#d4e3ff',borderRadius:8},saveExperienceText:{fontSize:13,fontWeight:'600',color:'#163b65'},skipExperience:{minHeight:40,alignItems:'center',justifyContent:'center'},experienceSummary:{backgroundColor:'#eceef0',padding:12,borderRadius:12,gap:4},educationStep:{fontSize:11,color:'#73777f',fontWeight:'600'},educationToggle:{flexDirection:'row',alignItems:'center',gap:12,marginTop:8,padding:12,backgroundColor:'#f2f4f6',borderRadius:10},toggleTrack:{width:40,height:24,borderRadius:14,backgroundColor:'#bfc4ca',padding:3,justifyContent:'center'},toggleTrackOn:{backgroundColor:'#0051d5'},toggleThumb:{width:18,height:18,borderRadius:9,backgroundColor:'#fff'},toggleThumbOn:{alignSelf:'flex-end'},educationTextarea:{minHeight:94,backgroundColor:'#f0f2f4',borderRadius:8,paddingHorizontal:12,paddingVertical:10,fontSize:14,fontFamily:'RobotoFlex',color:'#191c1e'},educationPrivacy:{padding:10,backgroundColor:'#e9f9ee',borderRadius:8},educationPrivacyText:{fontSize:11,lineHeight:16,color:'#00522c'},educationBanner:{backgroundColor:'#153b65',borderRadius:12,padding:16,gap:6},educationBadge:{alignSelf:'flex-start',overflow:'hidden',backgroundColor:'#96f7b5',borderRadius:12,paddingHorizontal:8,paddingVertical:4,color:'#00522c',fontSize:10,fontWeight:'700'},educationCopy:{color:'white',fontSize:14,lineHeight:20},educationNote:{color:'#d4e3ff',fontSize:11,lineHeight:16},educationCard:{backgroundColor:'white',borderRadius:12,padding:16,gap:12},educationCardHeader:{flexDirection:'row',alignItems:'center',gap:10},educationMark:{width:42,height:42,borderRadius:10,backgroundColor:'#d4e3ff',alignItems:'center',justifyContent:'center'},educationMarkText:{color:'#0051d5',fontWeight:'700',fontSize:18},educationDates:{flexDirection:'row',gap:10},educationInset:{backgroundColor:'#f2f4f6',padding:12,borderRadius:10},profilePhotoBlock:{alignItems:'center',gap:8},roleEntry:{flexDirection:'row',alignItems:'center',gap:8},addRole:{minHeight:44,justifyContent:'center',paddingHorizontal:14,backgroundColor:'#d4e3ff',borderRadius:8},addRoleText:{color:'#002549',fontSize:13,fontWeight:'700'},profileChips:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8},profileChip:{flexDirection:'row',alignItems:'center',gap:8,borderRadius:18,backgroundColor:'#d4e3ff',paddingVertical:8,paddingHorizontal:12},profileChipSelected:{backgroundColor:'#b7ccff'},profileChipText:{color:'#163b65',fontSize:12,fontWeight:'500'},profileChipClose:{color:'#163b65',fontSize:16},salaryFields:{flexDirection:'row',gap:10},profileActions:{flexDirection:'row',alignItems:'center',gap:8},profileSecondary:{height:48,justifyContent:'center',paddingHorizontal:12,backgroundColor:'#eceef0',borderRadius:8},profileSecondaryText:{color:'#002549',fontWeight:'600',fontSize:12},profileHeader:{flexDirection:'row',alignItems:'center',gap:8},profileBack:{width:36,height:40,justifyContent:'center'},profileStep:{width:36,textAlign:'right',fontSize:11,color:'#73777f'},radioCircle:{height:20,width:20,borderRadius:10,backgroundColor:'#e1e4e7',alignItems:'center',justifyContent:'center'},radioSelected:{backgroundColor:'#0051d5'},radioTick:{fontSize:12,color:'white',fontWeight:'700'},pageHeading:{flexDirection:'row',alignItems:'center',gap:12},syncBadge:{alignSelf:'flex-start',backgroundColor:'#d4e3ff',borderRadius:12,overflow:'hidden',paddingHorizontal:8,paddingVertical:3,color:'#0051d5',fontSize:11,fontWeight:'600'},searchSkills:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderRadius:8,paddingHorizontal:12,gap:8},skillSummary:{flexDirection:'row',alignItems:'center',gap:12,padding:12,backgroundColor:'#fff',borderRadius:12},skillSummaryIcon:{width:46,height:46,borderRadius:23,borderWidth:4,borderColor:'#d4e3ff',alignItems:'center',justifyContent:'center'},skillSummaryIconText:{fontSize:16,fontWeight:'700',color:'#0051d5'},skillCategorySwitch:{flexDirection:'row',padding:4,backgroundColor:'#eceef0',borderRadius:10},skillCategoryButton:{flex:1,minHeight:40,alignItems:'center',justifyContent:'center',borderRadius:8},skillCategorySelected:{backgroundColor:'#fff'},skillCategoryText:{fontSize:12,color:'#43474f',fontWeight:'600'},skillCategoryTextSelected:{color:'#0051d5'},skillChipText:{fontSize:12,color:'#191c1e'},skillRemove:{fontSize:16,color:'#73777f'}, skillInput:{flex:1,height:48,fontFamily:'RobotoFlex',fontSize:14,color:'#191c1e'},skillChips:{flexDirection:'row',flexWrap:'wrap',gap:8},skillChip:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'white',borderRadius:24,paddingVertical:8,paddingHorizontal:12},countBadge:{backgroundColor:'#e6e8ea',borderRadius:12,overflow:'hidden',paddingHorizontal:8,paddingVertical:2,fontSize:11,color:'#43474f'},suggestionBox:{backgroundColor:'#eceef0',borderRadius:12,padding:12,gap:10},safe:{flex:1,backgroundColor:'#f7f9fb'},flex:{flex:1},header:{height:56,flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:10,backgroundColor:'#fff'},logo:{width:32,height:32,borderRadius:6},headerTitle:{fontSize:16,fontWeight:'700',color:'#002549',flex:1},headerIcon:{fontSize:20,color:'#002549',paddingHorizontal:6},content:{padding:16,gap:16,paddingBottom:32},card:{backgroundColor:'white',borderRadius:12,padding:16,gap:8},cardTitle:{fontWeight:'700',fontSize:18,color:'#002549'},row:{flexDirection:'row',alignItems:'center',gap:12},avatar:{width:56,height:56,borderRadius:28},small:{fontSize:12,lineHeight:18,color:'#43474f'},label:{fontSize:14,lineHeight:20,fontWeight:'600',color:'#002549'},progressBox:{backgroundColor:'#f2f4f6',borderRadius:8,padding:12,flexDirection:'row',alignItems:'center',gap:12},progressCircle:{color:'#0051d5',borderWidth:4,borderColor:'#d4e3ff',borderRadius:24,width:48,height:48,textAlign:'center',textAlignVertical:'center',fontWeight:'700',fontSize:12},link:{color:'#0051d5',fontWeight:'700',fontSize:12},upload:{backgroundColor:'#002549',borderRadius:12,padding:16,gap:8},uploadBadge:{color:'white',backgroundColor:'#0051d5',overflow:'hidden',borderRadius:20,alignSelf:'flex-start',fontSize:11,paddingHorizontal:8,paddingVertical:4},uploadTitle:{color:'white',fontSize:18,fontWeight:'700',marginTop:12},uploadDescription:{color:'#b6c8de',fontSize:12,lineHeight:18},uploadButton:{backgroundColor:'#0051d5',height:48,borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:8},button:{backgroundColor:'#153b65',borderRadius:8,height:48,alignItems:'center',justifyContent:'center'},buttonText:{color:'white',fontWeight:'700',fontSize:14},demo:{color:'#73777f',fontSize:11,lineHeight:16,textAlign:'center'},choice:{flexDirection:'row',alignItems:'center',gap:10,padding:10,backgroundColor:'#f2f4f6',borderRadius:8,marginTop:6},choiceSelected:{backgroundColor:'#eff4ff'},choiceRadio:{fontSize:22,color:'#0051d5'},center:{textAlign:'center'},green:{backgroundColor:'#d8f7e4',padding:16,borderRadius:12},back:{fontSize:28,color:'#002549'},track:{height:6,backgroundColor:'#e6e8ea',borderRadius:6},fill:{height:6,backgroundColor:'#0051d5',borderRadius:6},banner:{padding:12,backgroundColor:'#e5efff',borderRadius:12,gap:4},profileAvatar:{height:96,width:96,borderRadius:48,alignSelf:'center'},field:{gap:6,marginTop:8},input:{height:48,backgroundColor:'#f0f2f4',borderRadius:8,paddingHorizontal:12,fontSize:14,fontFamily:'RobotoFlex',color:'#191c1e'},nav:{height:64,backgroundColor:'#f7f9fb',flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navButton:{minWidth:56,minHeight:44,alignItems:'center',justifyContent:'center',gap:2},navIcon:{width:19,height:19},navItem:{textAlign:'center',color:'#43474f',fontSize:11,lineHeight:14,letterSpacing:0.33,fontWeight:'500'},navSelected:{color:'#0051d5'}});

const studentNotificationStyles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: { maxHeight: '82%', minHeight: 280, backgroundColor: '#f7f9fb', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 18, fontWeight: '700', color: '#002549' },
  subtitle: { fontSize: 12, color: '#73777f', marginTop: 3 },
  close: { fontSize: 28, color: '#43474f', paddingHorizontal: 6 },
  markAll: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 10 },
  markAllText: { color: '#0051d5', fontSize: 12, fontWeight: '700' },
  center: { minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 },
  list: { flexGrow: 0 },
  item: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, gap: 6 },
  unread: { borderWidth: 1, borderColor: '#b7ccff' },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  itemTitle: { flex: 1, color: '#002549', fontSize: 14, lineHeight: 20, fontWeight: '700' },
  dot: { color: '#0051d5', fontSize: 12 },
  date: { color: '#73777f', fontSize: 10, marginTop: 2 },
  bell: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  badge: { position: 'absolute', right: -2, top: -2, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: '#d93025', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#fff', fontSize: 9, lineHeight: 12, fontWeight: '700' },
});
