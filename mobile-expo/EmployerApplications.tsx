import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import EmployerNavigation, { EmployerHeader } from './EmployerNavigation';
import { ApiError, api } from './api/client';
import { createEmployerApplicationsApi, type EmployerApplication } from './api/employerApplications';
import { session } from './api/runtime';

type Props = { page: 'employer-candidates' | 'employer-interview-invite' | 'employer-interviews'; selectedId: string | null; select: (id: string) => void; navigate: (page: 'employer-candidates' | 'employer-interview-invite' | 'employer-interviews' | 'employer-dashboard' | 'employer-company' | 'employer-jobs') => void };
const applicationsApi = createEmployerApplicationsApi(api);

export default function EmployerApplications({ page, selectedId, select, navigate }: Props) {
  const [items, setItems] = useState<EmployerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const withToken = async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    let auth = session.current();
    if (!auth || auth.user.role !== 'EMPLOYER') throw new Error('Đăng nhập bằng tài khoản nhà tuyển dụng.');
    try { return await operation(auth.accessToken); }
    catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 401) throw cause;
      auth = await session.restore();
      if (!auth || auth.user.role !== 'EMPLOYER') throw cause;
      return operation(auth.accessToken);
    }
  };
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { const result = await withToken(token => applicationsApi.list(token)); setItems(result.data); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể tải hồ sơ ứng tuyển từ Web.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const act = async (id: string, operation: (token: string) => Promise<unknown>, success: string) => {
    if (busy) return;
    setBusy(id);
    try { await withToken(operation); await refresh(); Alert.alert(success, 'Trạng thái đã cập nhật trên CareerMatch Web.'); }
    catch (cause) { Alert.alert('Không thể cập nhật hồ sơ', cause instanceof Error ? cause.message : 'Kiểm tra kết nối rồi thử lại.'); }
    finally { setBusy(null); }
  };
  const selected = items.find(item => item.id === selectedId);
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{body}</ScrollView>{(page === 'employer-candidates' || page === 'employer-interviews') && <EmployerNavigation current={page === 'employer-interviews' ? 'employer-interviews' : 'employer-candidates'} navigate={navigate} />}</SafeAreaView>;
  const button = (label: string, onPress: () => void, secondary = false) => <Pressable accessibilityRole="button" style={[s.button, secondary && s.secondary]} onPress={onPress}><Text style={[s.buttonText, secondary && s.secondaryText]}>{label}</Text></Pressable>;
  const listing = page === 'employer-candidates' ? items : items.filter(item => (item.interviews ?? []).length > 0);
  if (page === 'employer-interview-invite') return shell(<>
    <EmployerHeader title="Interview Invite" back={() => navigate('employer-candidates')} profile={() => navigate('employer-company')} />
    {selected ? <><View style={s.card}><Text style={s.title}>{selected.student?.fullName || selected.student?.user?.email || 'Ứng viên'}</Text><Text style={s.body}>{selected.job.title} · {selected.status}</Text><Text style={s.body}>Lịch gửi từ màn hình này sẽ được Backend lưu và thông báo tới sinh viên.</Text></View>
      <View style={s.card}><Text style={s.label}>Ngày phỏng vấn</Text><TextInput accessibilityLabel="Ngày phỏng vấn" style={s.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" /><Text style={s.label}>Giờ (giờ địa phương)</Text><TextInput accessibilityLabel="Giờ phỏng vấn" style={s.input} value={time} onChangeText={setTime} placeholder="HH:MM" /><Text style={s.label}>Địa điểm</Text><TextInput accessibilityLabel="Địa điểm phỏng vấn" style={s.input} value={location} onChangeText={setLocation} placeholder="Địa chỉ hoặc văn phòng" /><Text style={s.label}>Ghi chú</Text><TextInput accessibilityLabel="Ghi chú phỏng vấn" style={[s.input, s.multiline]} value={notes} onChangeText={setNotes} multiline placeholder="Thông tin chuẩn bị cho ứng viên" /></View>
      {button(busy ? 'Đang gửi…' : 'Gửi lời mời phỏng vấn', () => { const local = new Date(`${date}T${time}:00`); if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || Number.isNaN(local.getTime()) || local.getTime() < Date.now() + 60 * 60 * 1000 || !location.trim()) { Alert.alert('Kiểm tra lịch', 'Chọn ngày/giờ hợp lệ cách hiện tại ít nhất một giờ và nhập địa điểm.'); return; } void act(selected.id, token => applicationsApi.schedule(token, selected.id, { scheduledAt: local.toISOString(), durationMin: 30, location: location.trim(), ...(notes.trim() ? { notes: notes.trim() } : {}) }), 'Đã gửi lời mời'); })}
    </> : <View style={s.card}><Text style={s.body}>Không tìm thấy hồ sơ. Hãy tải lại danh sách ứng viên.</Text>{button('Tải lại', () => void refresh(), true)}</View>}
  </>);
  return shell(<>
    <EmployerHeader title={page === 'employer-interviews' ? 'Interview Management' : 'Applications'} back={() => navigate('employer-dashboard')} profile={() => navigate('employer-company')} />
    {loading ? <View style={s.card}><ActivityIndicator /><Text style={s.body}>Đang tải dữ liệu CareerMatch Web…</Text></View> : error ? <View style={s.card}><Text style={s.body}>{error}</Text>{button('Thử lại', () => void refresh(), true)}</View> : listing.length === 0 ? <View style={s.card}><Text style={s.title}>{page === 'employer-interviews' ? 'Chưa có lịch phỏng vấn' : 'Chưa có hồ sơ ứng tuyển'}</Text><Text style={s.body}>Không có dữ liệu phù hợp trong tài khoản doanh nghiệp hiện tại.</Text></View> : listing.map(item => <View style={s.card} key={item.id}>
      <Text style={s.status}>{item.status}</Text><Text style={s.title}>{item.student?.fullName || item.student?.user?.email || 'Ứng viên'}</Text><Text style={s.body}>{item.job.title} · {new Date(item.submittedAt).toLocaleDateString()}</Text><Text style={s.body}>CV: {item.cv?.originalName || 'Không có CV khả dụng'}</Text>
      {(item.interviews ?? []).map(interview => <Text key={interview.id} style={s.body}>Lịch: {interview.scheduledAt ? new Date(interview.scheduledAt).toLocaleString() : 'Chưa chốt giờ'} · {interview.status}</Text>)}
      {page === 'employer-candidates' && <>{item.status === 'SUBMITTED' && button(busy === item.id ? 'Đang cập nhật…' : 'Bắt đầu xem hồ sơ', () => void act(item.id, token => applicationsApi.review(token, item.id), 'Đã chuyển sang đang xem'))}{['SUBMITTED', 'REVIEWING'].includes(item.status) && button('Đưa vào shortlist', () => void act(item.id, token => applicationsApi.shortlist(token, item.id), 'Đã đưa vào shortlist'), true)}{['SHORTLISTED', 'INTERVIEW'].includes(item.status) && button('Mời phỏng vấn', () => { select(item.id); navigate('employer-interview-invite'); })}</>}
    </View>)}
  </>);
}

const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f7f9fb' }, content: { padding: 16, paddingBottom: 36, gap: 12 }, card: { padding: 16, gap: 10, borderRadius: 12, backgroundColor: '#fff' }, title: { color: '#002549', fontSize: 16, fontWeight: '700' }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 }, status: { color: '#0051d5', fontSize: 11, fontWeight: '700' }, label: { color: '#252c35', fontSize: 12, fontWeight: '600' }, input: { backgroundColor: '#eef0f2', minHeight: 44, borderRadius: 8, paddingHorizontal: 12, color: '#172536' }, multiline: { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 }, button: { minHeight: 44, padding: 10, borderRadius: 8, backgroundColor: '#0051d5', justifyContent: 'center', alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700', fontSize: 12 }, secondary: { backgroundColor: '#e9edf1' }, secondaryText: { color: '#002549' } });
