// 11.0: save text as a file on desktop; on Android (no download support in the WebView)
// copy it to the clipboard instead. Returns 'file' | 'copied' | 'failed'.
import { copyText, IS_ANDROID } from './screens/More.jsx';
export async function exportText(name, text, mime = 'text/plain') {
  if (IS_ANDROID) return (await copyText(text)) ? 'copied' : 'failed';
  try {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'file';
  } catch { return 'failed'; }
}
