// react-native-draggable-flatlist still calls InteractionManager.runAfterInteractions,
// which React Native 0.88 removed (it throws in dev, is undefined in release).
// Put back the one method it uses. Must be imported before the list library loads.
const rn = require('react-native');
Object.defineProperty(rn, 'InteractionManager', {
  configurable: true,
  value: {
    runAfterInteractions: (task: () => void) => {
      const id = setTimeout(task, 0);
      return { cancel: () => clearTimeout(id) };
    },
  },
});
