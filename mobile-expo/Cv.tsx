import React, { useEffect, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Text from './theme/FigmaText';
import { cvUploadIcon } from './theme/cvIcons';
import { api, ApiError } from './api/client';
import { createCvsApi, isCvPending, type CvAnalysis, type CvRecord } from './api/cvs';
import { createCvActionGate, createCvConfirmation, openExistingCvAnalysis, runCvSubmission } from './api/cvFlow';
import { createCvListLoader, emptyCvList } from './api/cvList';
import { session } from './api/runtime';

export type CvPage = 'cv-upload' | 'cv-progress' | 'cv-result' | 'cv-skills';
type Props = { page: CvPage; navigate: (page: CvPage | 'experience' | 'student-home') => void; onBack: () => void; skills: string[]; setSkills: React.Dispatch<React.SetStateAction<string[]>>; onSaveSkills: (names: string[]) => Promise<unknown> };
type FileInfo = { name: string; size: number; uri?: string; mimeType: string };
function Action({ title, onPress, secondary, disabled }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled:!!disabled}} onPress={onPress} style={[s.button,secondary&&s.buttonBlue]}><Text style={s.buttonText}>{title}</Text></Pressable>; }
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function ScreenTitle({ title, onBack }: { title: string; onBack: () => void }) { return <View style={s.titleRow}><Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={s.backButton}><Text style={s.back}>‹</Text></Pressable><Text style={[s.heading,s.titleCenter]}>{title}</Text><View style={s.titleSpacer}/></View>; }
function UploadGraphic() { return <View style={s.uploadCircle}><ExpoImage source={{uri:cvUploadIcon}} style={s.uploadGraphic} contentFit="contain" /></View>; }

