import { router } from 'expo-router';
import { Button, Empty, Page } from '@/components/ui';

export default function Missing() {
  return <Page title="Page not found" back="/"><Empty icon="map-marker-question-outline" title="This page does not exist" text="The link may be old or mistyped."><Button label="Go to the start" onPress={() => router.replace('/')} /></Empty></Page>;
}
