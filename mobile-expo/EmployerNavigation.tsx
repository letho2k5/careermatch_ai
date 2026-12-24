import React from 'react';
import { Image } from 'expo-image';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

export type EmployerTab = 'employer-dashboard' | 'employer-jobs' | 'employer-candidates' | 'employer-interviews' | 'employer-company';

export function EmployerHeader({ title, back, profile }: { title: string; back: () => void; profile: () => void }) {
  return <View style={styles.header}>
    <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={back} style={styles.logo}><Text style={styles.logoText}>CM</Text></Pressable>
    <View style={styles.titleBlock}><Text style={styles.eyebrow}>CAREERMATCH RECRUITER</Text><Text numberOfLines={1} style={styles.title}>{title}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel="Thông báo" onPress={() => Alert.alert('Thông báo', 'Thông báo nhà tuyển dụng chưa được kết nối.')} style={styles.headerButton}>
      <Image source={require('./assets/figma-icons/employer-notifications.svg')} style={{ width: 15, height: 18 }} contentFit="contain" />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Hồ sơ doanh nghiệp" onPress={profile} style={styles.account}>
      <Image source={require('./assets/figma-icons/employer-account.svg')} style={{ width: 12, height: 12 }} contentFit="contain" />
    </Pressable>
  </View>;
}

const tabs: { page: EmployerTab; label: string; icon: number; width: number; height: number }[] = [
  { page: 'employer-dashboard', label: 'Tổng quan', icon: require('./assets/figma-icons/employer-nav-overview.svg'), width: 18, height: 18 },
  { page: 'employer-jobs', label: 'Tin tuyển', icon: require('./assets/figma-icons/employer-nav-jobs.svg'), width: 20, height: 19 },
  { page: 'employer-candidates', label: 'Ứng viên', icon: require('./assets/figma-icons/employer-nav-candidates.svg'), width: 22, height: 16 },
  { page: 'employer-interviews', label: 'Phỏng vấn', icon: require('./assets/figma-icons/employer-nav-interviews.svg'), width: 18, height: 20 },
  { page: 'employer-company', label: 'Công ty', icon: require('./assets/figma-icons/employer-nav-company.svg'), width: 20, height: 18 },
];

export default function EmployerNavigation({ current, navigate }: { current: EmployerTab; navigate: (page: EmployerTab) => void }) {
  return <View style={styles.bar} accessibilityRole="tablist">
    {tabs.map(tab => <Pressable key={tab.page} accessibilityRole="tab" accessibilityState={{ selected: current === tab.page }} onPress={() => navigate(tab.page)} style={styles.item}>
      <Image source={tab.icon} style={{ width: tab.width, height: tab.height, tintColor: current === tab.page ? '#0051d5' : '#43474f' }} contentFit="contain" />
      <Text style={[styles.label, current === tab.page && styles.active]}>{tab.label}</Text>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  header: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f7f9fb' },
  logo: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#153b65', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontFamily: 'RobotoFlex', fontSize: 18, fontWeight: '700' },
  titleBlock: { flex: 1 }, eyebrow: { fontFamily: 'RobotoFlex', fontSize: 10, color: '#43474f' },
  title: { color: '#002549', fontFamily: 'RobotoFlex', fontSize: 18, fontWeight: '700', lineHeight: 24 },
  headerButton: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  account: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#002549', alignItems: 'center', justifyContent: 'center' },
  bar: { height: 64, flexDirection: 'row', backgroundColor: '#f7f9fb', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#dfe3e7', alignItems: 'center', justifyContent: 'space-around' },
  item: { minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { color: '#43474f', fontFamily: 'RobotoFlex', fontSize: 11, lineHeight: 14 },
  active: { color: '#0051d5', fontWeight: '700' },
});
