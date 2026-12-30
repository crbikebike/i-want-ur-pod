import { View } from 'react-native';
import { Btn, H, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function NotFound() {
  return (
    <View role="main" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      <H size={28}>That page isn’t here</H>
      <T color={C.dim}>The link may be old or mistyped.</T>
      <Btn label="Find a show" href="/" />
    </View>
  );
}
