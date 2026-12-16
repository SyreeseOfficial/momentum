import { ComponentProps } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Curated grid for category icons (not all 7000).
export const ICONS: IconName[] = [
  'briefcase', 'home', 'cart', 'heart', 'star', 'book-open-variant', 'school', 'laptop',
  'phone', 'email', 'calendar', 'clock-outline', 'cash', 'credit-card', 'bank', 'chart-line',
  'dumbbell', 'run', 'bike', 'food', 'coffee', 'silverware-fork-knife', 'pizza', 'glass-wine',
  'car', 'airplane', 'train', 'map-marker', 'bed', 'sofa', 'broom', 'wrench',
  'hammer', 'paw', 'flower', 'tree', 'baby-face', 'account-group', 'gift', 'party-popper',
  'music', 'movie', 'gamepad-variant', 'camera', 'palette', 'brush', 'pencil', 'lightbulb',
  'medical-bag', 'pill', 'meditation', 'shopping', 'tshirt-crew', 'bag-personal', 'flag', 'rocket-launch',
  'file-document', 'code-tags', 'cloud', 'weather-sunny',
];
