import React, { useEffect, useState } from 'react';
import { figmaCanvas, figmaColors } from './theme/figmaTokens';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Text from './theme/FigmaText';
import { authIcons } from './theme/authIcons';
import { welcomeIcons } from './theme/welcomeIcons';
import { loginErrorMessage } from './api/loginErrors';
import { isValidAccountPassword } from './api/passwordPolicy';

export type AuthPage = 'signup' | 'verify' | 'login' | 'forgot' | 'reset';
type Props = {
  page: AuthPage;
  navigate: (page: AuthPage | 'choose-role' | 'welcome') => void;
  onDemo: () => void;
  onLogin: (email: string, password: string, remember: boolean) => Promise<void>;
  onRegister: (fullName: string, email: string, password: string) => Promise<{ verificationSent: boolean }>;
  onResendVerification: (email: string) => Promise<void>;
  onRequestPasswordReset: (email: string) => Promise<void>;
  onResetPassword: (token: string, newPassword: string) => Promise<void>;
  resetToken: string | null;
};

function Input({ label, value, onChange, placeholder, secure, numeric, white, hint, caption }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; secure?: boolean; numeric?: boolean; white?: boolean; hint?: string; caption?: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const icon = secure ? authIcons['auth-lock'] : label.toLowerCase().includes('email') ? authIcons['auth-email'] : authIcons['auth-person'];
  return <View style={s.field}><View style={s.fieldHeading}><Text style={s.label}>{label}</Text>{hint && <Text style={s.fieldHint}>{hint}</Text>}</View><View style={[s.inputRow, white && s.inputWhite]}><ExpoImage source={{ uri: icon }} style={s.inputIcon} /><TextInput accessibilityLabel={label} style={s.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#aeb4bf" autoCapitalize="none" keyboardType={numeric ? 'number-pad' : label.toLowerCase().includes('email') ? 'email-address' : 'default'} secureTextEntry={secure && !showPassword} />{secure && <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onPress={() => setShowPassword(!showPassword)} style={s.eyeButton}><ExpoImage source={require('./assets/figma-icons/auth-eye.svg')} style={s.eyeIcon} contentFit="contain" /></Pressable>}</View>{caption && <Text style={s.fieldCaption}>{caption}</Text>}</View>;
}
function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" style={s.button} onPress={onPress}><Text style={s.buttonText}>{title}</Text><ExpoImage source={{ uri: welcomeIcons.arrow }} style={{ width: 12, height: 12 }} /></Pressable>;
}
function SocialButtons({ onPress, white = false }: { onPress: () => void; white?: boolean }) { return <View style={s.social}><Pressable accessibilityRole="button" onPress={onPress} style={[s.socialButton, white && s.inputWhite]}><ExpoImage source={{ uri: authIcons['auth-google'] }} style={s.socialIcon} /><Text style={s.socialLabel}>Google</Text></Pressable><Pressable accessibilityRole="button" onPress={onPress} style={[s.socialButton, white && s.inputWhite]}><ExpoImage source={{ uri: authIcons['auth-linkedin'] }} style={s.socialIcon} /><Text style={s.socialLabel}>LinkedIn</Text></Pressable></View>; }
function HeroIcon({ icon }: { icon: string }) { return <View style={s.heroIcon}><ExpoImage source={{ uri: icon }} style={s.heroImage} contentFit="contain" /></View>; }
function Heading({ title, description, center }: { title: string; description: string; center?: boolean }) {
  return <><Text style={[s.heading, center && s.center]}>{title}</Text><Text style={[s.body, center && s.center]}>{description}</Text></>;
}
const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const passwordValid = isValidAccountPassword;

function actionErrorMessage(error: unknown): string {
  const failure = typeof error === 'object' && error !== null ? error as { kind?: string; status?: number; code?: string } : {};
  if (failure.kind === 'network' || failure.kind === 'timeout') return 'Không kết nối được máy chủ. Hãy kiểm tra Wi-Fi rồi thử lại.';
  if (failure.kind === 'configuration') return 'Ứng dụng chưa được cấu hình địa chỉ API phù hợp.';
  if (failure.code === 'EMAIL_ALREADY_EXISTS') return 'Email này đã được đăng ký. Hãy đăng nhập hoặc yêu cầu gửi lại liên kết xác minh.';
  if (failure.code === 'VALIDATION_ERROR') return 'Thông tin chưa hợp lệ. Hãy kiểm tra họ tên, email và mật khẩu từ 12 đến 128 ký tự.';
  if (failure.status === 429) return 'Bạn thao tác quá nhanh. Hãy đợi một lúc rồi thử lại.';
  return 'Không thể hoàn tất yêu cầu. Hãy kiểm tra thông tin và thử lại.';
}

