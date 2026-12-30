import { Image, StyleSheet } from 'react-native';
export const Img = ({ src }: { src: string }) => <Image source={{ uri: src }} style={StyleSheet.absoluteFill} />;
