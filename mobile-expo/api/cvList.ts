import type { CvList, CvRecord } from './cvs';

export type CvListState = {
  data: CvRecord[];
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  error: string;
};

export const emptyCvList = (): CvListState => ({ data: [], page: 0, pageSize: 20, total: 0, loading: false, error: '' });

/** Manages one mounted CV list and ignores late results after leaving it. */
export function createCvListLoader(fetchPage: (page: number) => Promise<CvList>, publish: (state: CvListState) => void) {
  let state = emptyCvList();
  let active = true;
  let pending = false;
  let failedPage = 1;
  const emit = () => { if (active) publish(state); };
  const load = async (page: number) => {
    if (!active || pending) return;
    pending = true;
    state = { ...state, loading: true, error: '' };
    emit();
    try {
      const result = await fetchPage(page);
      if (!active) return;
      const prior = page === 1 ? [] : state.data;
      const fresh = new Map(result.data.map(item => [item.id, item]));
      const data = [...prior.map(item => fresh.get(item.id) ?? item), ...result.data.filter(item => !prior.some(old => old.id === item.id))];
      state = { data, page: result.page, pageSize: result.pageSize, total: result.total, loading: false, error: '' };
    } catch (error) {
      if (!active) return;
      failedPage = page;
      state = { ...state, loading: false, error: error instanceof Error ? error.message : 'Không thể tải danh sách CV.' };
    } finally {
      pending = false;
      emit();
    }
  };
  return {
    refresh: () => load(1),
    more: () => state.page > 0 && state.page * state.pageSize < state.total ? load(state.page + 1) : Promise.resolve(),
    retry: () => load(failedPage),
    dispose: () => { active = false; },
  };
}
