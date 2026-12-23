/**
 * Expo Config Plugin — Keep WorkManager, Room, Startup, and Razorpay classes under R8.
 *
 * Fixes Android release/preview startup crash:
 *   java.lang.RuntimeException: Unable to get provider androidx.startup.InitializationProvider:
 *     java.lang.RuntimeException: Failed to create an instance of class androidx.work.impl.WorkDatabase.canonicalName
 */
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# MACRA_R8_KEEP_WORKMANAGER';
const RULES = `
${MARKER}
-keep class androidx.work.** { *; }
-keep class androidx.work.impl.** { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class * extends androidx.room.RoomDatabase {
  public <init>();
  *;
}
-keep class * extends androidx.room.RoomDatabase$Callback { *; }
-keep class androidx.startup.** { *; }
-keep class * implements androidx.startup.Initializer { *; }
-keep class com.razorpay.** { *; }
-dontwarn com.razorpay.**
-keepclassmembers class * {
  @android.webkit.JavascriptInterface <methods>;
}
`;

function withProguardKeepWorkManager(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const proguardPath = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      let existing = '';
      if (fs.existsSync(proguardPath)) {
        existing = fs.readFileSync(proguardPath, 'utf8');
      }
      if (!existing.includes(MARKER)) {
        fs.mkdirSync(path.dirname(proguardPath), { recursive: true });
        fs.writeFileSync(proguardPath, `${existing.trimEnd()}\n${RULES}`, 'utf8');
      }
      return mod;
    },
  ]);
}

module.exports = withProguardKeepWorkManager;
