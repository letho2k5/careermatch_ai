import type { CvAnalysis, CvRecord } from './cvs';

/** Coordinates picker, confirmation and upload without relying on render timing. */
export function createCvActionGate() {
  let active = true;
  let busy = false;
  return {
    begin: () => {
      if (!active || busy) return false;
      busy = true;
      return true;
    },
    release: () => { busy = false; },
    isActive: () => active,
    isBusy: () => busy,
    dispose: () => { active = false; },
  };
}

/** Native dialogs may deliver more than one callback; accept only the first. */
export function createCvConfirmation(onConfirm: (consent: boolean) => void, onCancel: () => void) {
  let answered = false;
  return {
    confirm: (consent: boolean) => {
      if (answered) return;
      answered = true;
      onConfirm(consent);
    },
    cancel: () => {
      if (answered) return;
      answered = true;
      onCancel();
    },
  };
}

type UploadResult = Omit<CvRecord, 'latestAnalysis'>;

/** The caller owns the gate until this operation has settled. */
export async function runCvSubmission(options: {
  selectedCv: CvRecord | null;
  consent: boolean;
  isActive: () => boolean;
  upload: () => Promise<UploadResult>;
  startAnalysis: (id: string) => Promise<CvAnalysis>;
  onUploaded: (cv: CvRecord) => void;
  onStored: () => void;
  onAnalysis: (analysis: CvAnalysis) => void;
}) {
  if (!options.isActive()) return;
  let cv = options.selectedCv;
  if (!cv) {
    const created = await options.upload();
    if (!options.isActive()) return;
    cv = { ...created, latestAnalysis: null };
    options.onUploaded(cv);
  }
  if (!options.consent) {
    options.onStored();
    return;
  }
  const analysis = await options.startAnalysis(cv.id);
  if (options.isActive()) options.onAnalysis(analysis);
}