export default function Auth({ page, navigate, onDemo, onLogin, onRegister, onResendVerification, onRequestPasswordReset, onResetPassword, resetToken }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [working, setWorking] = useState(false);
  useEffect(() => {
    if (page !== 'verify' || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [page, resendIn]);
  const go = (next: AuthPage | 'choose-role' | 'welcome') => { setError(''); navigate(next); };
  const demo = () => Alert.alert('Chưa kết nối', 'Chức năng này chưa kết nối backend trong bản React Native.');
  const signup = async () => {
    if (!name.trim() || !emailValid(email)) return setError('Vui lòng nhập họ tên và email hợp lệ.');
    if (!passwordValid(password)) return setError('Mật khẩu cần từ 12 đến 128 ký tự.');
    if (password !== confirm) return setError('Mật khẩu xác nhận không trùng khớp.');
    if (!agreed) return setError('Vui lòng đồng ý với điều khoản.');
    if (working) return;
    setWorking(true);
    setError('');
    try {
      const result = await onRegister(name, email, password);
      setPassword(''); setConfirm(''); setResendIn(result.verificationSent ? 45 : 0); go('verify');
      if (result.verificationSent) Alert.alert('Kiểm tra email', 'CareerMatch đã yêu cầu gửi liên kết xác minh tới địa chỉ email bạn vừa đăng ký.');
      else setError('Tài khoản đã được tạo nhưng chưa gửi được email xác minh. Kiểm tra kết nối, rồi dùng nút “Gửi lại liên kết”.');
    } catch (failure) {
      setError(actionErrorMessage(failure));
    } finally {
      setWorking(false);
    }
  };
  const login = async () => {
    if (!emailValid(email) || !password) return setError('Vui lòng nhập email hợp lệ và mật khẩu.');
    if (loggingIn) return;
    setLoggingIn(true);
    setError('');
    try { await onLogin(email, password, remember); setPassword(''); }
    catch (error) { setError(loginErrorMessage(error)); }
    finally { setLoggingIn(false); }
  };
  const forgot = async () => {
    if (!emailValid(email)) return setError('Vui lòng nhập email hợp lệ.');
    if (working) return;
    setWorking(true);
    setError('');
    try {
      await onRequestPasswordReset(email);
      Alert.alert('Kiểm tra email', 'Nếu địa chỉ email tồn tại, hệ thống sẽ gửi liên kết đặt lại mật khẩu.');
    } catch (failure) {
      setError(actionErrorMessage(failure));
    } finally {
      setWorking(false);
    }
  };
  const reset = async () => {
    if (!resetToken) return setError('Hãy mở liên kết đặt lại mật khẩu trong email trước.');
    if (!passwordValid(password)) return setError('Mật khẩu cần từ 12 đến 128 ký tự.');
    if (password !== confirm) return setError('Mật khẩu xác nhận không trùng khớp.');
    if (working) return;
    setWorking(true);
    setError('');
    try {
      await onResetPassword(resetToken, password);
      setPassword(''); setConfirm('');
      Alert.alert('Đã cập nhật mật khẩu', 'Bạn có thể đăng nhập bằng mật khẩu mới.', [{ text: 'Đăng nhập', onPress: () => go('login') }]);
    } catch (failure) {
      setError(actionErrorMessage(failure));
    } finally {
      setWorking(false);
    }
  };
  const resend = async () => {
    if (resendIn > 0) return;
    if (working) return;
    setWorking(true);
    setError('');
    try {
      await onResendVerification(email);
      setResendIn(45);
      Alert.alert('Kiểm tra email', 'Nếu tài khoản cần xác minh, hệ thống sẽ gửi liên kết mới.');
    } catch (failure) {
      setError(actionErrorMessage(failure));
    } finally {
      setWorking(false);
    }
  };
  const back = page === 'signup' ? 'choose-role' : page === 'verify' ? 'signup' : page === 'forgot' ? 'login' : page === 'reset' ? 'forgot' : 'welcome';
  return <SafeAreaView style={s.safe}><KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    {page !== 'login' && <View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => go(back)} style={s.back}><ExpoImage source={{ uri: authIcons['auth-back'] }} style={s.backIcon} /></Pressable><Text style={[s.tag, page === 'signup' && s.stepTag]}>{page === 'signup' ? 'Bước 1/2' : page === 'forgot' ? 'Khôi phục email' : page === 'reset' ? 'Đặt lại mật khẩu' : 'Email chưa xác minh'}</Text></View>}
    {page === 'signup' && <><View style={s.progress}><View style={s.progressBar} /></View><View style={s.campus}><Image source={require('./assets/figma-campus.png')} style={s.campusImage}/><View style={s.flex}><Text style={s.campusTag}>EMAIL CÁ NHÂN</Text><Text style={s.small}>Ảnh minh họa · xác minh qua email</Text></View></View><Heading title="Tạo tài khoản sinh viên" description="Nhập thông tin để tạo tài khoản. Sau đó, mở liên kết xác minh được gửi tới email của bạn." />
      <Input label="Họ và tên" value={name} onChange={setName} placeholder="Nguyễn Văn An" white hint="Bắt buộc" /><Input label="Email" value={email} onChange={setEmail} placeholder="ban@example.com" white hint="Bắt buộc" caption="Bạn có thể sử dụng Gmail hoặc email cá nhân hợp lệ." /><Input label="Mật khẩu" value={password} onChange={setPassword} placeholder="Tối thiểu 12 ký tự" secure white caption="Từ 12 đến 128 ký tự" /><Input label="Xác nhận mật khẩu" value={confirm} onChange={setConfirm} placeholder="Nhập lại mật khẩu" secure white />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={s.checkRow}><View style={[s.checkBox, agreed && s.checkBoxActive]}>{agreed && <Text style={s.checkMark}>✓</Text>}</View><Text style={[s.small, s.flex]}>Tôi đồng ý với <Text style={s.inlineLink}>Điều khoản dịch vụ</Text> và <Text style={s.inlineLink}>Chính sách quyền riêng tư dữ liệu CV</Text></Text></Pressable>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Tạo tài khoản" onPress={signup} /><Text style={s.demo}>Sau khi tạo tài khoản, hãy xác minh qua liên kết nhận được trong email.</Text><Text style={s.separator}>────────  Hoặc đăng ký bằng  ────────</Text><SocialButtons onPress={demo} white /><View style={s.commitment}><View style={s.commitmentIcon}><ExpoImage source={require('./assets/figma-icons/auth-sdg-trend.svg')} style={{width:16.667,height:10}} /></View><View style={s.flex}><Text style={s.commitmentTitle}>SDG 8 · NGUYÊN TẮC THAM KHẢO</Text><Text style={s.small}>Không phải xác nhận quyền lợi hay việc làm.</Text></View></View><Text style={s.bottom}>Đã có tài khoản?  <Text style={s.link} onPress={() => go('login')}>Đăng nhập ngay</Text></Text></>}
    {page === 'verify' && <><HeroIcon icon={authIcons['auth-mail']} /><Heading center title="Xác thực email của bạn" description="Mở liên kết xác minh trong email. Ứng dụng sẽ xử lý token bảo mật từ liên kết." /><Text style={s.emailPill}>{email || 'email của bạn'}</Text><View style={s.verifyTip}><Text style={s.tipTitle}>Kiểm tra hộp thư</Text><Text style={s.small}>Mở email xác minh trên điện thoại rồi chạm vào liên kết. Không chia sẻ liên kết này với người khác.</Text></View><View style={z.resendRow}><Text style={s.small}>◷ Gửi lại sau 00:{String(resendIn).padStart(2, '0')}</Text><Pressable accessibilityRole="button" disabled={resendIn > 0 || working} onPress={resend}><Text style={[s.link, (resendIn > 0 || working) && z.disabledLink]}>Gửi lại liên kết</Text></Pressable></View><View style={s.verifyProfile}><View style={s.profileBadge}><ExpoImage source={require('./assets/figma-icons/auth-profile-badge.svg')} style={{width:16.5,height:15.75}} /></View><View style={s.flex}><Text style={s.profileTitle}>Hồ sơ sinh viên</Text><Text style={s.small}>Chờ xác minh qua email</Text></View><Text style={s.campusTag}>EMAIL</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Quay lại đăng nhập" onPress={() => go('login')} /><Text style={[s.bottom,s.link]} onPress={() => go('signup')}>Đổi địa chỉ email khác</Text></>}
    {page === 'login' && <><Image source={require('./assets/figma-logo.png')} style={s.logo}/><Text style={s.brand}>CAREERMATCH AI ● <Text style={s.brandRole}>Sinh Viên</Text></Text><Heading center title="Chào mừng trở lại! 👋" description="Đăng nhập để tiếp tục theo dõi tiến độ ứng tuyển và cơ hội việc làm." /><View style={s.panel}><Input label="Email sinh viên" value={email} onChange={setEmail} placeholder="ban@example.com" /><Input label="Mật khẩu" value={password} onChange={setPassword} placeholder="Mật khẩu" secure /><View style={s.row}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember(!remember)} style={s.rememberRow}><View style={[s.checkBox, remember && s.checkBoxActive]}>{remember && <Text style={s.checkMark}>✓</Text>}</View><Text style={s.small}>Ghi nhớ</Text></Pressable><Text style={s.link} onPress={() => go('forgot')}>Quên mật khẩu?</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Đăng nhập" onPress={login} /><Text style={s.demo}>Đăng nhập bằng tài khoản Web; dữ liệu các màn hình khác có thể còn là demo.</Text><Text style={s.separator}>──────  HOẶC TIẾP TỤC VỚI  ──────</Text><SocialButtons onPress={demo} /></View><Text style={s.bottom}>Chưa có tài khoản?  <Text style={s.link} onPress={() => go('signup')}>Đăng ký ngay</Text></Text><Text style={s.sdg}>UN SDG 8: Việc làm bền vững & Tăng trưởng kinh tế</Text></>}
    {page === 'forgot' && <><HeroIcon icon={authIcons['auth-recover']} /><Heading center title="Quên mật khẩu?" description="Nhập email để nhận liên kết đặt lại mật khẩu nếu tài khoản tồn tại." /><View style={s.panel}><Input label="Email đã đăng ký" value={email} onChange={setEmail} placeholder="ban@example.com" /><View style={s.recoveryInfo}><Text style={s.small}>Liên kết đặt lại có hiệu lực trong vòng 15 phút.</Text></View>{!!error && <Text style={s.error}>{error}</Text>}<Button title="Gửi liên kết khôi phục" onPress={forgot} /></View><Text style={[s.bottom,s.link]} onPress={() => go('login')}>← Quay lại Đăng nhập</Text><Text style={s.footerNote}>Nếu email tồn tại, hệ thống sẽ gửi liên kết an toàn.</Text></>}
    {page === 'reset' && <><View style={s.resetHero}><HeroIcon icon={authIcons['auth-reset']} /><Heading center title="Thiết lập mật khẩu mới" description="Nhập mật khẩu đáp ứng quy tắc bên dưới để cập nhật tài khoản." /></View><View style={s.panel}><Input label="Mật khẩu mới" value={password} onChange={setPassword} placeholder="Nhập mật khẩu mới" secure /><View style={s.strengthPanel}><View style={s.fieldHeading}><Text style={s.strengthTitle}>ĐỘ MẠNH MẬT KHẨU</Text><Text style={s.strengthTitle}>{passwordValid(password) ? 'Hợp lệ' : password ? 'Chưa đạt' : 'Chưa nhập'}</Text></View><View style={s.strengthTrack}>{[password.length >= 12, password.length <= 128].map((met, index) => <View key={index} style={[s.strengthBar, met && s.strengthBarActive]} />)}</View><Text style={s.small}>Từ 12 đến 128 ký tự.</Text></View><Text style={s.rulesTitle}>Quy chuẩn mật khẩu</Text>{[[password.length >= 12, 'Tối thiểu 12 ký tự'], [password.length <= 128, 'Tối đa 128 ký tự']].map(([met, label]) => <View key={String(label)} style={s.ruleRow}><View style={[s.ruleIcon, !!met && s.ruleIconActive]}><Text style={s.ruleCheck}>{met ? '✓' : '•'}</Text></View><Text style={s.ruleText}>{label}</Text></View>)}<Input label="Xác nhận mật khẩu mới" value={confirm} onChange={setConfirm} placeholder="Nhập lại mật khẩu mới" secure />{ !!error && <Text style={s.error}>{error}</Text>}<Button title="Cập nhật mật khẩu" onPress={reset} /></View><Text style={s.footerNote}>Mật khẩu chỉ được gửi bảo mật tới API và không lưu trên thiết bị.</Text></>}
    {page === 'login' && <Text style={[s.bottom,s.link]} onPress={onDemo}>Xem trang chủ sinh viên (demo)</Text>}
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({fieldHeading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},fieldHint:{fontSize:11,fontWeight:'500',color:figmaColors.secondary},fieldCaption:{fontSize:12,lineHeight:16,color:figmaColors.onSurfaceVariant,paddingHorizontal:4},eyeButton:{width:36,height:36,alignItems:'center',justifyContent:'center'},eyeIcon:{width:18.333,height:12.5},socialLabel:{fontSize:12,fontWeight:'600'},stepTag:{color:'#001c39',backgroundColor:'#d4e3ff'},checkBox:{width:20,height:20,borderRadius:4,backgroundColor:'#e6e8ea',alignItems:'center',justifyContent:'center'},checkBoxActive:{backgroundColor:'#0051d5'},checkMark:{color:'white',fontSize:14,fontWeight:'700'},inlineLink:{color:'#0051d5',fontWeight:'600'},commitment:{marginTop:16,padding:12,backgroundColor:'#eceef0',borderRadius:12,flexDirection:'row',alignItems:'center',gap:12},commitmentIcon:{width:36,height:36,borderRadius:8,backgroundColor:'#96f7b5',alignItems:'center',justifyContent:'center'},commitmentSymbol:{fontSize:20,color:'#00522c',fontWeight:'700'},commitmentTitle:{fontSize:11,color:'#39a968',fontWeight:'700'},emailPill:{alignSelf:'center',overflow:'hidden',backgroundColor:'#e6e8ea',borderRadius:8,paddingHorizontal:8,paddingVertical:2,marginTop:4,fontSize:12,fontWeight:'600'},codeBoxCurrent:{backgroundColor:'#e6e8ea'},codePlaceholder:{color:'#bfc4ce'},verifyTip:{backgroundColor:'#e9ebed',padding:16,borderRadius:12,marginTop:16,gap:4},tipTitle:{color:figmaColors.primary,fontSize:12,fontWeight:'700'},verifyProfile:{backgroundColor:'white',borderRadius:12,marginTop:16,padding:12,flexDirection:'row',alignItems:'center',gap:8},profileBadge:{height:32,width:32,borderRadius:16,backgroundColor:'#96f7b5',alignItems:'center',justifyContent:'center'},profileBadgeText:{color:'#00522c',fontWeight:'700'},profileTitle:{fontSize:12,fontWeight:'700'},brandRole:{color:figmaColors.onSurfaceVariant,fontWeight:'400'},rememberRow:{flexDirection:'row',alignItems:'center',gap:5},recoveryInfo:{backgroundColor:'#f0f4fd',padding:12,borderRadius:8,marginTop:12},footerNote:{textAlign:'center',fontSize:11,color:figmaColors.outline,marginTop:18},resetHero:{backgroundColor:'white',borderRadius:12,paddingHorizontal:20,paddingBottom:16},strengthPanel:{backgroundColor:'#f0f2f4',borderRadius:8,padding:12,marginTop:16,gap:8},strengthTitle:{fontSize:11,color:figmaColors.onSurfaceVariant},strengthTrack:{flexDirection:'row',gap:4},strengthBar:{height:4,flex:1,backgroundColor:'#d4d7da',borderRadius:2},strengthBarActive:{backgroundColor:'#57b77b'},rulesTitle:{fontSize:12,fontWeight:'700',marginTop:16,marginBottom:6},ruleRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:6},ruleIcon:{width:20,height:20,borderRadius:10,backgroundColor:'#e6e8ea',alignItems:'center',justifyContent:'center'},ruleIconActive:{backgroundColor:'#96f7b5'},ruleCheck:{fontSize:12,color:'#00522c'},ruleText:{fontSize:12,color:figmaColors.onSurface},safe:{flex:1,backgroundColor:figmaCanvas},flex:{flex:1},content:{paddingHorizontal:16,paddingBottom:32},top:{height:68,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{width:44,height:44,borderRadius:22,backgroundColor:figmaColors.surfaceContainer,alignItems:'center',justifyContent:'center'},backIcon:{width:14.667,height:14.667},tag:{color:figmaColors.tertiaryTone30,backgroundColor:'#d8f7e4',overflow:'hidden',borderRadius:20,paddingHorizontal:12,paddingVertical:6,fontWeight:'600',fontSize:11},progress:{height:6,backgroundColor:figmaColors.surfaceContainerHigh,borderRadius:6,marginVertical:8},progressBar:{height:6,width:'50%',backgroundColor:'#316bf3',borderRadius:6},campus:{backgroundColor:'white',padding:12,borderRadius:12,flexDirection:'row',alignItems:'center',gap:12,marginVertical:8},campusImage:{height:56,width:56,borderRadius:12},campusTag:{alignSelf:'flex-start',overflow:'hidden',backgroundColor:'#96f7b5',borderRadius:20,paddingHorizontal:8,paddingVertical:2,color:figmaColors.tertiaryTone30,fontWeight:'600',fontSize:11},heading:{color:figmaColors.primary,fontSize:26,lineHeight:34,fontWeight:'700',marginTop:18},body:{color:figmaColors.onSurfaceVariant,fontSize:14,lineHeight:23,marginTop:4},center:{textAlign:'center'},field:{marginTop:14,gap:6},label:{color:figmaColors.primary,fontSize:14,fontWeight:'600'},inputRow:{height:48,backgroundColor:'#f0f2f4',borderRadius:8,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:12},inputWhite:{backgroundColor:'white'},inputIcon:{width:18,height:18},input:{flex:1,height:48,color:figmaColors.onSurface,fontFamily:'RobotoFlex',fontSize:14},small:{fontSize:12,lineHeight:18,color:figmaColors.onSurfaceVariant},checkRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:16,paddingRight:20},check:{fontSize:24,color:figmaColors.secondary},error:{color:'#b3261e',fontSize:12,marginTop:10},button:{height:48,backgroundColor:figmaColors.brandPrimary,borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:16,flexDirection:'row',gap:8},buttonText:{color:'white',fontSize:14,fontWeight:'700'},demo:{fontSize:11,lineHeight:16,color:figmaColors.outline,textAlign:'center',marginTop:8},separator:{textAlign:'center',fontSize:12,color:figmaColors.outline,marginVertical:12},social:{flexDirection:'row',gap:8},socialButton:{flex:1,height:48,backgroundColor:'#f0f2f4',borderRadius:8,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8},socialIcon:{width:20,height:20},bottom:{textAlign:'center',color:figmaColors.onSurfaceVariant,marginTop:18,fontSize:14},link:{fontSize:13,color:figmaColors.secondary,fontWeight:'700'},heroIcon:{alignSelf:'center',marginTop:20,width:96,height:96,borderRadius:48,overflow:'hidden',backgroundColor:figmaColors.primaryTone90,alignItems:'center',justifyContent:'center'},heroImage:{width:40,height:36},codeArea:{height:70,marginTop:20,position:'relative'},codeBoxes:{flexDirection:'row',gap:4,height:70},codeBox:{flex:1,backgroundColor:'white',borderRadius:12,justifyContent:'center',alignItems:'center'},codeDigit:{color:figmaColors.primary,fontSize:26,fontWeight:'700'},codeInput:{position:'absolute',top:0,left:0,right:0,bottom:0,color:'transparent',fontSize:1,opacity:0.02},info:{backgroundColor:'#f0f2f4',padding:12,borderRadius:8,marginTop:16,gap:5},logo:{width:64,height:64,alignSelf:'center',marginTop:55,borderRadius:12},brand:{fontSize:11,color:figmaColors.secondary,fontWeight:'600',textAlign:'center',marginTop:12},panel:{backgroundColor:'white',borderRadius:12,padding:16,marginTop:24},row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:14},sdg:{alignSelf:'center',color:figmaColors.tertiaryTone30,backgroundColor:'#d8f7e4',borderRadius:20,overflow:'hidden',paddingHorizontal:12,paddingVertical:5,fontSize:11,marginTop:24}});

const z = StyleSheet.create({ resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 8 }, disabledLink: { color: '#73777f' } });
