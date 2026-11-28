import type { StyleProp, TextStyle } from 'react-native';

import { AppText } from '@/components/AppText';

type LoadStatusProps = {
  /** A read, from `useRows` or `useAllRows`. */
  load: { status: 'pending' | 'error' | 'success'; error: Error | null };
  /** What is being read, to finish "Could not load …". */
  what: string;
  style?: StyleProp<TextStyle>;
};

/** "Loading…" in place of rows not yet read, or why the read failed. Nothing once they are in. */
export function LoadStatus({ load, what, style }: LoadStatusProps) {
  if (load.error) {
    return (
      <AppText tone="negative" style={style}>
        Could not load {what}: {load.error.message}
      </AppText>
    );
  }
  if (load.status === 'pending') {
    return (
      <AppText tone="muted" style={style}>
        Loading…
      </AppText>
    );
  }
  return null;
}
