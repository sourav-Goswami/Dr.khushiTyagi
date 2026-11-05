import { http } from './http';

/** Opens a private, authenticated file (e.g. an offering document) in a new tab. */
export async function openPrivateFile(path: string): Promise<void> {
  const tab = window.open('', '_blank');
  const response = await http.get<Blob>(path, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  if (tab) {
    tab.location.href = url;
  } else {
    window.location.href = url;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
