export interface PropDef {
  id: string;
  name: string;
  /** Wysokość względem jednej kratki drogi. 1 = cztery małe pola. */
  height: number;
  image?: string;
}

const storageKey = 'newtower.props.v1';

export function loadProps(): PropDef[] {
  const saved = read();
  return saved ?? [];
}

export function saveProps(props: PropDef[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(props));
  } catch {
    // Obrazek mógł być za duży.
  }
}

function read(): PropDef[] | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PropDef[]) : null;
  } catch {
    return null;
  }
}

export function readImageFile(file: File): Promise<string | null> {
  if (file.size > 350_000) return Promise.resolve(null);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
