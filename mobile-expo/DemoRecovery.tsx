import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Text from './theme/FigmaText';
import { validRecoveryEmail } from './recoveryValidation';

/** UI-only recovery dialog: no email is sent and no account is modified. */
export default function DemoRecovery({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [checked, setChecked] = useState(false);
  const close = () => { setEmail(''); setAttempted(false); setChecked(false); onClose(); };
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
    <View style={s.overlay}><View style={s.card}>
      <Text style={s.title}>Khôi phục mật khẩu • demo</Text>
      <Text style={s.body}>Nhập email để kiểm tra định dạng. Ứng dụng chưa gửi email hoặc thay đổi mật khẩu.</Text>
      <TextInput accessibilityLabel="Email khôi phục" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={value => { setEmail(value); setChecked(false); }} placeholder="email@example.com" style={s.input} />
      {attempted && !validRecoveryEmail(email) && <Text style={s.error}>Vui lòng nhập email hợp lệ.</Text>}
      {checked && <Text style={s.notice}>Định dạng hợp lệ. Không có email khôi phục nào được gửi trong bản demo.</Text>}
      <Pressable accessibilityRole="button" style={s.primary} onPress={() => { setAttempted(true); setChecked(validRecoveryEmail(email)); }}><Text style={s.primaryText}>Kiểm tra email</Text></Pressable>
      <Pressable accessibilityRole="button" style={s.secondary} onPress={close}><Text style={s.secondaryText}>Đóng</Text></Pressable>
    </View></View>
  </Modal>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000080', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, gap: 12 },
  title: { color: '#002549', fontSize: 18, fontWeight: '700' }, body: { color: '#43474f', fontSize: 13, lineHeight: 19 },
  input: { backgroundColor: '#f2f4f6', borderRadius: 8, minHeight: 48, paddingHorizontal: 12, color: '#191c1e' },
  error: { color: '#ba1a1a', fontSize: 12 }, notice: { color: '#00522c', fontSize: 12, lineHeight: 18 },
  primary: { backgroundColor: '#0051d5', borderRadius: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' }, secondary: { minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#002549', fontWeight: '600' },
});
