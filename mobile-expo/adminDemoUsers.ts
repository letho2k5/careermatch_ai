export type DemoUserFlags = { tagged: boolean; suspended: boolean; warnings: number };
export type DemoUserAction = 'toggle-tag' | 'toggle-suspension' | 'add-warning';
export const emptyDemoUserFlags: DemoUserFlags = { tagged: false, suspended: false, warnings: 0 };

/** UI-only markers. This does not modify an account or send a warning. */
export function updateDemoUserFlags(current: DemoUserFlags, action: DemoUserAction): DemoUserFlags {
  switch (action) {
    case 'toggle-tag': return { ...current, tagged: !current.tagged };
    case 'toggle-suspension': return { ...current, suspended: !current.suspended };
    case 'add-warning': return { ...current, warnings: current.warnings + 1 };
  }
}
