import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';

const CSV_MIME = 'text/csv';
const MS_EXCEL_MIME = 'application/vnd.ms-excel';
const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64(value: string): Uint8Array {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (const char of value.replace(/[^A-Za-z0-9+/=]/g, '')) {
    if (char === '=') break;
    const index = BASE64_CHARS.indexOf(char);
    if (index === -1) continue;
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }

  return new Uint8Array(bytes);
}

async function readBytes(uri: string): Promise<Uint8Array> {
  try {
    return await new File(uri).bytes();
  } catch (error) {
    if (uri.startsWith('content://')) throw error;
    const base64 = await readAsStringAsync(uri, { encoding: 'base64' });
    return decodeBase64(base64);
  }
}

export async function pickMovementFileBytes(): Promise<Uint8Array | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [CSV_MIME, MS_EXCEL_MIME, XLSX_MIME],
    copyToCacheDirectory: Platform.OS !== 'android',
    multiple: false,
  });

  if (result.canceled) return null;
  return readBytes(result.assets[0].uri);
}
