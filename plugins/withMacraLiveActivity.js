/**
 * Expo Config Plugin — Macra iOS Live Activities & Dynamic Island
 * - Sets NSSupportsLiveActivities & NSSupportsLiveActivitiesFrequentUpdates in Info.plist
 * - Copies native WidgetKit Extension + ActivityKit native bridge sources into ios/
 *   during `npx expo prebuild --platform ios`.
 */
const { withInfoPlist, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withMacraLiveActivity(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.NSSupportsLiveActivities = true;
    mod.modResults.NSSupportsLiveActivitiesFrequentUpdates = true;
    return mod;
  });

  config = withDangerousMod(config, [
    'ios',
    async (mod) => {
      const projectRoot = mod.modRequest.projectRoot;
      const srcDir = path.join(projectRoot, 'ios-widgets', 'MacraOrderLiveActivity');
      const iosTargetDir = path.join(mod.modRequest.platformProjectRoot, 'MacraOrderLiveActivity');
      if (fs.existsSync(srcDir)) {
        fs.mkdirSync(iosTargetDir, { recursive: true });
        for (const file of fs.readdirSync(srcDir)) {
          fs.copyFileSync(path.join(srcDir, file), path.join(iosTargetDir, file));
        }
      }
      return mod;
    },
  ]);

  return config;
}

module.exports = withMacraLiveActivity;
