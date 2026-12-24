import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from './theme/FigmaText';

type Props = {
  pendingCompanies: number;
  pendingJobs: number;
  onCompanies: () => void;
  onJobs: () => void;
};

/** Dashboard uses the parent screen's current-session demo counts. */
export default function AdminOverview({ pendingCompanies, pendingJobs, onCompanies, onJobs }: Props) {
  const metrics = [
    { icon: '▦', label: 'Doanh nghiệp chờ duyệt', value: String(pendingCompanies), onPress: onCompanies },
    { icon: '▣', label: 'Tin tuyển dụng chờ duyệt', value: String(pendingJobs), onPress: onJobs },
    { icon: '♧', label: 'Tổng người dùng', value: '—' },
    { icon: '△', label: 'Báo cáo cần xử lý', value: '—' },
  ];
  return <View style={styles.body}>
    <View style={styles.greeting}>
      <View style={styles.avatar}><Text style={styles.avatarText}>AD</Text></View>
      <View style={styles.flex}><Text style={styles.eyebrow}>HỆ THỐNG CAREERMATCH</Text><Text style={styles.greetingTitle}>Xin chào, Quản trị viên</Text><Text style={styles.muted}>Phiên demo</Text></View>
      <Text style={styles.demoPill}>DEMO</Text>
    </View>
    <View style={styles.grid}>{metrics.map(metric => <Pressable accessibilityRole={metric.onPress ? 'button' : undefined} key={metric.label} onPress={metric.onPress} style={styles.metric}>
      <View style={styles.metricTop}><Text style={styles.metricIcon}>{metric.icon}</Text>{metric.onPress && <Text style={styles.sample}>Mẫu</Text>}</View>
      <Text style={styles.metricValue}>{metric.value}</Text><Text style={styles.metricLabel}>{metric.label}</Text>
    </Pressable>)}</View>
    <View style={styles.sectionTitle}><Text style={styles.heading}>Thao tác nhanh</Text><Text style={styles.link}>SDG 8</Text></View>
    <Pressable onPress={onCompanies} style={[styles.quick, styles.quickDark]}><Text style={styles.quickIcon}>▦</Text><View style={styles.flex}><Text style={styles.quickTitle}>Duyệt doanh nghiệp</Text><Text style={styles.quickHint}>{pendingCompanies} hồ sơ mẫu đang chờ</Text></View><Text style={styles.quickCount}>{pendingCompanies}</Text></Pressable>
    <Pressable onPress={onJobs} style={[styles.quick, styles.quickBlue]}><Text style={styles.quickIcon}>▣</Text><View style={styles.flex}><Text style={styles.quickTitle}>Duyệt tin tuyển dụng</Text><Text style={styles.quickHint}>{pendingJobs} tin mẫu đang chờ</Text></View><Text style={styles.quickCount}>{pendingJobs}</Text></Pressable>
    <View style={styles.card}><View style={styles.sectionTitle}><Text style={styles.heading}>☑  Xét duyệt gần đây cần xử lý</Text><Text style={styles.link} onPress={onCompanies}>Xem tất cả</Text></View><Text style={styles.muted}>Chọn danh sách để xem hồ sơ minh họa trong phiên.</Text></View>
    <View style={styles.card}><Text style={styles.heading}>◷  Hoạt động gần đây</Text><Text style={styles.muted}>Chưa kết nối nhật ký hoạt động.</Text></View>
    <Text style={styles.notice}>Dữ liệu minh họa lưu trong phiên. Chưa kết nối backend hoặc thực hiện kiểm duyệt thật.</Text>
  </View>;
}

const styles = StyleSheet.create({
  body: { gap: 12 }, flex: { flex: 1 },
  greeting: { backgroundColor: '#fff', padding: 16, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#dbe4ff', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#003c95', fontWeight: '700' }, eyebrow: { fontSize: 10, letterSpacing: .55, fontWeight: '600', color: '#434654' },
  greetingTitle: { fontSize: 18, lineHeight: 24, color: '#191c1e', fontWeight: '700' }, muted: { fontSize: 12, lineHeight: 18, color: '#69727d' },
  demoPill: { backgroundColor: '#abf3bf', color: '#004f2a', overflow: 'hidden', borderRadius: 20, paddingVertical: 5, paddingHorizontal: 10, fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { width: '48%', flexGrow: 1, minHeight: 116, backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4 },
  metricTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, metricIcon: { color: '#0051d5', fontSize: 18, backgroundColor: '#eceef0', overflow: 'hidden', borderRadius: 8, padding: 5 },
  sample: { color: '#001c39', backgroundColor: '#d4e3ff', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, fontSize: 10 },
  metricValue: { color: '#191c1e', fontSize: 24, fontWeight: '700' }, metricLabel: { color: '#434654', fontSize: 12 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, heading: { color: '#191c1e', fontSize: 15, fontWeight: '700', flexShrink: 1 }, link: { color: '#0051d5', fontSize: 11, fontWeight: '700' },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, padding: 12 }, quickDark: { backgroundColor: '#001c39' }, quickBlue: { backgroundColor: '#0051d5' },
  quickIcon: { color: '#fff', backgroundColor: '#ffffff26', overflow: 'hidden', borderRadius: 8, padding: 8, fontSize: 19 }, quickTitle: { color: '#fff', fontSize: 14, fontWeight: '700' }, quickHint: { color: '#d4e3ff', fontSize: 11 }, quickCount: { color: '#fff', backgroundColor: '#ffffff33', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 12 }, notice: { color: '#69727d', fontSize: 11, lineHeight: 16 },
});
