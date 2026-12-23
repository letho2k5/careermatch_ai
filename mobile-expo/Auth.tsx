import React, { useState } from 'react';
import { figmaCanvas, figmaColors } from './theme/figmaTokens';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export type AuthPage = 'signup' | 'verify' | 'login' | 'forgot' | 'reset';
type Props = { page: AuthPage; navigate: (page: AuthPage | 'choose-role' | 'welcome') => void; onDemo: () => void };

function Input({ label, value, onChange, placeholder, secure, numeric }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; secure?: boolean; numeric?: boolean }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput style={s.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#aeb4bf" autoCapitalize="none" keyboardType={numeric ? 'number-pad' : label.toLowerCase().includes('email') ? 'email-address' : 'default'} secureTextEntry={secure} /></View>;
}
function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={s.button} onPress={onPress}><Text style={s.buttonText}>{title}  →</Text></Pressable>;
}
function Heading({ title, description, center }: { title: string; description: string; center?: boolean }) {
  return <><Text style={[s.heading, center && s.center]}>{title}</Text><Text style={[s.body, center && s.center]}>{description}</Text></>;
}
const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const passwordValid = (value: string) => value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value);

export default function Auth({ page, navigate, onDemo }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);
  const go = (next: AuthPage | 'choose-role' | 'welcome') => { setError(''); navigate(next); };
  const demo = () => Alert.alert('Chưa kết nối', 'Chức năng này chưa kết nối backend trong bản React Native.');
  const signup = () => {
    if (!name.trim() || !emailValid(email)) return setError('Vui lòng nhập họ tên và email hợp lệ.');
    if (!passwordValid(password)) return setError('Mật khẩu cần ít nhất 8 ký tự, có chữ hoa và chữ số.');
    if (password !== confirm) return setError('Mật khẩu xác nhận không trùng khớp.');
    if (!agreed) return setError('Vui lòng đồng ý với điều khoản.');
    setPassword(''); setConfirm(''); go('verify');
  };
  const login = () => {
    if (!emailValid(email) || !password) return setError('Vui lòng nhập email hợp lệ và mật khẩu.');
    setPassword(''); demo();
  };
  const forgot = () => {
    if (!emailValid(email)) return setError('Vui lòng nhập email hợp lệ.');
    Alert.alert('Bản demo', 'Chưa gửi email khôi phục. Bạn có thể xem màn hình đặt lại mật khẩu.', [{ text: 'Tiếp tục', onPress: () => go('reset') }]);
  };
  const reset = () => {
    if (!passwordValid(password)) return setError('Mật khẩu cần ít nhất 8 ký tự, có chữ hoa và chữ số.');
    if (password !== confirm) return setError('Mật khẩu xác nhận không trùng khớp.');
    setPassword(''); setConfirm(''); Alert.alert('Bản demo', 'Mật khẩu chưa được thay đổi trên máy chủ.', [{ text: 'Đăng nhập', onPress: () => go('login') }]);
  };
  const back = page === 'signup' ? 'choose-role' : page === 'verify' ? 'signup' : page === 'forgot' ? 'login' : page === 'reset' ? 'forgot' : 'welcome';
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    {page !== 'login' && <View style={s.top}><Pressable onPress={() => go(back)} style={s.back}><Text style={s.backText}>‹</Text></Pressable><Text style={s.tag}>{page === 'signup' ? '✧ Bước 1/2' : '◆ SDG 8 • BẢO MẬT TÀI KHOẢN'}</Text></View>}
    {page === 'signup' && <><View style={s.progress}><View style={s.progressBar} /></View><View style={s.campus}><Image source={require('./assets/figma-campus.png')} style={s.campusImage}/><View style={s.flex}><Text style={s.campusTag}>✿ Verified Campus</Text><Text style={s.small}>Huy hiệu tín nhiệm tự động với email trường</Text></View></View><Heading title="Tạo tài khoản sinh viên" description="Sử dụng email trường đại học để nhận huy hiệu xác minh sinh viên và mở khóa việc làm SDG 8 tuyển thẳng." />
      <Input label="Họ và tên" value={name} onChange={setName} placeholder="Nguyễn Văn An" /><Input label="Email trường (.edu.vn)" value={email} onChange={setEmail} placeholder="an.nguyen@hcmut.edu.vn" /><Input label="Mật khẩu" value={password} onChange={setPassword} placeholder="Tối thiểu 8 ký tự" secure /><Input label="Xác nhận mật khẩu" value={confirm} onChange={setConfirm} placeholder="Nhập lại mật khẩu" secure />
      <Pressable onPress={() => setAgreed(!agreed)} style={s.checkRow}><Text style={s.check}>{agreed ? '☑' : '☐'}</Text><Text style={s.small}>Tôi đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư dữ liệu CV</Text></Pressable>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Tạo tài khoản" onPress={signup} /><Text style={s.demo}>Bản demo: chưa tạo tài khoản hoặc gửi email thật.</Text><Text style={s.separator}>────────  Hoặc đăng ký bằng  ────────</Text><View style={s.social}><Pressable onPress={demo} style={s.socialButton}><Text>Google</Text></Pressable><Pressable onPress={demo} style={s.socialButton}><Text>LinkedIn</Text></Pressable></View><Text style={s.bottom}>Đã có tài khoản?  <Text style={s.link} onPress={() => go('login')}>Đăng nhập ngay</Text></Text></>}
    {page === 'verify' && <><Text style={s.heroIcon}>✉</Text><Heading center title="Xác thực email của bạn" description={`Bản demo: chưa gửi mã xác thực đến ${email || 'email của bạn'}.`} /><Input label="Mã xác thực 6 chữ số" value={code} onChange={value => setCode(value.replace(/\D/g, '').slice(0, 6))} placeholder="Nhập mã" numeric /><View style={s.info}><Text style={s.label}>Mẹo kiểm tra hộp thư</Text><Text style={s.small}>Kiểm tra cả hộp thư Rác (Spam) hoặc Quảng cáo.</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Xem màn đăng nhập" onPress={() => go('login')} /><Text style={s.bottom} onPress={() => go('signup')}>✎ Đổi địa chỉ email khác</Text></>}
    {page === 'login' && <><Image source={require('./assets/figma-logo.png')} style={s.logo}/><Text style={s.brand}>CAREERMATCH AI ● Sinh Viên</Text><Heading center title="Chào mừng trở lại! 👋" description="Đăng nhập để tiếp tục theo dõi tiến độ ứng tuyển và cơ hội việc làm." /><View style={s.panel}><Input label="Email sinh viên" value={email} onChange={setEmail} placeholder="an.nguyen@hcmut.edu.vn" /><Input label="Mật khẩu" value={password} onChange={setPassword} placeholder="Mật khẩu" secure /><View style={s.row}><Text onPress={() => setRemember(!remember)} style={s.small}>{remember ? '☑' : '☐'} Ghi nhớ đăng nhập</Text><Text style={s.link} onPress={() => go('forgot')}>Quên mật khẩu?</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Đăng nhập" onPress={login} /><Text style={s.demo}>Chưa kết nối đăng nhập trong bản React Native.</Text><Text style={s.separator}>──────  HOẶC TIẾP TỤC VỚI  ──────</Text><View style={s.social}><Pressable onPress={demo} style={s.socialButton}><Text>Google</Text></Pressable><Pressable onPress={demo} style={s.socialButton}><Text>LinkedIn</Text></Pressable></View></View><Text style={s.bottom}>Chưa có tài khoản?  <Text style={s.link} onPress={() => go('signup')}>Đăng ký ngay</Text></Text><Text style={s.sdg}>UN SDG 8: Việc làm bền vững & Tăng trưởng kinh tế</Text></>}
    {page === 'forgot' && <><Text style={s.heroIcon}>◉</Text><Heading center title="Quên mật khẩu?" description="Đừng lo lắng! Nhập địa chỉ email trường của bạn để xem bước khôi phục." /><View style={s.panel}><Input label="Email đã đăng ký" value={email} onChange={setEmail} placeholder="ví dụ: an.nguyen@hcmut.edu.vn" /><View style={s.info}><Text style={s.small}>Liên kết đặt lại có hiệu lực trong vòng 15 phút khi dịch vụ được kết nối.</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Gửi liên kết khôi phục" onPress={forgot} /></View><Text style={[s.bottom,s.link]} onPress={() => go('login')}>← Quay lại Đăng nhập</Text></>}
    {page === 'reset' && <><Text style={s.heroIcon}>◆</Text><Heading center title="Thiết lập mật khẩu mới" description="Mật khẩu mới của bạn phải khác với các mật khẩu đã sử dụng trước đây để bảo vệ tài khoản nghề nghiệp." /><View style={s.panel}><Input label="Mật khẩu mới" value={password} onChange={setPassword} placeholder="Nhập mật khẩu mới" secure /><View style={s.info}><Text style={s.label}>QUY CHUẨN MẬT KHẨU</Text><Text style={s.small}>✓ Tối thiểu 8 ký tự{ '\n' }✓ Chứa ít nhất một chữ hoa{ '\n' }✓ Chứa ít nhất một chữ số</Text></View><Input label="Xác nhận mật khẩu mới" value={confirm} onChange={setConfirm} placeholder="Nhập lại mật khẩu mới" secure />{ !!error && <Text style={s.error}>{error}</Text>}<Button title="Cập nhật mật khẩu" onPress={reset} /></View></>}
    {page === 'login' && <Text style={[s.bottom,s.link]} onPress={onDemo}>Xem trang chủ sinh viên (demo)</Text>}
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:figmaCanvas},flex:{flex:1},content:{paddingHorizontal:16,paddingBottom:32},top:{height:68,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{width:44,height:44,borderRadius:22,backgroundColor:figmaColors.surfaceContainer,alignItems:'center',justifyContent:'center'},backText:{fontSize:32,color:figmaColors.primary},tag:{color:figmaColors.tertiaryTone30,backgroundColor:'#d8f7e4',overflow:'hidden',borderRadius:20,paddingHorizontal:12,paddingVertical:6,fontWeight:'600',fontSize:11},progress:{height:6,backgroundColor:figmaColors.surfaceContainerHigh,borderRadius:6,marginVertical:8},progressBar:{height:6,width:'50%',backgroundColor:'#316bf3',borderRadius:6},campus:{backgroundColor:'white',padding:12,borderRadius:12,flexDirection:'row',alignItems:'center',gap:12,marginVertical:8},campusImage:{height:56,width:56,borderRadius:12},campusTag:{color:figmaColors.tertiaryTone30,fontWeight:'600',fontSize:11},heading:{color:figmaColors.primary,fontSize:26,lineHeight:34,fontWeight:'700',marginTop:18},body:{color:figmaColors.onSurfaceVariant,fontSize:14,lineHeight:23,marginTop:4},center:{textAlign:'center'},field:{marginTop:14,gap:6},label:{color:figmaColors.primary,fontSize:14,fontWeight:'600'},input:{height:48,backgroundColor:'#f0f2f4',borderRadius:8,paddingHorizontal:16,color:figmaColors.onSurface,fontSize:14},small:{fontSize:12,lineHeight:18,color:figmaColors.onSurfaceVariant},checkRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:16,paddingRight:20},check:{fontSize:24,color:figmaColors.secondary},error:{color:'#b3261e',fontSize:12,marginTop:10},button:{height:48,backgroundColor:figmaColors.brandPrimary,borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:16},buttonText:{color:'white',fontSize:14,fontWeight:'700'},demo:{fontSize:11,lineHeight:16,color:figmaColors.outline,textAlign:'center',marginTop:8},separator:{textAlign:'center',fontSize:12,color:figmaColors.outline,marginVertical:12},social:{flexDirection:'row',gap:8},socialButton:{flex:1,height:48,backgroundColor:'#f0f2f4',borderRadius:8,alignItems:'center',justifyContent:'center'},bottom:{textAlign:'center',color:figmaColors.onSurfaceVariant,marginTop:18,fontSize:14},link:{fontSize:13,color:figmaColors.secondary,fontWeight:'700'},heroIcon:{alignSelf:'center',marginTop:20,width:96,height:96,borderRadius:48,overflow:'hidden',backgroundColor:figmaColors.primaryTone90,color:figmaColors.primary,fontSize:42,textAlign:'center',textAlignVertical:'center'},info:{backgroundColor:'#f0f2f4',padding:12,borderRadius:8,marginTop:16,gap:5},logo:{width:64,height:64,alignSelf:'center',marginTop:55,borderRadius:12},brand:{fontSize:11,color:figmaColors.secondary,fontWeight:'600',textAlign:'center',marginTop:12},panel:{backgroundColor:'white',borderRadius:12,padding:16,marginTop:24},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:14},sdg:{alignSelf:'center',color:figmaColors.tertiaryTone30,backgroundColor:'#d8f7e4',borderRadius:20,overflow:'hidden',paddingHorizontal:12,paddingVertical:5,fontSize:11,marginTop:24}});
