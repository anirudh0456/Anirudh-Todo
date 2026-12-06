import fs from 'node:fs'

const manifest = 'android/app/src/main/AndroidManifest.xml'
let xml = fs.readFileSync(manifest, 'utf8')
const marker = '<!-- TODO deep link for Supabase authentication -->'
if (!xml.includes(marker)) {
  const intent = `\n            ${marker}\n            <intent-filter>\n                <action android:name="android.intent.action.VIEW" />\n                <category android:name="android.intent.category.DEFAULT" />\n                <category android:name="android.intent.category.BROWSABLE" />\n                <data android:scheme="com.todo.app" android:host="auth" android:pathPrefix="/callback" />\n            </intent-filter>`
  xml = xml.replace(/(<activity[^>]*android:name="\.MainActivity"[\s\S]*?>)/, `$1${intent}`)
  fs.writeFileSync(manifest, xml)
}