export default function Cv({ page, navigate, onBack, skills, setSkills, onSaveSkills }: Props) {
  const [file, setFile] = useState<FileInfo | null>(null);
  const [cvList, setCvList] = useState(emptyCvList);
  const [listRevision, setListRevision] = useState(0);
  const cvListLoader = useRef<ReturnType<typeof createCvListLoader> | null>(null);
  const cvs = cvList.data;
  const [selectedCv, setSelectedCv] = useState<CvRecord | null>(null);
  const [analysis, setAnalysis] = useState<CvAnalysis | null>(null);
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const navigateRef = useRef(navigate);
  const actionGate = useRef(createCvActionGate());
  const pageRevision = useRef({ page, revision: 0 });
  if (pageRevision.current.page !== page) pageRevision.current = { page, revision: pageRevision.current.revision + 1 };
  navigateRef.current = navigate;
  useEffect(() => {
    const gate = createCvActionGate();
    actionGate.current = gate;
    return () => gate.dispose();
  }, []);
  const cvApi = createCvsApi(api);
  const withStudentToken = async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    let auth = session.current();
    if (!auth || auth.user.role !== 'STUDENT') throw new Error('Đăng nhập bằng tài khoản sinh viên để tiếp tục.');
    try { return await operation(auth.accessToken); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      auth = await session.restore();
      if (!auth || auth.user.role !== 'STUDENT') throw error;
      return operation(auth.accessToken);
    }
  };
  useEffect(() => {
    if (page !== 'cv-upload') return;
    const loader = createCvListLoader(number => withStudentToken(token => cvApi.list(token, number)), setCvList);
    cvListLoader.current = loader;
    setCvList(emptyCvList());
    void loader.refresh();
    return () => { loader.dispose(); if (cvListLoader.current === loader) cvListLoader.current = null; };
  }, [page, listRevision]);
  useEffect(() => {
    if (page !== 'cv-progress' || !selectedCv || !analysis) return;
    let active = true;
    const poll = async () => {
      for (let attempt = 0; attempt < 45 && active; attempt++) {
        const current = await withStudentToken(token => cvApi.analysis(token, selectedCv.id, analysis.id));
        if (!active) return;
        setAnalysis(current);
        if (!isCvPending(current)) {
          if (current.status === 'COMPLETED') navigateRef.current('cv-result');
          else setApiError(current.errorCode || 'Phân tích CV đã dừng. Bạn có thể thử lại sau.');
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      if (active) setApiError('Phân tích vẫn đang xử lý. Mở lại CV sau để kiểm tra trạng thái mới nhất.');
    };
    poll().catch(error => { if (active) setApiError(error instanceof Error ? error.message : 'Không thể kiểm tra trạng thái phân tích.'); });
    return () => { active = false; };
  }, [page, selectedCv?.id, analysis?.id]);
  const pick = async () => {
    const gate = actionGate.current;
    if (!gate.begin()) return;
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], multiple: false, copyToCacheDirectory: true });
      if (!gate.isActive() || result.canceled) return;
      const selected = result.assets?.[0];
      if (!selected || !selected.name?.trim()) { Alert.alert('Không chọn được tệp', 'Tệp không có tên hợp lệ.'); return; }
      const name = selected.name.trim();
      if (!/\.(pdf|docx)$/i.test(name)) { Alert.alert('Định dạng không hỗ trợ', 'CareerMatch Web nhận PDF hoặc DOCX.'); return; }
      if (selected.size == null || !Number.isFinite(selected.size)) { Alert.alert('Không xác định được dung lượng', 'Vui lòng chọn tệp khác.'); return; }
      if (selected.size <= 0 || selected.size > 10 * 1024 * 1024) { Alert.alert('Dung lượng không hợp lệ', 'Tệp phải có dữ liệu và không vượt quá 10 MiB.'); return; }
      const mimeType = selected.mimeType || (/\.pdf$/i.test(name) ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      setSelectedCv(null);setFile({ name, size: selected.size, uri: selected.uri, mimeType });setApiError('');
    } catch (_) { if (gate.isActive()) Alert.alert('Không thể chọn tệp', 'Vui lòng thử lại.'); }
    finally { gate.release(); if (gate.isActive()) setBusy(false); }
  };
  const addSkill = () => { const value=input.trim(); if (!value) return; if (!skills.some(x=>x.toLowerCase()===value.toLowerCase())) setSkills(old=>[...old,value]); setInput(''); setConfirmed(false); };
  const submitCv = (consentToExternalProcessing: boolean, gate: ReturnType<typeof createCvActionGate>) => {
    if (!gate.isActive()) { gate.release(); return; }
    setApiError('');
    void runCvSubmission({
      selectedCv,
      consent: consentToExternalProcessing,
      isActive: gate.isActive,
      upload: () => {
        if (!file?.uri) throw new Error('Không thể đọc tệp đã chọn. Hãy chọn lại tệp.');
        return withStudentToken(token=>cvApi.upload(token,file.uri!,file.name,file.mimeType));
      },
      startAnalysis: id => withStudentToken(token=>cvApi.startAnalysis(token,id,true)),
      onUploaded: currentCv => { setSelectedCv(currentCv);setListRevision(value=>value+1); },
      onStored: () => Alert.alert('CV đã tải lên', 'CV được lưu trong tài khoản Web. Bạn chưa đồng ý xử lý bằng AI bên ngoài nên chưa chạy phân tích.'),
      onAnalysis: queued => { setAnalysis(queued);navigateRef.current('cv-progress'); },
    }).catch(error=>{
      if (!gate.isActive()) return;
      const message = error instanceof Error ? error.message : 'Kiểm tra kết nối.';
      Alert.alert('Không thể hoàn tất yêu cầu', selectedCv ? message : `${message}\n\nNếu quá trình tải đã được gửi, hãy kiểm tra lại danh sách CV trên Web trước khi thử lại để tránh tải trùng.`);
    }).finally(()=>{ gate.release(); if (gate.isActive()) setBusy(false); });
  };
  const startFlow = () => {
    const gate = actionGate.current;
    if (!gate.begin()) return;
    if (!selectedCv && !file) { gate.release(); Alert.alert('Chưa chọn CV', 'Chọn tệp hoặc chọn một CV đã có trên tài khoản.'); return; }
    setBusy(true);
    const cancel = () => { gate.release(); if (gate.isActive()) setBusy(false); };
    const confirmation = createCvConfirmation(consent => submitCv(consent, gate), cancel);
    Alert.alert(
    'Tải CV lên CareerMatch Web',
    'Bạn có thể chỉ lưu CV, hoặc đồng ý gửi nội dung CV cho dịch vụ AI bên ngoài để phân tích. Chỉ chọn phân tích nếu bạn đồng ý.',
    [
      { text: 'Hủy', style: 'cancel', onPress: confirmation.cancel },
      { text: 'Chỉ tải lên', onPress: () => confirmation.confirm(false) },
      { text: 'Đồng ý & phân tích', onPress: () => confirmation.confirm(true) },
    ],
      { cancelable: true, onDismiss: confirmation.cancel },
    );
  };
  const openExistingAnalysis = () => {
    const gate = actionGate.current;
    if (!selectedCv || !gate.begin()) return;
    const revision = pageRevision.current.revision;
    const isActive = () => gate.isActive() && pageRevision.current.revision === revision;
    setBusy(true);
    setApiError('');
    void openExistingCvAnalysis({
      cv: selectedCv,
      isActive,
      getAnalysis: (cvId, analysisId) => withStudentToken(token => cvApi.analysis(token, cvId, analysisId)),
      onLoaded: (current, target) => { setAnalysis(current); navigateRef.current(target); },
    }).catch(error => {
      if (isActive()) setApiError(error instanceof Error ? error.message : 'Không thể tải kết quả phân tích.');
    }).finally(() => {
      gate.release();
      if (gate.isActive()) setBusy(false);
    });
  };

  if (page === 'cv-upload') return <>
    <ScreenTitle title="Tải lên CV / Resume" onBack={onBack}/>
    <View style={s.noticeRow}>
      <View style={s.noticeIcon}><Text style={s.noticeIconText}>✓</Text></View>
      <View style={s.stepCopy}><Text style={s.noticeTitle}>CV CÁ NHÂN · CAREERMATCH WEB</Text>
        <Text style={s.small}>Tệp chỉ được gửi khi bạn xác nhận. Phân tích AI bên ngoài cần sự đồng ý riêng.</Text></View>
    </View>
    <View style={s.uploadCard}>
      <UploadGraphic/>
      <Text style={[s.uploadTitle,s.center]}>Chạm để chọn tệp</Text>
      <Text style={[s.small,s.center]}>PDF hoặc DOCX • Tối đa 10 MiB</Text>
      <Action secondary disabled={busy} title={busy?'Đang xử lý…':'Chọn tệp từ thiết bị'} onPress={pick}/>
      <View style={s.uploadHints}><Text style={s.small}>Lưu trong tài khoản Web</Text><Text style={s.small}>•</Text><Text style={s.small}>AI chạy sau khi bạn đồng ý</Text></View>
    </View>
    <View style={s.dividerRow}><View style={s.divider}/><Text style={s.overline}>HOẶC</Text><View style={s.divider}/></View>
    <Pressable accessibilityRole="button" onPress={()=>Alert.alert('Chưa hỗ trợ','Tạo CV từ hồ sơ chưa được tích hợp trong bản demo.')} style={s.createCard}>
      <View style={s.createIcon}><Text style={s.createIconText}>+</Text></View>
      <View style={s.stepCopy}><Text style={s.label}>Tạo CV nhanh từ hồ sơ đã nhập</Text><Text style={s.small}>Chưa hỗ trợ trong bản demo</Text></View>
      <Text style={s.createArrow}>›</Text>
    </Pressable>
    <View style={s.sectionHeading}><Text style={s.overline}>TỆP ĐANG CHỌN</Text><Text style={s.validText}>{file?'Đã kiểm tra tệp':''}</Text></View>
    <View style={s.fileCard}>
      <View style={s.fileIcon}><Text style={s.fileIconText}>CV</Text></View>
      <View style={s.stepCopy}>{file?<><Text numberOfLines={1} style={s.label}>{file.name}</Text><Text style={s.small}>{(file.size/1024/1024).toFixed(2)} MB • Hợp lệ</Text></>:<><Text style={s.label}>Chưa chọn tệp</Text><Text style={s.small}>Chọn CV từ thiết bị của bạn</Text></>}</View>
      {file&&<Pressable accessibilityRole="button" accessibilityLabel="Xóa tệp đã chọn" disabled={busy} onPress={()=>{if(actionGate.current.isBusy())return;setFile(null);setSelectedCv(null);}} style={s.removeFile}><Text style={s.removeFileText}>×</Text></Pressable>}
    </View>
    {apiError&&<View style={s.infoBlue}><Text style={s.small}>{apiError}</Text><Text accessibilityRole="button" onPress={()=>setApiError('')} style={s.link}>Đóng</Text></View>}
    <View style={s.sectionHeading}><Text style={s.overline}>CV TRONG TÀI KHOẢN</Text><Text style={s.validText}>{cvList.page ? `${cvs.length} / ${cvList.total} tệp` : ''}</Text></View>
    {cvs.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:selectedCv?.id===item.id,disabled:busy}} disabled={busy} onPress={()=>{if(actionGate.current.isBusy())return;setSelectedCv(item);setFile({name:item.originalName,size:item.sizeBytes,mimeType:item.mimeType});setAnalysis(null);}} style={s.fileCard}><View style={s.fileIcon}><Text style={s.fileIconText}>CV</Text></View><View style={s.stepCopy}><Text numberOfLines={1} style={s.label}>{item.originalName}</Text><Text style={s.small}>{(item.sizeBytes/1024/1024).toFixed(2)} MB · {item.latestAnalysis?.status??'Chưa phân tích'}</Text></View></Pressable>)}
    {cvList.loading&&<Text style={s.small}>Đang tải danh sách CV…</Text>}
    {!!cvList.error&&<View style={s.infoBlue}><Text style={s.small}>{cvList.error}</Text><Text accessibilityRole="button" onPress={()=>void cvListLoader.current?.retry()} style={s.link}>Thử lại</Text></View>}
    {!cvList.loading&&!cvList.error&&cvList.page>0&&cvs.length===0&&<Text style={s.small}>Chưa có CV lưu trong tài khoản Web.</Text>}
    {!cvList.loading&&!cvList.error&&cvList.page*cvList.pageSize<cvList.total&&<Pressable accessibilityRole="button" onPress={()=>void cvListLoader.current?.more()}><Text style={s.link}>Tải thêm CV</Text></Pressable>}
    {!!selectedCv?.latestAnalysis&&<Action secondary disabled={busy} title="Xem trạng thái / kết quả phân tích" onPress={openExistingAnalysis}/>}
    <Action disabled={busy} title={busy?'Đang gửi yêu cầu…':selectedCv?'Phân tích CV đã chọn':'Tải CV lên & tiếp tục'} onPress={startFlow}/>
    <Card><View style={s.sectionHeading}><Text style={s.title}>Gợi ý tối ưu hóa CV</Text><Text style={s.link}>Thông tin</Text></View>
      <Text style={s.small}>•  Điền thông tin học vấn, dự án và kỹ năng rõ ràng để hồ sơ dễ đọc.</Text>
      <Text style={s.small}>•  Kết quả chỉ xuất hiện sau khi CareerMatch Web hoàn tất xử lý CV.</Text></Card>
  </>;
  if (page === 'cv-progress') return <>
    <ScreenTitle title="Phân tích CV" onBack={()=>navigate('cv-upload')}/>
    <View style={s.progressHero}>
      <View style={s.documentPreview}>
        <View style={s.documentTop}><View style={s.documentMark}><ExpoImage source={{uri:cvUploadIcon}} style={s.documentMarkImage} contentFit="contain"/></View><View style={s.documentLines}><View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/></View></View>
        <View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/><View style={s.documentLine}/>
        <View style={s.documentChips}><Text style={s.documentChip}>Hồ sơ</Text><Text style={s.documentChip}>Kỹ năng</Text><Text style={s.documentChipGreen}>SDG 8</Text></View>
        <View style={s.scanBeam}/><View style={s.documentLine}/><View style={[s.documentLine,s.lineShort]}/>
      </View>
      <Text style={[s.demoPill,s.progressPill]}>{analysis?.provider==='mock'?'BỘ PHÂN TÍCH WEB · MOCK':'CAREERMATCH WEB'}</Text>
      <Text style={[s.progressTitle,s.center]}>{analysis?.status==='QUEUED'?'Đang chờ xử lý':analysis?.status==='PROCESSING'?'Đang phân tích CV':'Đang kết nối trạng thái phân tích'}</Text>
      <Text style={[s.small,s.center]}>{selectedCv?.originalName}</Text>
      <View style={s.track}><View style={s.fill}/></View>
      <Text style={[s.demoLabel,s.center]}>TRẠNG THÁI TỪ API WEB</Text>
    </View>
    <View style={s.progressCard}>
      <View style={s.sectionHeading}><Text style={s.heading}>Tiến trình</Text><Text style={s.demoPill}>{analysis?.status??'ĐANG TẢI'}</Text></View>
      <Text style={s.small}>Ứng dụng chỉ đọc trạng thái API, không tự tạo kết quả khi máy chủ chưa trả dữ liệu.</Text>
      {apiError&&<Text style={s.small}>{apiError}</Text>}
    </View>
    <View style={s.insightRow}>
      <View style={s.insightCard}><Text style={s.label}>Chuẩn SDG 8</Text><Text style={s.small}>Việc làm thỏa đáng và minh bạch.</Text><ExpoImage source={require('./assets/figma-cv-career.jpg')} style={s.insightImage} contentFit="cover"/></View>
      <View style={s.insightCard}><Text style={s.label}>Định hướng nghề nghiệp</Text><Text style={s.small}>Tìm hiểu kỹ năng và cơ hội phù hợp.</Text><ExpoImage source={require('./assets/figma-cv-learning.jpg')} style={s.insightImage} contentFit="cover"/></View>
    </View>
    <View style={s.infoBlue}><Text style={s.noticeTitle}>Xử lý trên CareerMatch Web</Text><Text style={s.small}>Yêu cầu có thể tiếp tục ở nền. Nếu trạng thái chưa xong, mở lại CV để kiểm tra.</Text></View>
    <Pressable accessibilityRole="button" onPress={()=>navigate('cv-upload')} style={s.cancelButton}><Text style={s.cancelText}>Quay lại danh sách CV</Text></Pressable>
  </>;
  if (page === 'cv-result') return <>
    <ScreenTitle title="Kết quả phân tích CV" onBack={()=>navigate('cv-upload')}/>
    {analysis?.status==='COMPLETED'&&analysis.result?<><View style={s.hero}><Text style={s.demoPill}>{analysis.provider==='mock'?'KẾT QUẢ TỪ BỘ PHÂN TÍCH MOCK WEB':'KẾT QUẢ TỪ CAREERMATCH WEB'}</Text><View style={s.heroRow}><View style={s.heroGauge}><Text style={s.heroGaugeText}>{analysis.result.skills.length}</Text></View><View style={s.stepCopy}><Text style={s.heroTitle}>Kỹ năng được nhận diện</Text><Text style={s.heroText}>{selectedCv?.originalName}</Text></View></View></View>
      <View style={s.sectionHeading}><Text style={s.heading}>Kỹ năng trích xuất</Text><Text style={s.demoPill}>{analysis.result.skills.length}</Text></View>
      {analysis.result.skills.length?analysis.result.skills.map((item,index)=><Card key={`${item.name}-${index}`}><Text style={s.label}>{item.name} · {Math.round(item.confidence*100)}%</Text><Text style={s.small}>{item.evidence}</Text></Card>):<Card><Text style={s.small}>API không trả kỹ năng nào cho CV này.</Text></Card>}
      <Card><Text style={s.label}>Học vấn</Text><Text style={s.small}>{analysis.result.education.join('\n')||'Không có nội dung được trích xuất.'}</Text></Card>
      <Card><Text style={s.label}>Kinh nghiệm</Text><Text style={s.small}>{analysis.result.experience.join('\n')||'Không có nội dung được trích xuất.'}</Text></Card>
      {analysis.result.careerGoal&&<Card><Text style={s.label}>Mục tiêu nghề nghiệp</Text><Text style={s.small}>{analysis.result.careerGoal}</Text></Card>}
      <View style={s.commitment}><Text style={s.noticeTitle}>Bạn quyết định kỹ năng nào được lưu</Text><Text style={s.small}>Kết quả trích xuất không tự động thay đổi hồ sơ.</Text></View>
      <Action title="Xem & xác nhận kỹ năng" onPress={()=>navigate('cv-skills')}/>
    </>:<Card><Text style={s.label}>Chưa có kết quả hoàn tất từ API</Text><Text style={s.small}>{analysis?.errorCode||apiError||'Quay lại danh sách CV để xem trạng thái mới nhất.'}</Text><Action title="Quay lại CV" onPress={()=>navigate('cv-upload')}/></Card>}
  </>;
  return <>
    <ScreenTitle title="Kiểm tra kỹ năng" onBack={()=>navigate('cv-result')}/>
    <View style={s.infoBlue}><View style={s.insightHeading}><View style={s.blueCircle}><Text style={s.whiteSymbol}>i</Text></View><View style={s.stepCopy}><Text style={s.label}>Quyền kiểm soát thuộc về bạn</Text><Text style={s.small}>Các kỹ năng dưới đây do bạn nhập, không phải kết quả AI trích xuất.</Text></View></View></View>
    <View style={s.transparency}><View style={s.greenSquare}><Text style={s.greenSymbol}>✓</Text></View><View style={s.stepCopy}><Text style={s.label}>Quyền chỉnh sửa hồ sơ</Text><Text style={s.small}>Bạn quyết định thông tin của mình.</Text></View></View>
    <View style={s.sectionHeading}><Text style={s.heading}>Kỹ năng hồ sơ</Text><Text style={s.demoPill}>{skills.length}</Text></View>
    {skills.length===0?<Card><Text style={s.small}>Chưa có kỹ năng nào.</Text></Card>:skills.map(skill=><View key={skill} style={s.skillRow}><Text style={s.skillDot}>●</Text><Text style={[s.label,s.stepCopy]}>{skill}</Text><Pressable accessibilityRole="button" accessibilityLabel={'Xóa kỹ năng '+skill} onPress={()=>{setSkills(old=>old.filter(x=>x!==skill));setConfirmed(false);}} style={s.removeFile}><Text style={s.removeSkillText}>×</Text></Pressable></View>)}
    {!!analysis?.catalogSkills.length&&<Card><Text style={s.label}>Kỹ năng khớp danh mục từ CV</Text>{analysis.catalogSkills.map(item=><Pressable key={item.skillId} accessibilityRole="button" onPress={()=>{if(!skills.some(value=>value.toLocaleLowerCase()===item.name.toLocaleLowerCase()))setSkills(old=>[...old,item.name]);setConfirmed(false);}} style={s.skillRow}><Text style={s.skillDot}>＋</Text><Text style={[s.label,s.stepCopy]}>{item.name}</Text><Text style={s.small}>{Math.round(item.confidence*100)}%</Text></Pressable>)}</Card>}
    <View style={s.addSkill}><TextInput accessibilityLabel="Thêm kỹ năng" value={input} onChangeText={setInput} onSubmitEditing={addSkill} placeholder="Thêm kỹ năng" style={s.skillInput}/><Text onPress={addSkill} style={s.link}>+ Thêm</Text></View>
    <View style={s.commitment}><Text style={s.noticeTitle}>Cam kết việc làm bền vững</Text><Text style={s.small}>Bạn có thể chỉnh sửa những kỹ năng đã nhập trước khi tiếp tục.</Text></View>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} onPress={()=>setConfirmed(!confirmed)} style={s.confirmBox}><Text style={s.confirmCheck}>{confirmed?'☑':'☐'}</Text><Text style={[s.small,s.stepCopy]}>Tôi xác nhận các kỹ năng phản ánh đúng năng lực của mình.</Text></Pressable>
    <Action title="Đồng bộ kỹ năng vào hồ sơ" onPress={()=>{if(!confirmed){Alert.alert('Cần xác nhận','Vui lòng xác nhận kỹ năng trước khi tiếp tục.');return;}setBusy(true);void onSaveSkills(skills).then(()=>navigate('student-home')).catch(error=>Alert.alert('Không thể đồng bộ kỹ năng',error instanceof Error?error.message:'Hãy thử lại.')).finally(()=>setBusy(false));}}/>
    <Text style={[s.small,s.center]}>Kỹ năng chỉ được gửi khi bạn xác nhận và danh mục Web nhận diện được tên.</Text>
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
