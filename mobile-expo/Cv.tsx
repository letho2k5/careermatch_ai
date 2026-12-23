import React, { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export type CvPage = 'cv-upload' | 'cv-progress' | 'cv-result' | 'cv-skills';
type Props = { page: CvPage; navigate: (page: CvPage | 'experience' | 'student-home') => void; skills: string[]; setSkills: React.Dispatch<React.SetStateAction<string[]>> };
type FileInfo = { name: string; size: number };
function Action({ title, onPress }: { title: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.buttonText}>{title}  →</Text></Pressable>; }
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }

export default function Cv({ page, navigate, skills, setSkills }: Props) {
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
  if (page === 'cv-upload') return <><Text onPress={()=>navigate('experience')} style={s.back}>‹</Text><Text style={s.heading}>Tải lên CV / Resume</Text><View style={s.notice}><Text style={s.noticeTitle}>CHẾ ĐỘ DEMO • KHÔNG TẢI LÊN</Text><Text style={s.small}>Chỉ tên và dung lượng tệp được giữ tạm trong phiên. Tệp không được gửi tới máy chủ.</Text></View><Card><Text style={s.icon}>☁</Text><Text style={[s.title,s.center]}>Chạm để chọn tệp</Text><Text style={[s.small,s.center]}>PDF, DOC hoặc DOCX • Tối đa 5 MB</Text><Action title={busy?'Đang mở bộ chọn…':'Chọn tệp từ thiết bị'} onPress={pick}/></Card><Text style={[s.small,s.center]}>──────────  HOẶC  ──────────</Text><Card><Text style={s.title}>Tệp sẵn sàng xử lý</Text>{file?<><Text style={s.label}>▣  {file.name}</Text><Text style={s.small}>{(file.size/1024/1024).toFixed(2)} MB • Đã kiểm tra định dạng và dung lượng</Text><Text onPress={()=>setFile(null)} style={s.link}>Xóa tệp đã chọn</Text></>:<Text style={s.small}>Chưa chọn tệp.</Text>}</Card><Action title="Xem mô phỏng phân tích" onPress={()=>{if(!file){Alert.alert('Chưa chọn tệp','Hãy chọn CV trước.');return;}navigate('cv-progress');}}/><Card><Text style={s.title}>Gợi ý tối ưu hóa CV</Text><Text style={s.small}>Điền thông tin học vấn, dự án và kỹ năng rõ ràng để hồ sơ dễ đọc.</Text><Text style={s.small}>Chức năng phân tích CV thật chưa được tích hợp.</Text></Card></>;
  if (page === 'cv-progress') return <><Text onPress={()=>navigate('cv-upload')} style={s.back}>‹</Text><Text style={[s.heading,s.center]}>Mô phỏng phân tích CV</Text><Card><Text style={s.icon}>▤</Text><Text style={[s.title,s.center]}>Đang mở kết quả minh họa</Text><Text style={[s.small,s.center]}>Không có dữ liệu nào được tải lên hoặc phân tích trong bước này.</Text><View style={s.track}><View style={s.fill}/></View></Card><Card><Text style={s.title}>Tiến trình minh họa</Text><Text style={s.small}>○ Trích xuất học vấn{ '\n' }○ Nhận diện kỹ năng{ '\n' }○ Đối chiếu yêu cầu tuyển dụng</Text></Card><Action title="Hủy mô phỏng" onPress={()=>navigate('cv-upload')}/></>;
  if (page === 'cv-result') return <><Text onPress={()=>navigate('cv-upload')} style={s.back}>‹</Text><Text style={[s.heading,s.center]}>Kết quả phân tích CV</Text><View style={s.hero}><Text style={s.heroTitle}>Kết quả minh họa</Text><Text style={s.heroText}>Đây không phải kết quả phân tích của tệp đã chọn. Bản Expo chưa kết nối dịch vụ phân tích CV.</Text></View><Card><Text style={s.title}>Đánh giá trọng tâm</Text><Text style={s.small}>Chưa có kết quả phân tích thực tế.</Text></Card><Card><Text style={s.title}>Dữ liệu hồ sơ</Text><Text style={s.small}>Bạn có thể xem và chỉnh sửa kỹ năng đã tự nhập trong phiên.</Text></Card><Action title="Xác nhận & Chỉnh sửa kỹ năng" onPress={()=>navigate('cv-skills')}/></>;
  return <><Text onPress={()=>navigate('cv-result')} style={s.back}>‹</Text><Text style={[s.heading,s.center]}>Kiểm tra kỹ năng</Text><View style={s.notice}><Text style={s.noticeTitle}>Quyền kiểm soát thuộc về bạn</Text><Text style={s.small}>Các kỹ năng dưới đây do bạn nhập, không phải kết quả AI trích xuất.</Text></View><Card><Text style={s.title}>Kỹ năng trong phiên ({skills.length})</Text>{skills.length===0?<Text style={s.small}>Chưa có kỹ năng nào.</Text>:skills.map(skill=><Pressable key={skill} onPress={()=>{setSkills(old=>old.filter(x=>x!==skill));setConfirmed(false);}} style={s.skill}><Text style={s.label}>• {skill}    ×</Text></Pressable>)}<TextInput value={input} onChangeText={setInput} placeholder="Thêm kỹ năng" style={s.input}/><Text onPress={addSkill} style={s.link}>＋ Thêm kỹ năng</Text></Card><Pressable onPress={()=>setConfirmed(!confirmed)} style={s.notice}><Text style={s.small}>{confirmed?'☑':'☐'} Tôi xác nhận các kỹ năng phản ánh đúng năng lực của mình.</Text></Pressable><Action title="Hoàn tất hồ sơ demo" onPress={()=>{if(!confirmed){Alert.alert('Cần xác nhận','Vui lòng xác nhận kỹ năng trước khi tiếp tục.');return;}navigate('student-home');}}/><Text style={[s.small,s.center]}>Kỹ năng chỉ được giữ trong bộ nhớ của ứng dụng.</Text></>;
}
const s=StyleSheet.create({back:{fontSize:28,color:'#002549'},heading:{fontSize:20,color:'#002549',fontWeight:'700'},title:{fontSize:16,color:'#002549',fontWeight:'700'},label:{fontSize:14,color:'#002549',fontWeight:'600'},small:{fontSize:12,lineHeight:18,color:'#43474f'},center:{textAlign:'center'},notice:{backgroundColor:'#ddf8e7',padding:14,borderRadius:12,gap:6},noticeTitle:{fontSize:12,color:'#00522c',fontWeight:'700'},card:{padding:16,backgroundColor:'white',borderRadius:12,gap:10},icon:{alignSelf:'center',fontSize:40,color:'#0051d5',backgroundColor:'#eff4ff',width:72,height:72,textAlign:'center',textAlignVertical:'center',overflow:'hidden',borderRadius:36},button:{height:48,backgroundColor:'#153b65',borderRadius:8,alignItems:'center',justifyContent:'center'},buttonText:{color:'white',fontSize:14,fontWeight:'700'},link:{color:'#0051d5',fontSize:13,fontWeight:'700'},track:{height:8,backgroundColor:'#e6e8ea',borderRadius:8},fill:{width:'65%',height:8,backgroundColor:'#0051d5',borderRadius:8},hero:{padding:18,backgroundColor:'#153b65',borderRadius:12,gap:8},heroTitle:{fontSize:20,fontWeight:'700',color:'white'},heroText:{fontSize:12,lineHeight:18,color:'#d4e3ff'},skill:{backgroundColor:'#f2f4f6',padding:12,borderRadius:8},input:{height:48,backgroundColor:'#f2f4f6',borderRadius:8,paddingHorizontal:12,color:'#191c1e'}});
