import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { api, ApiError } from './client';
import { session } from './runtime';
import { createStudentProfileApi, profileToDraft, selectedProfileSkill, type ProfileChanges, type StudentProfile } from './studentProfile';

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
    const currentByName = new Map(profile.skills.map(item => [item.name.trim().toLocaleLowerCase(), item]));
    const resolved = await Promise.all(names.map(async name => {
      const current = currentByName.get(name.trim().toLocaleLowerCase());
      if (current) return selectedProfileSkill(current);
      const catalog = await profiles.catalog(name.trim());
      const match = catalog.find(item => item.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase());
      return match ? { skillId: match.id } : null;
    }));
    const missing = names.filter((_, index) => !resolved[index]);
    if (missing.length) throw new Error(`Không tìm thấy trong danh mục kỹ năng của Web: ${missing.join(', ')}. Các kỹ năng này vẫn còn trong form.`);
    const result = await withToken(token => profiles.replaceSkills(token, profile.version, resolved as { skillId: string; level?: number | null }[]));
    setProfile(result);
    setSkills(result.skills.map(item => item.name));
    return result;
  }, [profile, setSkills, withToken]);

  return { profile, saveProfile, saveSkills };
}
