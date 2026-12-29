import type { ImageRequireSource } from 'react-native';

const PHOTOS: Record<string, ImageRequireSource> = {
  airbed: require('../../assets/items/airbed.jpg'), backpack: require('../../assets/items/backpack.jpg'), cabin: require('../../assets/items/cabin.jpg'), carrom: require('../../assets/items/carrom.jpg'),
  chair: require('../../assets/items/chair.jpg'), chess: require('../../assets/items/chess.jpg'), drill: require('../../assets/items/drill.jpg'), gluegun: require('../../assets/items/gluegun.jpg'),
  grill: require('../../assets/items/grill.jpg'), hammock: require('../../assets/items/hammock.jpg'), jigsaw: require('../../assets/items/jigsaw.jpg'), ladder: require('../../assets/items/ladder.jpg'),
  monopoly: require('../../assets/items/monopoly.jpg'), projector: require('../../assets/items/projector.jpg'), pump: require('../../assets/items/pump.jpg'), racket: require('../../assets/items/racket.jpg'),
  roller: require('../../assets/items/roller.jpg'), saw: require('../../assets/items/saw.jpg'), scrabble: require('../../assets/items/scrabble.jpg'), stove: require('../../assets/items/stove.jpg'),
  suitcase: require('../../assets/items/suitcase.jpg'), table: require('../../assets/items/table.jpg'), tent: require('../../assets/items/tent.jpg'), vacuum: require('../../assets/items/vacuum.jpg'), waffle: require('../../assets/items/waffle.jpg'),
};
/** Items a resident adds carry their own photo as a file address. */
export const photoOf = (photo: string): number | { uri: string } => PHOTOS[photo] ?? { uri: photo };
