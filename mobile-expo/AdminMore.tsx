import React, { useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import Text from './theme/FigmaText';
import { DemoUserAction, DemoUserFlags, emptyDemoUserFlags, updateDemoUserFlags } from './adminDemoUsers';

export type AdminMorePage = 'admin-users' | 'admin-user-detail' | 'admin-reports' | 'admin-report-detail' | 'admin-skills' | 'admin-notifications' | 'admin-settings' | 'admin-empty' | 'admin-error' | 'admin-success';
type Target = AdminMorePage | 'admin-dashboard' | 'admin-companies' | 'admin-jobs' | 'admin-login';
type User = { id: string; name: string; role: string; school: string };
const users: User[] = [{ id: 'u1', name: 'Trần Minh Quân', role: 'Sinh viên', school: 'Đại học Bách Khoa TP.HCM' }, { id: 'u2', name: 'Nguyễn Bích Ngọc', role: 'Nhà tuyển dụng', school: 'Doanh nghiệp mẫu' }, { id: 'u3', name: 'Lê Hoàng Nam', role: 'Sinh viên', school: 'Cơ sở đào tạo mẫu' }];
const reports = [{ id: 'r1', title: 'Tin tuyển dụng có dấu hiệu thu phí', category: 'Tin tuyển dụng đáng ngờ', priority: 'Khẩn cấp' }, { id: 'r2', title: 'Tài khoản giả mạo doanh nghiệp', category: 'Tài khoản đáng ngờ', priority: 'Trung bình' }, { id: 'r3', title: 'Thông tin trợ cấp chưa rõ ràng', category: 'Thông tin sai lệch', priority: 'Thấp' }];
function Card({ children }: { children: React.ReactNode }) { return <View style={s.card}>{children}</View>; }
function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) { return <Pressable onPress={onPress} style={[s.button, secondary && s.secondary]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>; }
function Header({ title, back }: { title: string; back: () => void }) { return <View style={s.header}><Pressable onPress={back}><Text style={s.back}>‹</Text></Pressable><Image source={require('./assets/figma-icons/admin-logo.png')} style={{ width: 82, height: 28 }} contentFit="contain" /><View style={s.flex}><Text style={s.caption}>ADMIN CONSOLE</Text><Text style={s.headerTitle}>{title}</Text></View><Text style={s.icon}>◉</Text></View>; }
const unsupported = () => Alert.alert('Chưa hỗ trợ', 'Chức năng này chưa được kết nối backend.');
export default function AdminMore({ page, navigate, userFlags, setUserFlags, reportStates, setReportStates, read, setRead, settings, setSettings }: {
  page: AdminMorePage; navigate: (page: Target) => void;
  userFlags: Record<string, DemoUserFlags>; setUserFlags: React.Dispatch<React.SetStateAction<Record<string, DemoUserFlags>>>;
  reportStates: Record<string, string>; setReportStates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  read: string[]; setRead: React.Dispatch<React.SetStateAction<string[]>>;
  settings: string[]; setSettings: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedReport, setSelectedReport] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Tất cả');
  const [reportFilter, setReportFilter] = useState('Tất cả');
  const [reportAction, setReportAction] = useState('Đánh dấu đang xử lý');
  const [reportNote, setReportNote] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const user = users.find(v => v.id === selectedUser);
  const flags = userFlags[selectedUser] ?? emptyDemoUserFlags;
  const updateUser = (action: DemoUserAction) => {
    if (!user) return;
    setUserFlags(old => ({ ...old, [user.id]: updateDemoUserFlags(old[user.id] ?? emptyDemoUserFlags, action) }));
  };
  const report = reports.find(v => v.id === selectedReport);
  const open = (destination: AdminMorePage, id?: string) => { if (destination === 'admin-user-detail' && id) setSelectedUser(id); if (destination === 'admin-report-detail' && id) setSelectedReport(id); navigate(destination); };
  const shell = (body: React.ReactNode) => <SafeAreaView style={s.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>{body}</ScrollView>{['admin-users', 'admin-reports', 'admin-settings'].includes(page) && nav}</SafeAreaView>;
  const notice = <Text style={s.note}>Dữ liệu và thao tác minh họa trong phiên; chưa kết nối backend.</Text>;
  const nav = <View style={s.nav}><Pressable onPress={() => navigate('admin-dashboard')}><Text style={s.link}>Tổng quan</Text></Pressable><Pressable onPress={() => navigate('admin-companies')}><Text style={s.link}>Duyệt</Text></Pressable><Pressable onPress={() => navigate('admin-users')}><Text style={s.link}>Người dùng</Text></Pressable><Pressable onPress={() => navigate('admin-reports')}><Text style={s.link}>Báo cáo</Text></Pressable><Pressable onPress={() => navigate('admin-settings')}><Text style={s.link}>Cài đặt</Text></Pressable></View>;
  if (page === 'admin-users') {
    const list = users.filter(v => `${v.name} ${v.role}`.toLowerCase().includes(search.toLowerCase()) && (filter === 'Tất cả' || v.role === filter));
    return shell(<><Header title="Người dùng" back={() => navigate('admin-dashboard')} />
      <View style={s.row}><Text style={[s.heading,s.flex]}>Quản lý người dùng</Text><Text style={u.count}>{users.length} mẫu</Text></View>
      <TextInput accessibilityLabel="Tìm người dùng" style={u.search} value={search} onChangeText={setSearch} placeholder="Tìm theo tên hoặc vai trò..." />
      <View style={u.filters}>{['Tất cả', 'Sinh viên', 'Nhà tuyển dụng'].map(v => <Pressable accessibilityRole="button" accessibilityState={{selected:v===filter}} key={v} onPress={() => setFilter(v)} style={[u.filter, v === filter && s.active]}><Text style={v === filter ? s.activeText : s.body}>{v}</Text></Pressable>)}</View>
      {list.map(v => <Card key={v.id}><View style={u.userRow}><Text style={s.avatar}>{v.name[0]}</Text><View style={s.flex}><Text style={s.cardTitle}>{v.name}</Text><Text style={s.muted}>{v.school}</Text></View></View><View style={u.userTags}><Text style={s.badge}>{v.role}</Text><Text style={u.demoBadge}>Dữ liệu mẫu</Text>{userFlags[v.id]?.suspended && <Text style={s.badge}>Tạm khóa demo</Text>}{userFlags[v.id]?.tagged && <Text style={s.badge}>Có nhãn demo</Text>}</View><Button title="Xem chi tiết →" onPress={() => open('admin-user-detail', v.id)} /></Card>)}
      {list.length === 0 && <Card><Text style={s.body}>Không có kết quả phù hợp.</Text></Card>}<Text style={u.listFooter}>Hiển thị {list.length} trong {users.length} hồ sơ mẫu</Text>{notice}</>);
  }
  if (page === 'admin-user-detail') return shell(<><Header title="Chi tiết người dùng" back={() => navigate('admin-users')} />
    {user ? <>
      <View style={s.row}><Text style={d.meta}>MÃ FRAME: AD-12</Text><Text style={d.metaGreen}>● Dữ liệu minh họa SDG 8</Text></View>
      <Card>
        <View style={d.profileRow}><Text style={d.profileAvatar}>{user.name.charAt(0)}</Text><View style={s.flex}>
          <Text style={d.profileName}>{user.name}</Text><Text style={s.badge}>{user.role}</Text><Text style={s.muted}>ID mẫu: {user.id.toUpperCase()}</Text>
        </View></View>
        <View style={d.inset}><View style={s.row}><Text style={s.body}>Email</Text><Text style={s.muted}>Chưa có dữ liệu</Text></View><View style={s.row}><Text style={s.body}>Số điện thoại</Text><Text style={s.muted}>Chưa có dữ liệu</Text></View></View>
      </Card>
      <Card><Text style={d.sectionTitle}>Học vấn & Đào tạo</Text><Text style={d.label}>CƠ SỞ GIÁO DỤC</Text><Text style={s.cardTitle}>{user.school}</Text><View style={d.inset}><Text style={s.muted}>Thông tin học vấn là dữ liệu mẫu.</Text></View></Card>
      <Card><Text style={d.sectionTitle}>Năng lực & Mục tiêu SDG 8</Text><View style={d.blueInset}><Text style={d.label}>ĐỊNH HƯỚNG NGHỀ NGHIỆP</Text><Text style={s.body}>Chưa có dữ liệu năng lực được xác minh.</Text></View><View style={d.inset}><Text style={s.body}>Chuẩn Việc làm bền vững</Text><Text style={s.muted}>Thông tin minh họa, chưa được đánh giá.</Text></View></Card>
      <Card><Text style={d.sectionTitle}>Ứng tuyển gần đây</Text><View style={d.inset}><Text style={s.body}>Chưa kết nối hồ sơ ứng tuyển.</Text></View></Card>
      <Card><Text style={d.sectionTitle}>Thao tác Quản trị viên • demo</Text><Text style={s.muted}>Chỉ thay đổi nhãn trong phiên; không phân quyền, gửi cảnh báo hay khóa tài khoản thật.</Text><Text style={s.body}>Nhãn: {flags.tagged ? 'Đã gắn' : 'Chưa gắn'} • Cảnh báo demo: {flags.warnings}</Text><View style={d.actionRow}><View style={s.flex}><Button title={flags.tagged ? 'Bỏ nhãn demo' : 'Gắn nhãn demo'} onPress={() => updateUser('toggle-tag')} secondary /></View><View style={s.flex}><Button title="Ghi cảnh báo demo" onPress={() => updateUser('add-warning')} secondary /></View></View><Pressable accessibilityRole="button" style={d.dangerButton} onPress={() => updateUser('toggle-suspension')}><Text style={d.dangerText}>{flags.suspended ? 'Bỏ tạm khóa demo' : 'Tạm khóa demo'}</Text></Pressable></Card>
    </> : <Card><Text style={s.body}>Không tìm thấy người dùng.</Text></Card>}{notice}</>);
  if (page === 'admin-reports') {
    const reportStatus = (id: string) => !reportStates[id] ? 'Chưa xử lý' : reportStates[id] === 'Đánh dấu đang xử lý' ? 'Đang xử lý' : 'Đã xử lý demo';
    const list = reports.filter(v => `${v.title} ${v.category}`.toLowerCase().includes(search.toLowerCase()) && (reportFilter === 'Tất cả' || reportStatus(v.id) === reportFilter));
    return shell(<><Header title="Báo cáo" back={() => navigate('admin-dashboard')} />
      <View style={s.row}><Text style={[s.heading,s.flex]}>Báo cáo vi phạm</Text><Text style={u.count}>{list.length} mẫu</Text></View>
      <Text style={s.body}>Kiểm duyệt nội dung theo tiêu chuẩn việc làm bền vững.</Text>
      <TextInput accessibilityLabel="Tìm báo cáo" style={u.search} value={search} onChangeText={setSearch} placeholder="Tìm báo cáo, đối tượng..." />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={u.filters}>{['Tất cả', 'Chưa xử lý', 'Đang xử lý', 'Đã xử lý demo'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{selected:reportFilter===value}} onPress={() => setReportFilter(value)} style={[u.filter,reportFilter===value&&s.active]}><Text style={reportFilter===value?s.activeText:s.body}>{value}</Text></Pressable>)}</ScrollView>
      <View style={u.reportInfo}><Text style={s.cardTitle}>TIÊU CHUẨN MINH BẠCH</Text><Text style={s.body}>Danh sách và trạng thái chỉ tồn tại trong phiên demo.</Text></View>
      {list.map(v => <View key={v.id} style={[u.reportCard, v.priority==='Khẩn cấp'&&u.reportUrgent]}><View style={u.reportTop}><Text style={s.muted}>#{v.id.toUpperCase()}</Text><Text style={v.priority==='Khẩn cấp'?u.urgentBadge:s.badge}>{v.priority}</Text><Text style={s.muted}>{reportStatus(v.id)}</Text></View><Text style={s.cardTitle}>{v.title}</Text><Text style={s.body}>{v.category}</Text><View style={d.inset}><Text style={s.muted}>Báo cáo minh họa • Chưa có nội dung bằng chứng</Text></View><View style={u.reportFooter}><Text style={[s.muted,s.flex]}>Dữ liệu mẫu</Text><Pressable accessibilityRole="button" onPress={() => open('admin-report-detail', v.id)} style={u.reportAction}><Text style={s.buttonText}>Xem báo cáo →</Text></Pressable></View></View>)}
      {list.length===0&&<Card><Text style={s.body}>Không có kết quả phù hợp.</Text></Card>}{notice}</>);
  }
  if (page === 'admin-report-detail') return shell(<><Header title="Chi tiết báo cáo" back={() => navigate('admin-reports')} />
    {report ? <>
      <View style={s.row}><Text style={s.cardTitle}>Mã tra cứu: <Text style={s.link}>#{report.id.toUpperCase()}</Text></Text><Text style={d.metaGreen}>Dữ liệu SDG 8 mẫu</Text></View>
      <Card><View style={d.actionRow}><Text style={report.priority === 'Khẩn cấp' ? u.urgentBadge : s.badge}>{report.priority}</Text><Text style={s.pill}>{reportStates[report.id] || 'Chưa xử lý'}</Text></View><Text style={s.muted}>Báo cáo minh họa trong phiên</Text></Card>
      <Card><View style={s.row}><Text style={d.sectionTitle}>Đối tượng bị báo cáo</Text><Text style={s.badge}>Báo cáo mẫu</Text></View><View style={d.blueInset}><Text style={s.cardTitle}>{report.title}</Text><Text style={s.body}>{report.category}</Text></View></Card>
      <Card><Text style={d.sectionTitle}>Nội dung khiếu nại & Bằng chứng</Text><Text style={d.label}>DANH MỤC VI PHẠM</Text><View style={d.inset}><Text style={s.body}>{report.category}</Text></View><Text style={d.label}>MÔ TẢ TỪ NGƯỜI BÁO CÁO</Text><View style={d.inset}><Text style={s.body}>Đây là nội dung minh họa; không có bằng chứng thực tế được tải lên.</Text></View><Text style={s.muted}>BẰNG CHỨNG GỬI KÈM: Chưa có tệp</Text></Card>
      <Card><View style={s.row}><Text style={d.sectionTitle}>Ghi chú điều tra nội bộ</Text><Text style={s.muted}>Trong phiên demo</Text></View><TextInput accessibilityLabel="Ghi chú điều tra" style={[s.input, s.multiline]} value={reportNote} onChangeText={setReportNote} multiline placeholder="Nhập ghi chú xử lý..." maxLength={500} /><Text style={d.counter}>{reportNote.length}/500</Text></Card>
      <Card><Text style={d.sectionTitle}>Tùy chọn xử lý</Text>{['Đánh dấu đang xử lý', 'Gửi cảnh báo tới nhà tuyển dụng', 'Ẩn nội dung vi phạm', 'Đóng báo cáo'].map(v => <Pressable accessibilityRole="radio" accessibilityState={{checked:reportAction === v}} key={v} style={[d.choice,reportAction === v && d.selectedChoice]} onPress={() => setReportAction(v)}><Text style={s.body}>{reportAction === v ? '◉' : '○'}  {v}</Text></Pressable>)}</Card>
      <Button title="Lưu kết quả demo" onPress={() => { setReportStates(old => ({ ...old, [report.id]: reportAction })); Alert.alert('Đã lưu trong phiên', 'Không gửi cảnh báo hay thay đổi nội dung thật.'); navigate('admin-reports'); }} />
    </> : <Card><Text style={s.body}>Không tìm thấy báo cáo.</Text></Card>}{notice}</>);
  if (page === 'admin-skills') {
    const groups = [{ name: 'Lập trình & Phát triển', desc: 'NodeJS, React, Python, Java, Docker', icon: require('./assets/figma-icons/admin-skill-code.svg') }, { name: 'Cơ sở dữ liệu & Phân tích', desc: 'PostgreSQL, MongoDB, SQL Server', icon: require('./assets/figma-icons/admin-skill-database.svg') }, { name: 'Thiết kế UI/UX & Đồ họa', desc: 'Figma, Adobe XD, User Research', icon: require('./assets/figma-icons/admin-skill-design.svg') }, { name: 'Kỹ năng mềm & Giao tiếp', desc: 'Làm việc nhóm, thuyết trình', icon: require('./assets/figma-icons/admin-skill-people.svg') }].filter(v => `${v.name} ${v.desc}`.toLowerCase().includes(search.toLowerCase()));
    return shell(<><Header title="Danh mục kỹ năng" back={() => navigate('admin-settings')} />
      <View style={s.row}><View style={s.flex}><Text style={s.heading}>Chuẩn hóa khung năng lực SDG 8</Text><Text style={s.muted}>Danh mục hiển thị minh họa</Text></View><Pressable accessibilityRole="button" style={u.reportAction} onPress={unsupported}><Text style={s.buttonText}>+ Thêm mới</Text></Pressable></View>
      <TextInput accessibilityLabel="Tìm kỹ năng" style={u.search} value={search} onChangeText={setSearch} placeholder="Tìm kỹ năng, nhóm kỹ năng..." />
      <View style={u.skillStats}><View style={u.skillStat}><Text style={u.skillStatIcon}>▦</Text><View style={s.flex}><Text style={s.muted}>Tổng phân nhóm</Text><Text style={u.skillStatValue}>{groups.length} nhóm</Text></View></View><View style={u.skillStat}><Text style={u.skillStatIcon}>◇</Text><View style={s.flex}><Text style={s.muted}>Kỹ năng chuẩn</Text><Text style={u.skillStatValue}>Chưa kết nối</Text></View></View></View>
      <Text style={s.cardTitle}>NHÓM KỸ NĂNG ƯU TIÊN</Text>
      {groups.map(g => <Card key={g.name}><View style={u.userRow}><View style={u.skillIcon}><Image source={g.icon} style={{width:20,height:20}} contentFit="contain" /></View><View style={s.flex}><Text style={s.cardTitle}>{g.name}</Text><Text style={s.muted}>Danh mục demo</Text></View></View><Text style={u.skillDescription}>Tiêu biểu: {g.desc}</Text><View style={s.row}><Text style={u.demoBadge}>Dữ liệu mẫu</Text><Pressable accessibilityRole="button" onPress={unsupported}><Text style={s.link}>Xem chi tiết ›</Text></Pressable></View></Card>)}
      {groups.length===0&&<Card><Text style={s.body}>Không có nhóm kỹ năng phù hợp.</Text></Card>}{notice}</>);
  }
  if (page === 'admin-notifications') {
    const rows = [{ id: 'n1', title: 'Hồ sơ doanh nghiệp mới chờ', target: 'admin-companies' as Target }, { id: 'n2', title: 'Tin tuyển dụng mới cần kiểm tra', target: 'admin-jobs' as Target }, { id: 'n3', title: 'Báo cáo vi phạm cần xem xét', target: 'admin-reports' as Target }];
    const visibleRows = unreadOnly ? rows.filter(v => !read.includes(v.id)) : rows;
    return shell(<><Header title="Trung tâm thông báo" back={() => navigate('admin-dashboard')} />
      <View style={s.row}><Text style={s.cardTitle}>● Hộp thư quản trị</Text><Pressable accessibilityRole="button" onPress={() => setRead(rows.map(v => v.id))}><Text style={s.link}>Đánh dấu tất cả đã đọc</Text></Pressable></View>
      <View style={u.filters}><Pressable onPress={()=>setUnreadOnly(false)} style={[u.filter,!unreadOnly&&s.active]}><Text style={!unreadOnly?s.activeText:s.body}>Tất cả ({rows.length})</Text></Pressable><Pressable onPress={()=>setUnreadOnly(true)} style={[u.filter,unreadOnly&&s.active]}><Text style={unreadOnly?s.activeText:s.body}>Chưa đọc ({rows.length-read.length})</Text></Pressable></View>
      <Text style={s.caption}>THÔNG BÁO MINH HỌA</Text>
      {visibleRows.map((v, index) => <View key={v.id} style={[u.notificationCard,!read.includes(v.id)&&u.notificationUnread]}><View style={u.noticeLayout}><View style={u.noticeIcon}><Text style={u.noticeIconText}>{['▦','▣','!'][index]}</Text></View><View style={[s.flex,{gap:6}]}><View style={s.row}><Text style={[s.cardTitle,s.flex]}>{v.title}</Text><Text style={s.link}>{read.includes(v.id) ? '○' : '●'}</Text></View><Text style={s.body}>Nội dung thông báo mẫu, chưa được đồng bộ từ hệ thống.</Text><View style={u.reportFooter}><Text style={[s.muted,s.flex]}>{read.includes(v.id)?'Đã xem':'Chưa xem'}</Text><Pressable accessibilityRole="button" onPress={() => { setRead(old => old.includes(v.id) ? old : [...old, v.id]); navigate(v.target); }} style={u.reportAction}><Text style={s.buttonText}>Xem danh sách</Text></Pressable></View></View></View></View>)}
      {visibleRows.length===0&&<Card><Text style={s.body}>Không có thông báo phù hợp.</Text></Card>}{notice}</>);
  }
  if (page === 'admin-settings') {
    const settingRow = (title: string, description: string) => <View key={title} style={d.settingRow}><View style={s.flex}><Text style={s.cardTitle}>{title}</Text><Text style={s.body}>{description}</Text></View><Switch accessibilityLabel={`${title} (demo)`} value={settings.includes(title)} onValueChange={() => setSettings(old => old.includes(title) ? old.filter(x => x !== title) : [...old, title])} trackColor={{false:'#c6cbd2',true:'#0051d5'}} /></View>;
    const settingLink = (title: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress} style={d.settingRow}><Text style={[s.cardTitle,s.flex]}>{title}</Text><Text style={s.muted}>›</Text></Pressable>;
    return shell(<><Header title="Cài đặt" back={() => navigate('admin-dashboard')} />
      <Card><View style={d.profileRow}><Text style={d.settingsAvatar}>A</Text><View style={s.flex}><Text style={d.profileName}>Quản trị viên demo</Text><Text style={s.badge}>Tài khoản minh họa</Text><Text style={s.muted}>Chưa có tài khoản được xác thực</Text></View></View></Card>
      <View style={d.sdgBanner}><Text style={d.sdgTitle}>Mục tiêu SDG 8: Việc làm bền vững</Text><Text style={d.sdgBody}>Cấu hình hiển thị minh họa trong phiên.</Text></View>
      <Text style={d.settingsLabel}>CẤU HÌNH KIỂM DUYỆT & SDG 8</Text>
      <Card>{settingRow('Tự động quét từ khóa', 'Minh họa bộ lọc nội dung tuyển dụng.')}{settingRow('Đối soát mã số thuế', 'Minh họa đối soát thông tin doanh nghiệp.')}</Card>
      <Text style={d.settingsLabel}>THÔNG BÁO & BẢO MẬT</Text><Card>{settingRow('Thông báo hồ sơ ưu tiên', 'Thiết lập minh họa, không gửi thông báo thực tế.')}{settingLink('Thông báo quản trị', () => navigate('admin-notifications'))}</Card>
      <Text style={d.settingsLabel}>DANH MỤC & GIAO DIỆN</Text><Card>{settingLink('Danh mục kỹ năng', () => navigate('admin-skills'))}{settingLink('Mẫu dữ liệu rỗng', () => navigate('admin-empty'))}{settingLink('Mẫu lỗi', () => navigate('admin-error'))}{settingLink('Mẫu thành công', () => navigate('admin-success'))}</Card>
      <Button title="Thoát khu vực demo" onPress={() => navigate('admin-login')} secondary />{notice}</>);
  }
  if (page === 'admin-empty') return shell(<>
    <View style={t.metaRow}><Text style={t.metaBadge}>Template AD-18</Text><Text style={t.metaText}>Thư viện giao diện chuẩn</Text><Text style={t.metaBadge}>SDG 8 Governance</Text></View>
    <View style={t.stateCard}>
      <View style={t.emptyArt}><Image source={require('./assets/figma-icons/admin-empty-illustration.svg')} style={{ width: 96, height: 96 }} contentFit="contain" /></View>
      <Text style={t.statePill}>Hệ thống quản trị mục rỗng</Text>
      <Text style={t.stateHeading}>Chưa có dữ liệu</Text>
      <Text style={t.stateBody}>Hiện chưa có mục nào để hiển thị. Vui lòng quay lại sau hoặc điều chỉnh bộ lọc tìm kiếm của bạn.</Text>
      <View style={t.actions}><Button title="Làm mới" onPress={() => Alert.alert('Dữ liệu mẫu', 'Chưa có nguồn dữ liệu được kết nối.')} /><Pressable accessibilityRole="button" onPress={() => navigate('admin-dashboard')} style={t.textAction}><Text style={s.link}>Quay lại trang tổng quan</Text></Pressable></View>
      <View style={t.infoBox}><Text style={t.infoText}>Ghi chú triển khai: Mẫu giao diện tái sử dụng cho danh sách tìm kiếm trống, hộp thông báo rỗng và bộ lọc không có kết quả.</Text></View>
    </View>
    <View style={t.footerBox}><Text style={s.cardTitle}>Tình trạng mẫu tương thích (SDG 8 & System UX)</Text><Text style={s.body}>Mẫu minh họa với vùng chạm và bố cục thích ứng.</Text></View>
  </>);
  if (page === 'admin-error') return shell(<>
    <View style={t.metaRow}><Text style={t.metaBadge}>● HỆ THỐNG CAREERMATCH</Text><Text style={t.metaText}>Mẫu giao diện SDG 8</Text></View>
    <View style={t.errorBody}>
      <View style={t.errorOuter}><View style={t.errorInner}><Image source={require('./assets/figma-icons/admin-error.svg')} style={{ width: 36, height: 30 }} contentFit="contain" /></View></View>
      <Text style={t.errorHeading}>Đã xảy ra lỗi</Text>
      <Text style={t.stateBody}>Màn hình lỗi minh họa; không phản ánh trạng thái mạng thực tế.</Text>
      <Text style={t.errorCode}>MÃ LỖI: DEMO-001</Text>
    </View>
    <View style={t.errorActions}><Button title="Thử lại" onPress={() => Alert.alert('Mẫu giao diện', 'Không có yêu cầu mạng để thử lại.')} /><Button title="← Quay lại" onPress={() => navigate('admin-dashboard')} secondary /></View>
  </>);
  return shell(<>
    <View style={t.successCard}>
      <View style={t.successIcon}><Image source={require('./assets/figma-icons/admin-success.svg')} style={{ width: 35, height: 26 }} contentFit="contain" /></View>
      <Text style={t.successPill}>● SDG 8 • Decent Work AI</Text>
      <Text style={t.errorHeading}>Thao tác thành công</Text>
      <Text style={t.stateBody}>Đây là màn hình mẫu; không có dữ liệu được đồng bộ.</Text>
      <View style={t.summaryBox}><View style={s.row}><Text style={s.body}>Trạng thái</Text><Text style={t.successPill}>Minh họa trong phiên</Text></View></View>
      <View style={t.securityBox}><Text style={s.cardTitle}>Thông tin giao diện mẫu</Text><Text style={s.body}>Chưa kết nối nguồn dữ liệu quản trị.</Text></View>
      <View style={t.fullWidth}><Button title="Tiếp tục →" onPress={() => navigate('admin-dashboard')} /><Pressable accessibilityRole="button" onPress={() => navigate('admin-dashboard')} style={t.textAction}><Text style={s.link}>Về trang tổng quan</Text></Pressable></View>
    </View>
    <Text style={t.stateBody}>CareerMatch AI • Đồng hành cùng chuẩn việc làm bền vững</Text>
    {notice}
  </>);
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#f5f6fa' }, flex: { flex: 1 }, content: { padding: 16, gap: 12, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', gap: 8 }, back: { color: '#002549', fontSize: 30 }, brand: { color: 'white', backgroundColor: '#0051d5', padding: 7, overflow: 'hidden', borderRadius: 6, fontWeight: '700' }, headerTitle: { color: '#172331', fontSize: 16, fontWeight: '700' }, icon: { color: '#002549', fontSize: 20 }, caption: { color: '#546273', fontSize: 10 }, heading: { color: '#002549', fontSize: 21, fontWeight: '800' }, card: { backgroundColor: 'white', borderRadius: 12, padding: 16, gap: 10 }, cardTitle: { color: '#002549', fontSize: 15, fontWeight: '700' }, body: { color: '#434c58', fontSize: 13, lineHeight: 19 }, muted: { color: '#69727d', fontSize: 11, lineHeight: 16 }, note: { color: '#69727d', fontSize: 11, lineHeight: 16 }, row: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' }, input: { backgroundColor: '#edf0f3', borderRadius: 8, minHeight: 46, paddingHorizontal: 12, color: '#172536', fontSize: 13 }, multiline: { minHeight: 100, paddingTop: 10, textAlignVertical: 'top' }, button: { minHeight: 46, borderRadius: 8, backgroundColor: '#0051d5', alignItems: 'center', justifyContent: 'center', padding: 10 }, buttonText: { color: 'white', fontSize: 13, fontWeight: '700', textAlign: 'center' }, secondary: { backgroundColor: '#e9edf1' }, secondaryText: { color: '#263649' }, link: { color: '#0051d5', fontSize: 11, fontWeight: '700' }, nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, minHeight: 60, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e9edf2' }, pill: { backgroundColor: '#edf0f3', paddingVertical: 7, paddingHorizontal: 10, borderRadius: 20, overflow: 'hidden', fontSize: 11 }, active: { backgroundColor: '#0051d5' }, activeText: { color: 'white', fontSize: 12 }, badge: { color: '#003c95', backgroundColor: '#e4ebff', padding: 7, overflow: 'hidden', borderRadius: 12, fontSize: 11, alignSelf: 'flex-start' }, avatar: { backgroundColor: '#dbe4ff', color: '#002549', overflow: 'hidden', padding: 14, borderRadius: 30, fontWeight: '700' }, reason: { backgroundColor: '#f0f2f4', borderRadius: 8, padding: 12 }, green: { backgroundColor: '#dff7e8', borderRadius: 10, padding: 16, gap: 6 }, center: { alignItems: 'center', gap: 14, paddingVertical: 24 }, bigIcon: { backgroundColor: '#dbe8ff', color: '#0051d5', fontSize: 38, overflow: 'hidden', borderRadius: 60, padding: 25 } });
const d = StyleSheet.create({
  meta: { color: '#596273', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  metaGreen: { color: '#00522c', backgroundColor: '#d8f7e4', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 5, fontSize: 10, fontWeight: '700' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  profileAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#d4e3ff', color: '#0051d5', textAlign: 'center', textAlignVertical: 'center', fontSize: 25, fontWeight: '700', overflow: 'hidden' },
  settingsAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#d4e3ff', color: '#0051d5', textAlign: 'center', textAlignVertical: 'center', fontSize: 21, fontWeight: '700', overflow: 'hidden' },
  profileName: { color: '#002549', fontSize: 18, fontWeight: '700' },
  sectionTitle: { color: '#002549', fontSize: 16, fontWeight: '700' },
  label: { color: '#69727d', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  inset: { backgroundColor: '#f2f4f6', borderRadius: 10, padding: 12, gap: 8 },
  blueInset: { backgroundColor: '#e7f0ff', borderRadius: 10, padding: 12, gap: 6 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dangerButton: { minHeight: 44, borderRadius: 8, borderWidth: 1, borderColor: '#ba1a1a', alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: '#ba1a1a', fontSize: 13, fontWeight: '700' },
  choice: { backgroundColor: '#f2f4f6', borderRadius: 8, padding: 12 },
  selectedChoice: { backgroundColor: '#e7f0ff', borderWidth: 1, borderColor: '#0051d5' },
  counter: { color: '#69727d', fontSize: 10, textAlign: 'right' },
  settingRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e9edf2' },
  settingsLabel: { color: '#596273', fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginTop: 6 },
  sdgBanner: { backgroundColor: '#e7f0ff', borderRadius: 12, padding: 16, gap: 6 },
  sdgTitle: { color: '#002549', fontSize: 16, fontWeight: '700' },
  sdgBody: { color: '#434c58', fontSize: 12, lineHeight: 18 },
});
const u = StyleSheet.create({
  skillStats: { flexDirection: 'row', gap: 8 },
  skillStat: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  skillStatIcon: { width: 40, height: 40, overflow: 'hidden', borderRadius: 8, backgroundColor: '#dbe1ff', color: '#003ca3', textAlign: 'center', lineHeight: 40, fontSize: 20 },
  skillStatValue: { color: '#191c1e', fontSize: 15, fontWeight: '700' },
  noticeLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  noticeIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#d9e7ff', alignItems: 'center', justifyContent: 'center' },
  noticeIconText: { color: '#003ca3', fontSize: 20, fontWeight: '700' },
  count: { backgroundColor: '#d4e3ff', color: '#0051d5', fontSize: 11, fontWeight: '700', overflow: 'hidden', borderRadius: 16, paddingHorizontal: 8, paddingVertical: 4 },
  search: { minHeight: 48, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 14, color: '#191c1e', fontFamily: 'RobotoFlex', fontSize: 14 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { backgroundColor: '#fff', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 12 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  userTags: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  demoBadge: { color: '#00522c', backgroundColor: '#d8f7e4', paddingHorizontal: 8, paddingVertical: 5, overflow: 'hidden', borderRadius: 12, fontSize: 11 },
  listFooter: { color: '#69727d', fontSize: 11, textAlign: 'center', marginVertical: 12 },
  reportInfo: { backgroundColor: '#e9f2ec', borderRadius: 10, padding: 12, gap: 4 },
  reportCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10, borderLeftWidth: 4, borderLeftColor: '#d4e3ff' },
  reportUrgent: { borderLeftColor: '#ba1a1a' },
  reportTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  urgentBadge: { backgroundColor: '#ffdad6', color: '#ba1a1a', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11 },
  reportFooter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reportAction: { backgroundColor: '#0051d5', borderRadius: 8, paddingHorizontal: 12, minHeight: 42, justifyContent: 'center' },
  skillSummary: { backgroundColor: '#fff', borderRadius: 10, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  skillIcon: { width: 42, height: 42, borderRadius: 10, backgroundColor: '#d4e3ff', alignItems: 'center', justifyContent: 'center' },
  skillDescription: { backgroundColor: '#f2f4f6', borderRadius: 8, overflow: 'hidden', padding: 10, color: '#43474f', fontSize: 12, lineHeight: 18 },
  notificationCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10 },
  notificationUnread: { backgroundColor: '#eaf1ff' },
});
const t = StyleSheet.create({
  metaRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metaBadge: { color: '#24364e', backgroundColor: '#e7e9ed', borderRadius: 20, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 6, fontSize: 10, fontWeight: '700', flexShrink: 1 },
  metaText: { color: '#596273', fontSize: 11, flexShrink: 1 },
  stateCard: { backgroundColor: '#fff', borderRadius: 14, alignItems: 'center', padding: 19, paddingTop: 24, gap: 10 },
  emptyArt: { width: 144, height: 144, borderRadius: 72, backgroundColor: '#e5edfa', borderWidth: 8, borderColor: '#f2f4f6', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statePill: { backgroundColor: '#eceef0', color: '#456689', borderRadius: 20, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4, fontSize: 12 },
  stateHeading: { color: '#001c39', fontSize: 20, fontWeight: '700', lineHeight: 26 },
  stateBody: { color: '#434654', fontSize: 14, lineHeight: 21, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 4, marginTop: 20 },
  textAction: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  infoBox: { alignSelf: 'stretch', backgroundColor: '#f2f4f6', borderRadius: 8, padding: 12, marginTop: 15 },
  infoText: { color: '#586578', fontSize: 11, lineHeight: 15, fontWeight: '600' },
  footerBox: { backgroundColor: '#e7e8ec', borderRadius: 12, padding: 16, gap: 6 },
  errorBody: { alignItems: 'center', gap: 14, minHeight: 310, justifyContent: 'center' },
  errorOuter: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#ffdad6', alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: '#fff0ef' },
  errorInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  errorHeading: { color: '#191c1e', fontSize: 24, lineHeight: 32, fontWeight: '700', textAlign: 'center' },
  errorCode: { color: '#434654', backgroundColor: '#eceef0', borderRadius: 8, overflow: 'hidden', padding: 8, fontSize: 11, fontWeight: '700' },
  errorActions: { gap: 8, marginTop: 40 },
  successCard: { backgroundColor: '#fff', borderColor: '#e8eaee', borderWidth: 1, borderRadius: 24, padding: 24, gap: 16, alignItems: 'center' },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#96f7b5', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  successPill: { backgroundColor: '#abf3bf', color: '#004f2a', overflow: 'hidden', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, fontSize: 11, fontWeight: '700' },
  summaryBox: { backgroundColor: '#f2f4f6', borderRadius: 16, padding: 16, alignSelf: 'stretch', marginTop: 8 },
  securityBox: { backgroundColor: '#edf4ff', borderColor: '#d4e3ff', borderWidth: 1, borderRadius: 16, padding: 16, alignSelf: 'stretch', gap: 4 },
  fullWidth: { alignSelf: 'stretch', gap: 4 },
});
