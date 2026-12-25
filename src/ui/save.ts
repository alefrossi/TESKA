// Lokalno je to obično preuzimanje. U objavljenoj stranici preuzimanje ide preko mogućnosti stranice, a ako ni nje nema, tekst se kopira.
type DL = { save: (o: { filename: string; data: string }) => Promise<unknown> };
const host = () => (window as unknown as { claude?: { use?: (n: string) => Promise<DL | null> } }).claude;
export const hosted = () => !!host()?.use;
let dl: DL | null = null; host()?.use?.('downloads').then((d) => { dl = d; }).catch(() => {});
export async function saveText(name: string, data: string, type: string): Promise<string> {
  if (hosted()) {
    if (dl) { try { await dl.save({ filename: name, data }); return 'Fajl je spreman za preuzimanje.'; } catch { return 'Preuzimanje je otkazano.'; } }
    try { await navigator.clipboard.writeText(data); return `Sadržaj je kopiran. Zalijepi ga u fajl ${name}.`; } catch { return 'Preuzimanje ovdje nije dostupno. Koristi lokalnu verziju aplikacije.'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: `${type};charset=utf-8` })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return `Sačuvano: ${name}`;
}
