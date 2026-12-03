// Run after `npx cap add android`: SDK level 36, version from the build number, landscape only,
// full screen activity and signing with the upload key from the environment.
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'android');
const edit = (f, fn) => { const p = path.join(A, f); const s = fs.readFileSync(p, 'utf8'); const t = fn(s); if (t === s) console.warn('unchanged: ' + f); fs.writeFileSync(p, t); };
const code = parseInt(process.env.VERSION_CODE || '1', 10), name = process.env.VERSION_NAME || '1.0.' + code;

edit('variables.gradle', (s) => s.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36').replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36'));

edit('app/build.gradle', (s) => {
  s = s.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, `versionName "${name}"`);
  const sign = `
    signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {`;
  s = s.replace(/\n\s*buildTypes\s*\{/, sign);
  s = s.replace(/release\s*\{\s*\n(\s*)minifyEnabled/, (m, ind) => `release {\n${ind}if (System.getenv("KEYSTORE_FILE")) signingConfig signingConfigs.release\n${ind}minifyEnabled`);
  return s;
});

edit('app/src/main/AndroidManifest.xml', (s) => s.replace(/<activity(\s)/, '<activity android:screenOrientation="sensorLandscape" android:resizeableActivity="false"$1'));

const java = path.join(A, 'app/src/main/java/com/orangebananagames/football27/MainActivity.java');
fs.copyFileSync(path.join(__dirname, '..', 'native', 'MainActivity.java'), java);
console.log(`android patched: versionCode ${code}, versionName ${name}`);
