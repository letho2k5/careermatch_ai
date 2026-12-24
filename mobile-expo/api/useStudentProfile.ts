import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { api, ApiError } from './client';
import { session } from './runtime';
import { createStudentProfileApi, profileToDraft, saveSkillSelection, type ProfileChanges, type StudentProfile } from './studentProfile';

const profiles = createStudentProfileApi(api);

export function useStudentProfile(
  setValues: Dispatch<SetStateAction<Record<string, string>>>,
  setSkills: Dispatch<SetStateAction<string[]>>,
  skillsEdited: MutableRefObject<boolean>,
) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const profileMissing = useRef(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      let auth = session.current();
      if (!auth || auth.user.role !== 'STUDENT') return;
      let profile;
      try {
        profile = await profiles.get(auth.accessToken);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        auth = await session.restore();
        if (!auth) throw error;
        profile = await profiles.get(auth.accessToken);
      }
      if (!active) return;
      profileMissing.current = false;
      setProfile(profile);
      const draft = profileToDraft(profile, auth.user.email);
      setValues(old => ({ ...old, ...draft.values }));
      if (!skillsEdited.current) setSkills(draft.skills);
    };
    load().catch(error => {
      if (!active) return;
      if (error instanceof ApiError && error.status === 404) {
        profileMissing.current = true;
        Alert.alert('Chưa có hồ sơ', 'Tài khoản này chưa có hồ sơ sinh viên trên Web.');
      } else {
        Alert.alert('Không thể tải hồ sơ', 'Kiểm tra kết nối hoặc đăng nhập lại. Thông tin đang nhập vẫn được giữ trong phiên.');
      }
    });
    return () => { active = false; };
  }, [setSkills, setValues, skillsEdited]);

  const withToken = useCallback(async <T,>(operation: (token: string) => Promise<T>) => {
    let auth = session.current();
    if (!auth || auth.user.role !== 'STUDENT') throw new Error('Đăng nhập bằng tài khoản sinh viên để lưu hồ sơ.');
    try { return await operation(auth.accessToken); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      auth = await session.restore();
      if (!auth || auth.user.role !== 'STUDENT') throw error;
      return operation(auth.accessToken);
    }
  }, []);

  const saveProfile = useCallback(async (changes: ProfileChanges) => {
    const fullName = changes.fullName?.trim();
    const result = await withToken(token => {
      if (profile) return profiles.update(token, profile.version, changes);
      if (profileMissing.current && fullName) return profiles.create(token, { ...changes, fullName });
      throw new Error('Chưa tải được hồ sơ mới nhất. Hãy thử tải lại trước khi lưu.');
    });
    profileMissing.current = false;
    setProfile(result);
    return result;
  }, [profile, withToken]);

  const saveSkills = useCallback(async (names: string[]) => {
    if (!profile) throw new Error('Chưa tải được hồ sơ mới nhất. Hãy thử tải lại trước khi lưu.');
    const result = await saveSkillSelection(names, profile, profiles.catalog, changedSources =>
      new Promise<boolean>(resolve => {
        Alert.alert(
          'Xác nhận thay đổi nguồn kỹ năng',
          `Web sẽ chuyển nguồn của các kỹ năng đang giữ sau đây thành tự khai báo: ${changedSources.map(item => item.name).join(', ')}. Tiếp tục lưu?`,
          [{ text: 'Hủy', style: 'cancel', onPress: () => resolve(false) }, { text: 'Tiếp tục', onPress: () => resolve(true) }],
          { cancelable: true, onDismiss: () => resolve(false) },
        );
      }),
    (version, skills) => withToken(token => profiles.replaceSkills(token, version, skills)));
    setProfile(result);
    setSkills(result.skills.map(item => item.name));
    return result;
  }, [profile, setSkills, withToken]);

  return { profile, saveProfile, saveSkills };
}
