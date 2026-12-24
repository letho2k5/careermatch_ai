import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from './theme/FigmaText';
import { ApiError, api } from './api/client';
import { createAdminModerationApi, type AdminCompany, type AdminJob } from './api/adminModeration';
import { session } from './api/runtime';
import type { AdminPage } from './Admin';

type Page = Extract<AdminPage, 'admin-dashboard' | 'admin-companies' | 'admin-company-review' | 'admin-company-approve' | 'admin-company-reject' | 'admin-jobs' | 'admin-job-review' | 'admin-job-approve' | 'admin-job-reject'>;
type Props = { page: Page; navigate: (page: AdminPage) => void; onExit: () => void };
const moderationApi = createAdminModerationApi(api);

export default function AdminModeration({ page, navigate, onExit }: Props) {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const withToken = async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    let auth = session.current();
    if (!auth || auth.user.role !== 'ADMIN') throw new Error('Đăng nhập bằng tài khoản Admin đã được cấp quyền.');
    try { return await operation(auth.accessToken); }
    catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 401) throw cause;
      auth = await session.restore();
      if (!auth || auth.user.role !== 'ADMIN') throw cause;
      return operation(auth.accessToken);
    }
  };
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [jobPage, companyPage] = await Promise.all([withToken(moderationApi.jobs), withToken(moderationApi.companies)]);
      setJobs(jobPage.data); setCompanies(companyPage.data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể tải hàng chờ kiểm duyệt từ Web.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const isCompany = page.startsWith('admin-company');
  const selectedJob = jobs.find(item => item.id === selectedId);
  const selectedCompany = companies.find(item => item.id === selectedId);
  const button = (label: string, onPress: () => void, secondary = false) => <Pressable accessibilityRole="button" style={[s.button, secondary && s.secondary]} onPress={onPress}><Text style={[s.buttonText, secondary && s.secondaryText]}>{label}</Text></Pressable>;
  const listPage = page === 'admin-jobs' || page === 'admin-companies';
  const decide = async (status: 'PUBLISHED' | 'VERIFIED' | 'REJECTED') => {
    const id = selectedId;
    if (!id || busy) return;
    if (status === 'REJECTED' && !reason.trim()) { Alert.alert('Thiếu lý do', 'Nhập lý do từ chối để Backend ghi nhận và thông báo cho bên liên quan.'); return; }
    setBusy(true);
    try {
      if (isCompany) await withToken(token => moderationApi.verifyCompany(token, id, status as 'VERIFIED' | 'REJECTED', reason));
      else await withToken(token => moderationApi.moderateJob(token, id, status as 'PUBLISHED' | 'REJECTED', reason));
      Alert.alert(status === 'REJECTED' ? 'Đã từ chối' : 'Đã cập nhật', 'Trạng thái được cập nhật trên Web; Backend xử lý thông báo cho tài khoản liên quan.');
      setReason(''); await refresh(); navigate(isCompany ? 'admin-companies' : 'admin-jobs');
    } catch (cause) { Alert.alert('Không thể cập nhật', cause instanceof Error ? cause.message : 'Kiểm tra quyền Admin và trạng thái bản ghi.'); }
    finally { setBusy(false); }
  };
  const title = page === 'admin-dashboard' ? 'Admin Dashboard' : page.startsWith('admin-company') ? 'Company Review' : 'Job Moderation';
  return <SafeAreaView style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    <View style={s.header}><Pressable accessibilityRole="button" onPress={page === 'admin-dashboard' ? onExit : () => navigate('admin-dashboard')}><Text style={s.back}>‹</Text></Pressable><View style={s.flex}><Text style={s.eyebrow}>CAREERMATCH ADMIN · WEB DATA</Text><Text style={s.heading}>{title}</Text></View><Pressable accessibilityRole="button" onPress={() => void refresh()}><Text style={s.link}>Làm mới</Text></Pressable></View>
    {loading ? <View style={s.card}><ActivityIndicator /><Text style={s.body}>Đang tải dữ liệu từ Backend Web…</Text></View> : error ? <View style={s.card}><Text style={s.body}>{error}</Text>{button('Thử lại', () => void refresh(), true)}</View> : page === 'admin-dashboard' ? <>
      <View style={s.card}><Text style={s.title}>Hàng chờ kiểm duyệt</Text><Text style={s.body}>{companies.length} hồ sơ doanh nghiệp đang chờ · {jobs.length} tin tuyển dụng đang chờ</Text>{button('Mở hồ sơ doanh nghiệp', () => navigate('admin-companies'))}{button('Mở tin tuyển dụng', () => navigate('admin-jobs'), true)}</View>
      <View style={s.card}><Text style={s.body}>Các số đếm được tải từ hàng chờ thật của tài khoản Admin, không phải số liệu mẫu.</Text></View>
    </> : listPage ? <>
      {(isCompany ? companies : jobs).length === 0 ? <View style={s.card}><Text style={s.title}>Hàng chờ trống</Text><Text style={s.body}>Không có mục đang chờ kiểm duyệt trên Backend Web.</Text></View> : (isCompany ? companies : jobs).map(item => <View style={s.card} key={item.id}><Text style={s.status}>{isCompany ? (item as AdminCompany).verificationStatus : (item as AdminJob).status}</Text><Text style={s.title}>{isCompany ? (item as AdminCompany).name : (item as AdminJob).title}</Text><Text style={s.body}>{isCompany ? ((item as AdminCompany).location || (item as AdminCompany).address || 'Chưa có địa chỉ') : `${(item as AdminJob).company?.name || 'Doanh nghiệp'} · ${(item as AdminJob).location || 'Chưa có địa điểm'}`}</Text>{button(isCompany ? 'Xem hồ sơ doanh nghiệp' : 'Xem tin tuyển dụng', () => { setSelectedId(item.id); setReason(''); navigate(isCompany ? 'admin-company-review' : 'admin-job-review'); })}</View>)}
    </> : <>
      {(isCompany ? selectedCompany : selectedJob) ? <View style={s.card}><Text style={s.status}>{isCompany ? selectedCompany?.verificationStatus : selectedJob?.status}</Text><Text style={s.title}>{isCompany ? selectedCompany?.name : selectedJob?.title}</Text><Text style={s.body}>{isCompany ? selectedCompany?.address || selectedCompany?.location || 'Chưa có địa chỉ' : `${selectedJob?.company?.name || 'Doanh nghiệp'} · ${selectedJob?.location || 'Chưa có địa điểm'}\n${selectedJob?.description || ''}`}</Text>
        {(page.endsWith('-reject')) && <TextInput accessibilityLabel="Lý do từ chối" style={[s.input, s.multiline]} value={reason} onChangeText={setReason} multiline placeholder="Nhập lý do từ chối" />}
        {!page.endsWith('-reject') && <>{button(busy ? 'Đang xử lý…' : isCompany ? 'Xác minh doanh nghiệp' : 'Phê duyệt và đăng tin', () => void decide(isCompany ? 'VERIFIED' : 'PUBLISHED'))}{button('Từ chối', () => navigate(isCompany ? 'admin-company-reject' : 'admin-job-reject'), true)}</>}
        {page.endsWith('-reject') && <>{button(busy ? 'Đang xử lý…' : 'Xác nhận từ chối', () => void decide('REJECTED'))}{button('Hủy', () => navigate(isCompany ? 'admin-company-review' : 'admin-job-review'), true)}</>}
      </View> : <View style={s.card}><Text style={s.body}>Không tìm thấy mục đã chọn trong hàng chờ hiện tại. Hãy tải lại và chọn lại.</Text>{button('Quay lại hàng chờ', () => navigate(isCompany ? 'admin-companies' : 'admin-jobs'), true)}</View>}
    </>}
  </ScrollView></SafeAreaView>;
}

const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f7f9fb' }, content: { padding: 16, paddingBottom: 36, gap: 12 }, header: { flexDirection: 'row', alignItems: 'center', gap: 12 }, back: { color: '#002549', fontSize: 32 }, flex: { flex: 1 }, eyebrow: { color: '#69727d', fontSize: 10, fontWeight: '700' }, heading: { color: '#002549', fontSize: 20, fontWeight: '700' }, link: { color: '#0051d5', fontSize: 12, fontWeight: '700' }, card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10 }, title: { color: '#002549', fontWeight: '700', fontSize: 16 }, status: { color: '#0051d5', fontWeight: '700', fontSize: 11 }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 }, input: { backgroundColor: '#eef0f2', padding: 12, borderRadius: 8, color: '#172536' }, multiline: { minHeight: 96, textAlignVertical: 'top' }, button: { minHeight: 44, borderRadius: 8, padding: 10, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#fff', fontSize: 12, fontWeight: '700' }, secondary: { backgroundColor: '#e9edf1' }, secondaryText: { color: '#002549' } });
