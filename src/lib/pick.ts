import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/** Opens the camera, or the photo library, and returns a small photo that is cheap to store. */
export async function pickPhoto(camera: boolean): Promise<string | null> {
  if (camera && Platform.OS !== 'web' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error('Allow the camera in your phone settings to take a photo');
  const options = { mediaTypes: ['images' as const], quality: 0.5 };
  const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const { uri } = result.assets[0];
  if (Platform.OS !== 'web') return uri;
  const img = new window.Image();
  await new Promise((done, bad) => { img.onload = done; img.onerror = () => bad(new Error('That file is not a photo')); img.src = uri; });
  const scale = Math.min(1, 480 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}
