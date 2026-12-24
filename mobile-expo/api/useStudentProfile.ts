import { useEffect } from 'react';
import { Alert } from 'react-native';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { api, ApiError } from './client';
import { session } from './runtime';
import { createStudentProfileApi, profileToDraft } from './studentProfile';

const profiles = createStudentProfileApi(api);

export function useStudentProfile(
  setValues: Dispatch<SetStateAction<Record<string, string>>>,
  setSkills: Dispatch<SetStateAction<string[]>>,
  skillsEdited: MutableRefObject<boolean>,
) {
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
      const draft = profileToDraft(profile, auth.user.email);
      setValues(old => ({ ...draft.values, ...old }));
      if (!skillsEdited.current) setSkills(draft.skills);
    };
    load().catch(error => {
      if (!active) return;
      if (error instanceof ApiError && error.status === 404) {
        Alert.alert('Chưa có hồ sơ', 'Tài khoản này chưa có hồ sơ sinh viên trên Web.');
      } else {
        Alert.alert('Không thể tải hồ sơ', 'Kiểm tra kết nối hoặc đăng nhập lại. Thông tin đang nhập vẫn được giữ trong phiên.');
      }
    });
    return () => { active = false; };
  }, [setSkills, setValues, skillsEdited]);
}
