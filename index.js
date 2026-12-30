/**
 * Plugin entry: registers the screen and its button, "Comic panels" in the toolbar.
 * @format
 */

import {AppRegistry, Image} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {PluginManager} from 'sn-plugin-lib';
import {BUTTON_COMIC_PANELS, BUTTON_PANEL} from './src/buttons';

AppRegistry.registerComponent(appName, () => App);

PluginManager.init();

const icon = Image.resolveAssetSource(require('./assets/icon.png')).uri;

// "Comic panels" in the toolbar, in notes only. It opens the "Comic Panels" screen, which draws a layout on the page.
PluginManager.registerButton(1, ['NOTE'], {
  id: BUTTON_COMIC_PANELS,
  name: 'Comic panels',
  icon,
  showType: 1,
});

// Versions up to 0.0.47 put a button "Panel" in the lasso menu, and the Supernote may remember it, so it is taken away.
// Nothing waits for the answer: whatever it is, or when there is none, the plugin opens.
const oldButtonLog = answer => console.log('[ComicPanels] unregisterButton ' + BUTTON_PANEL + ': ' + answer);
try {
  PluginManager.unregisterButton(BUTTON_PANEL).then(
    done => oldButtonLog(String(done)),
    e => oldButtonLog('failed, ' + e?.message),
  );
} catch (e) {
  oldButtonLog('failed, ' + e?.message);
}
