const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = ({ config }) => {
  if (process.env.EDUX_ANDROID_EMULATOR !== '1') return config;

  return withAndroidManifest({ ...config, name: 'EDUX Emulator' }, (result) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
    application.$['android:usesCleartextTraffic'] = 'true';
    return result;
  });
};
