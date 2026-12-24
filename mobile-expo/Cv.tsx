import React, { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Text from './theme/FigmaText';
import { cvUploadIcon } from './theme/cvIcons';

export type CvPage = 'cv-upload' | 'cv-progress' | 'cv-result' | 'cv-skills';
type Props = { page: CvPage; navigate: (page: CvPage | 'experience' | 'student-home') => void; onBack: () => void; skills: string[]; setSkills: React.Dispatch<React.SetStateAction<string[]>> };
type FileInfo = { name: string; size: number };
function Action({ title, onPress, secondary }: { title: string; onPress: () => void; secondary?: boolean }) { return <Pressable accessibilityRole="button" onPress={onPress} style={[s.button,secondary&&s.buttonBlue]}><Text style={s.buttonText}>{title}</Text></Pressable>; }
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function ScreenTitle({ title, onBack }: { title: string; onBack: () => void }) { return <View style={s.titleRow}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={s.backButton}><Text style={s.back}>‹</Text></Pressable><Text style={[s.heading,s.titleCenter]}>{title}</Text><View style={s.titleSpacer}/></View>; }
function UploadGraphic() { return <View style={s.uploadCircle}><ExpoImage source={{uri:cvUploadIcon}} style={s.uploadGraphic} contentFit="contain" /></View>; }

export default function Cv({ page, navigate, onBack, skills, setSkills }: Props) {
  const [file, setFile] = useState<FileInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    if (page !== 'cv-progress') return;
    const timer = setTimeout(() => navigate('cv-result'), 1800);
    return () => clearTimeout(timer);
  }, [page, navigate]);
  const pick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], multiple: false, copyToCacheDirectory: false });
      if (result.canceled) return;
      const selected = result.assets?.[0];
      if (!selected || !selected.name?.trim()) { Alert.alert('Không chọn được tệp', 'Tệp không có tên hợp lệ.'); return; }
      const name = selected.name.trim();
      if (!/\.(pdf|doc|docx)$/i.test(name)) { Alert.alert('Định dạng không hỗ trợ', 'Vui lòng chọn PDF, DOC hoặc DOCX.'); return; }
      if (selected.size == null || !Number.isFinite(selected.size)) { Alert.alert('Không xác định được dung lượng', 'Vui lòng chọn tệp khác.'); return; }
      if (selected.size <= 0 || selected.size > 5 * 1024 * 1024) { Alert.alert('Dung lượng không hợp lệ', 'Tệp phải có dữ liệu và không vượt quá 5 MB.'); return; }
      setFile({ name, size: selected.size });
    } catch (_) { Alert.alert('Không thể chọn tệp', 'Vui lòng thử lại.'); }
    finally { setBusy(false); }
  };
  const addSkill = () => { const value=input.trim(); if (!value) return; if (!skills.some(x=>x.toLowerCase()===value.toLowerCase())) setSkills(old=>[...old,value]); setInput(''); setConfirmed(false); };

  if (page === 'cv-upload') return <>
    <ScreenTitle title="Tải lên CV / Resume" onBack={onBack}/>
    <View style={s.noticeRow}>
      <View style={s.noticeIcon}><Text style={s.noticeIconText}>✓</Text></View>
      <View style={s.stepCopy}><Text style={s.noticeTitle}>CHẾ ĐỘ DEMO • KHÔNG TẢI LÊN</Text>
        <Text style={s.small}>Chỉ tên và dung lượng tệp được giữ tạm trong phiên. Tệp không được gửi tới máy chủ.</Text></View>
    </View>
    <View style={s.uploadCard}>
      <UploadGraphic/>
      <Text style={[s.uploadTitle,s.center]}>Chạm để chọn tệp</Text>
      <Text style={[s.small,s.center]}>PDF, DOC hoặc DOCX • Tối đa 5 MB</Text>
      <Action secondary title={busy?'Đang mở bộ chọn…':'Chọn tệp từ thiết bị'} onPress={pick}/>
      <View style={s.uploadHints}><Text style={s.small}>Phân tích kỹ năng: chưa kết nối</Text><Text style={s.small}>•</Text><Text style={s.small}>Lưu tạm trong phiên</Text></View>
    </View>
    <View style={s.dividerRow}><View style={s.divider}/><Text style={s.overline}>HOẶC</Text><View style={s.divider}/></View>
    <Pressable accessibilityRole="button" onPress={()=>Alert.alert('Chưa hỗ trợ','Tạo CV từ hồ sơ chưa được tích hợp trong bản demo.')} style={s.createCard}>
      <View style={s.createIcon}><Text style={s.createIconText}>+</Text></View>
      <View style={s.stepCopy}><Text style={s.label}>Tạo CV nhanh từ hồ sơ đã nhập</Text><Text style={s.small}>Chưa hỗ trợ trong bản demo</Text></View>
      <Text style={s.createArrow}>›</Text>
    </Pressable>
    <View style={s.sectionHeading}><Text style={s.overline}>TỆP SẴN SÀNG XỬ LÝ</Text><Text style={s.validText}>{file?'Đã kiểm tra tệp':''}</Text></View>
    <View style={s.fileCard}>
      <View style={s.fileIcon}><Text style={s.fileIconText}>CV</Text></View>
      <View style={s.stepCopy}>{file?<><Text numberOfLines={1} style={s.label}>{file.name}</Text><Text style={s.small}>{(file.size/1024/1024).toFixed(2)} MB • Hợp lệ</Text></>:<><Text style={s.label}>Chưa chọn tệp</Text><Text style={s.small}>Chọn CV từ thiết bị của bạn</Text></>}</View>
      {file&&<Pressable accessibilityRole="button" accessibilityLabel="Xóa tệp đã chọn" onPress={()=>setFile(null)} style={s.removeFile}><Text style={s.removeFileText}>×</Text></Pressable>}
    </View>
    <View style={s.featureRow}><View style={s.featureBox}><Text style={s.small}>Phân tích kỹ năng</Text><Text style={s.label}>Chưa kết nối</Text></View><View style={s.featureBox}><Text style={s.small}>Bảo mật hồ sơ</Text><Text style={s.label}>Lưu tạm trong phiên</Text></View></View>
    <Action title="Xem mô phỏng phân tích" onPress={()=>{if(!file){Alert.alert('Chưa chọn tệp','Hãy chọn CV trước.');return;}navigate('cv-progress');}}/>
    <Card><View style={s.sectionHeading}><Text style={s.title}>Gợi ý tối ưu hóa CV</Text><Text style={s.link}>Thông tin</Text></View>
      <Text style={s.small}>•  Điền thông tin học vấn, dự án và kỹ năng rõ ràng để hồ sơ dễ đọc.</Text>
      <Text style={s.small}>•  Chức năng phân tích CV thật chưa được tích hợp.</Text></Card>
  </>;
  if (page === 'cv-progress') return <>
    <ScreenTitle title="Mô phỏng phân tích CV" onBack={()=>navigate('cv-upload')}/>
    <View style={s.progressHero}>
      <View style={s.documentPreview}>
        <View style={s.documentTop}><View style={s.documentMark}><ExpoImage source={{uri:cvUploadIcon}} style={s.documentMarkImage} contentFit="contain"/></View><View style={s.documentLines}><View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/></View></View>
        <View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/><View style={s.documentLine}/>
        <View style={s.documentChips}><Text style={s.documentChip}>Hồ sơ</Text><Text style={s.documentChip}>Kỹ năng</Text><Text style={s.documentChipGreen}>SDG 8</Text></View>
        <View style={s.scanBeam}/><View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/>
      </View>
      <Text style={[s.demoPill,s.progressPill]}>MÔ PHỎNG CỤC BỘ</Text>
      <Text style={[s.progressTitle,s.center]}>Đang mở kết quả minh họa</Text>
      <Text style={[s.small,s.center]}>Không có dữ liệu nào được tải lên hoặc phân tích trong bước này.</Text>
      <View style={s.track}><View style={s.fill}/></View>
      <Text style={[s.demoLabel,s.center]}>TIẾN TRÌNH MINH HỌA</Text>
    </View>
    <View style={s.progressCard}>
      <View style={s.sectionHeading}><Text style={s.heading}>Tiến trình chi tiết</Text><Text style={s.demoPill}>Demo</Text></View>
      <View style={s.progressStep}><Text style={s.stepDot}>1</Text><View style={s.stepCopy}><Text style={s.label}>Trích xuất thông tin học vấn</Text><Text style={s.small}>Chưa thực hiện trên tệp của bạn.</Text></View></View>
      <View style={s.progressStep}><Text style={s.stepDot}>2</Text><View style={s.stepCopy}><Text style={s.label}>Nhận diện kỹ năng</Text><Text style={s.small}>Chưa kết nối dịch vụ phân tích.</Text></View></View>
      <View style={[s.progressStep,s.progressActive]}><Text style={s.stepDot}>3</Text><View style={s.stepCopy}><Text style={s.label}>Đối chiếu yêu cầu tuyển dụng</Text><Text style={s.small}>Không có dữ liệu được gửi đi.</Text></View></View>
      <View style={s.progressStep}><Text style={s.stepDot}>4</Text><View style={s.stepCopy}><Text style={s.label}>Chuẩn bị kết quả minh họa</Text><Text style={s.small}>Dữ liệu chỉ là mô phỏng.</Text></View></View>
    </View>
    <View style={s.insightRow}>
      <View style={s.insightCard}><Text style={s.label}>Chuẩn SDG 8</Text><Text style={s.small}>Việc làm thỏa đáng và minh bạch.</Text><ExpoImage source={require('./assets/figma-cv-career.jpg')} style={s.insightImage} contentFit="cover"/></View>
      <View style={s.insightCard}><Text style={s.label}>Định hướng nghề nghiệp</Text><Text style={s.small}>Tìm hiểu kỹ năng và cơ hội phù hợp.</Text><ExpoImage source={require('./assets/figma-cv-learning.jpg')} style={s.insightImage} contentFit="cover"/></View>
    </View>
    <View style={s.infoBlue}><Text style={s.noticeTitle}>Mô phỏng cục bộ</Text><Text style={s.small}>Bạn có thể hủy để trở về màn chọn tệp.</Text></View>
    <Pressable accessibilityRole="button" onPress={()=>navigate('cv-upload')} style={s.cancelButton}><Text style={s.cancelText}>×  Hủy mô phỏng</Text></Pressable>
  </>;
  if (page === 'cv-result') return <>
    <ScreenTitle title="Kết quả phân tích CV" onBack={()=>navigate('cv-upload')}/>
    <View style={s.hero}><Text style={s.demoPill}>PHÂN TÍCH MINH HỌA</Text><View style={s.heroRow}><View style={s.heroGauge}><Text style={s.heroGaugeText}>—</Text></View><View style={s.stepCopy}><Text style={s.heroTitle}>Kết quả minh họa</Text><Text style={s.heroText}>Đây không phải kết quả phân tích của tệp đã chọn. Bản Expo chưa kết nối dịch vụ phân tích CV.</Text></View></View></View>
    <View style={s.sectionHeading}><Text style={s.heading}>Đánh giá trọng tâm</Text></View>
    <Card><View style={s.insightHeading}><View style={s.greenSquare}><Text style={s.greenSymbol}>✓</Text></View><View style={s.stepCopy}><Text style={s.label}>Điểm mạnh nổi bật</Text><Text style={s.small}>Chưa có kết quả phân tích thực tế.</Text></View></View></Card>
    <Card><View style={s.insightHeading}><View style={s.blueSquare}><Text style={s.blueSymbol}>↗</Text></View><View style={s.stepCopy}><Text style={s.label}>Khoảng trống kỹ năng cần bổ sung</Text><Text style={s.small}>Chưa có dữ liệu được phân tích.</Text></View></View></Card>
    <Text style={s.heading}>Dữ liệu hồ sơ</Text>
    <View style={s.insightRow}><View style={s.insightCard}><Text style={s.small}>Kỹ năng trong phiên</Text><Text style={s.resultNumber}>{skills.length}</Text><Text style={s.small}>kỹ năng tự nhập</Text></View><View style={s.insightCard}><Text style={s.small}>Thông tin trích xuất</Text><Text style={s.label}>Chưa có dữ liệu</Text><Text style={s.small}>Dịch vụ phân tích chưa kết nối</Text></View></View>
    <View style={s.commitment}><Text style={s.noticeTitle}>Cam kết tuyển dụng công bằng (SDG 8)</Text><Text style={s.small}>Bạn có thể xem và chỉnh sửa kỹ năng đã tự nhập trong phiên.</Text></View>
    <Action title="Xác nhận & Chỉnh sửa kỹ năng" onPress={()=>navigate('cv-skills')}/>
  </>;
  return <>
    <ScreenTitle title="Kiểm tra kỹ năng" onBack={()=>navigate('cv-result')}/>
    <View style={s.infoBlue}><View style={s.insightHeading}><View style={s.blueCircle}><Text style={s.whiteSymbol}>i</Text></View><View style={s.stepCopy}><Text style={s.label}>Quyền kiểm soát thuộc về bạn</Text><Text style={s.small}>Các kỹ năng dưới đây do bạn nhập, không phải kết quả AI trích xuất.</Text></View></View></View>
    <View style={s.transparency}><View style={s.greenSquare}><Text style={s.greenSymbol}>✓</Text></View><View style={s.stepCopy}><Text style={s.label}>Quyền chỉnh sửa hồ sơ</Text><Text style={s.small}>Bạn quyết định thông tin của mình.</Text></View></View>
    <View style={s.sectionHeading}><Text style={s.heading}>Kỹ năng trong phiên</Text><Text style={s.demoPill}>{skills.length}</Text></View>
    {skills.length===0?<Card><Text style={s.small}>Chưa có kỹ năng nào.</Text></Card>:skills.map(skill=><View key={skill} style={s.skillRow}><Text style={s.skillDot}>●</Text><Text style={[s.label,s.stepCopy]}>{skill}</Text><Pressable accessibilityRole="button" accessibilityLabel={'Xóa kỹ năng '+skill} onPress={()=>{setSkills(old=>old.filter(x=>x!==skill));setConfirmed(false);}} style={s.removeFile}><Text style={s.removeSkillText}>×</Text></Pressable></View>)}
    <View style={s.addSkill}><TextInput accessibilityLabel="Thêm kỹ năng" value={input} onChangeText={setInput} onSubmitEditing={addSkill} placeholder="Thêm kỹ năng" style={s.skillInput}/><Text onPress={addSkill} style={s.link}>+ Thêm</Text></View>
    <View style={s.commitment}><Text style={s.noticeTitle}>Cam kết việc làm bền vững</Text><Text style={s.small}>Bạn có thể chỉnh sửa những kỹ năng đã nhập trước khi tiếp tục.</Text></View>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} onPress={()=>setConfirmed(!confirmed)} style={s.confirmBox}><Text style={s.confirmCheck}>{confirmed?'☑':'☐'}</Text><Text style={[s.small,s.stepCopy]}>Tôi xác nhận các kỹ năng phản ánh đúng năng lực của mình.</Text></Pressable>
    <Action title="Hoàn tất hồ sơ demo" onPress={()=>{if(!confirmed){Alert.alert('Cần xác nhận','Vui lòng xác nhận kỹ năng trước khi tiếp tục.');return;}navigate('student-home');}}/>
    <Text style={[s.small,s.center]}>Kỹ năng chỉ được giữ trong bộ nhớ của ứng dụng.</Text>
  </>;

}
const s=StyleSheet.create({
  noticeRow:{backgroundColor:'#ddf8e7',padding:12,borderRadius:12,flexDirection:'row',gap:8},
  noticeIcon:{width:32,height:32,borderRadius:16,backgroundColor:'#96f7b5',alignItems:'center',justifyContent:'center'},
  noticeIconText:{fontSize:16,color:'#00522c',fontWeight:'700'},
  uploadCard:{padding:16,backgroundColor:'white',borderRadius:12,gap:10},
  uploadTitle:{fontSize:18,color:'#002549',fontWeight:'700'},
  uploadHints:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:4,flexWrap:'wrap'},
  createCard:{backgroundColor:'white',borderRadius:12,padding:12,flexDirection:'row',alignItems:'center',gap:12},
  createIcon:{width:48,height:48,borderRadius:12,backgroundColor:'#e9f0ff',alignItems:'center',justifyContent:'center'},
  createIconText:{fontSize:23,color:'#153b65'},
  createArrow:{fontSize:28,color:'#002549',paddingHorizontal:8},
  validText:{fontSize:11,color:'#409e6f'},
  fileCard:{padding:12,backgroundColor:'white',borderRadius:12,flexDirection:'row',alignItems:'center',gap:12},
  fileIcon:{width:48,height:48,borderRadius:8,backgroundColor:'#fff1f1',alignItems:'center',justifyContent:'center'},
  fileIconText:{fontSize:12,fontWeight:'700',color:'#c33'},
  removeFile:{minWidth:36,minHeight:36,alignItems:'center',justifyContent:'center'},
  removeFileText:{fontSize:24,color:'#b33'},removeSkillText:{fontSize:22,color:'#73777f'},
  progressHero:{backgroundColor:'white',borderRadius:12,padding:16,gap:10,alignItems:'stretch'},
  documentPreview:{height:210,width:190,alignSelf:'center',borderRadius:12,backgroundColor:'#f2f4f6',padding:12,gap:8,justifyContent:'center'},
  documentTop:{flexDirection:'row',gap:8,alignItems:'center'},documentMark:{width:32,height:32,borderRadius:6,backgroundColor:'#d4e3ff',alignItems:'center',justifyContent:'center'},
  documentMarkImage:{width:18,height:14},documentLines:{flex:1,gap:6},
  documentLine:{height:6,borderRadius:4,backgroundColor:'#dfe2e5'},lineShort:{width:'65%'},
  documentChips:{flexDirection:'row',gap:3,marginVertical:5},
  documentChip:{fontSize:9,color:'#0051d5',backgroundColor:'#d4e3ff',padding:3,borderRadius:4},
  documentChipGreen:{fontSize:9,color:'#00522c',backgroundColor:'#96f7b5',padding:3,borderRadius:4},
  scanBeam:{height:3,backgroundColor:'#8ab2ff',marginHorizontal:-12},
  progressPill:{alignSelf:'center'},progressTitle:{fontSize:18,fontWeight:'700',color:'#002549'},
  progressCard:{backgroundColor:'white',padding:16,borderRadius:12,gap:4},progressActive:{backgroundColor:'#f2f4f6',paddingHorizontal:8,borderRadius:10},
  insightRow:{flexDirection:'row',gap:8},insightCard:{flex:1,backgroundColor:'white',borderRadius:12,padding:12,gap:7},
  insightImage:{width:'100%',height:64,borderRadius:8},cancelButton:{height:48,backgroundColor:'#e6e8ea',borderRadius:8,alignItems:'center',justifyContent:'center'},
  cancelText:{fontSize:14,fontWeight:'700',color:'#191c1e'},
  heroRow:{flexDirection:'row',alignItems:'center',gap:14},
  heroGauge:{width:76,height:76,borderWidth:7,borderColor:'#83dfaa',borderRadius:38,alignItems:'center',justifyContent:'center'},
  heroGaugeText:{fontSize:22,fontWeight:'700',color:'white'},
  insightHeading:{flexDirection:'row',alignItems:'center',gap:12},
  greenSquare:{width:36,height:36,borderRadius:8,backgroundColor:'#d2f7df',alignItems:'center',justifyContent:'center'},
  greenSymbol:{color:'#00522c',fontSize:18,fontWeight:'700'},blueSquare:{width:36,height:36,borderRadius:8,backgroundColor:'#d4e3ff',alignItems:'center',justifyContent:'center'},
  blueSymbol:{color:'#0051d5',fontSize:20,fontWeight:'700'},resultNumber:{fontSize:26,fontWeight:'700',color:'#002549'},
  commitment:{padding:16,backgroundColor:'#eceef0',borderRadius:12,gap:4},
  blueCircle:{width:40,height:40,borderRadius:20,backgroundColor:'#316bf3',alignItems:'center',justifyContent:'center'},
  whiteSymbol:{color:'white',fontSize:18},transparency:{padding:12,backgroundColor:'white',borderRadius:12,flexDirection:'row',alignItems:'center',gap:12},
infoBlue:{backgroundColor:'#e9effd',padding:16,borderRadius:12,gap:6},skillRow:{backgroundColor:'white',padding:14,borderRadius:8,flexDirection:'row',alignItems:'center',gap:12},skillDot:{color:'#316bf3',fontSize:13},addSkill:{backgroundColor:'#e9effd',borderRadius:8,flexDirection:'row',alignItems:'center',paddingHorizontal:12,gap:8},skillInput:{flex:1,height:48,fontFamily:'RobotoFlex',color:'#191c1e'},confirmBox:{backgroundColor:'#eceef0',borderRadius:12,padding:14,flexDirection:'row',gap:10,alignItems:'center'},confirmCheck:{fontSize:22,color:'#0051d5'},sectionHeading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},demoLabel:{fontSize:11,fontWeight:'600',color:'#0051d5'},progressStep:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8},stepDot:{width:32,height:32,textAlign:'center',textAlignVertical:'center',overflow:'hidden',borderRadius:16,backgroundColor:'#d4e3ff',color:'#0051d5',fontWeight:'700'},stepCopy:{flex:1,gap:4},demoPill:{alignSelf:'flex-start',overflow:'hidden',borderRadius:20,paddingHorizontal:10,paddingVertical:4,backgroundColor:'#d4e3ff',color:'#0051d5',fontSize:11,fontWeight:'600'},titleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:48},backButton:{width:40,height:40,borderRadius:20,backgroundColor:'#eceef0',alignItems:'center',justifyContent:'center'},titleCenter:{flex:1,textAlign:'center',fontSize:18},titleSpacer:{width:40},uploadCircle:{width:80,height:80,borderRadius:40,backgroundColor:'#e9edff',alignSelf:'center',alignItems:'center',justifyContent:'center',marginVertical:4},uploadGraphic:{width:37,height:27},dividerRow:{flexDirection:'row',alignItems:'center',gap:10},divider:{height:1,flex:1,backgroundColor:'#e1e4e7'},overline:{fontSize:11,fontWeight:'600',color:'#73777f',letterSpacing:0.5},featureRow:{flexDirection:'row',gap:8},featureBox:{flex:1,backgroundColor:'#eceef0',borderRadius:8,padding:12,gap:4},buttonBlue:{backgroundColor:'#0051d5'},back:{fontSize:28,color:'#002549'},heading:{fontSize:20,color:'#002549',fontWeight:'700'},title:{fontSize:16,color:'#002549',fontWeight:'700'},label:{fontSize:14,color:'#002549',fontWeight:'600'},small:{fontSize:12,lineHeight:18,color:'#43474f'},center:{textAlign:'center'},notice:{backgroundColor:'#ddf8e7',padding:14,borderRadius:12,gap:6},noticeTitle:{fontSize:12,color:'#00522c',fontWeight:'700'},card:{padding:16,backgroundColor:'white',borderRadius:12,gap:10},icon:{alignSelf:'center',fontSize:40,color:'#0051d5',backgroundColor:'#eff4ff',width:72,height:72,textAlign:'center',textAlignVertical:'center',overflow:'hidden',borderRadius:36},button:{height:48,backgroundColor:'#153b65',borderRadius:8,alignItems:'center',justifyContent:'center'},buttonText:{color:'white',fontSize:14,fontWeight:'700'},link:{color:'#0051d5',fontSize:13,fontWeight:'700'},track:{height:8,backgroundColor:'#e6e8ea',borderRadius:8},fill:{width:'65%',height:8,backgroundColor:'#0051d5',borderRadius:8},hero:{padding:18,backgroundColor:'#153b65',borderRadius:12,gap:8},heroTitle:{fontSize:20,fontWeight:'700',color:'white'},heroText:{fontSize:12,lineHeight:18,color:'#d4e3ff'},skill:{backgroundColor:'#f2f4f6',padding:12,borderRadius:8},input:{height:48,backgroundColor:'#f2f4f6',borderRadius:8,paddingHorizontal:12,color:'#191c1e',fontFamily:'RobotoFlex'}});
