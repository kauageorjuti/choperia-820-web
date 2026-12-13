'use client';
import { useEffect, useState } from 'react';
import { MapPin, Trash2, Plus, RotateCcw, Receipt, Star } from 'lucide-react';
import { CartItem, statusLabels } from '@/lib/menu-domain';
import styles from './Menu.module.css';
import AddressFields,{AddressParts,emptyAddress,formatAddress,addressReady} from './AddressFields';

/* Perfil e histórico ficam salvos neste aparelho (localStorage). */
export type SavedOrder = {
  id: string; number: string; status: string; total: number; type?: 'delivery' | 'pickup'; table?: string;
  createdAt: string; address?: string; items: (CartItem & { name: string })[];
};
export type Profile = { name: string; phone: string; addresses: string[]; defaultAddress: number };

const ORDERS_KEY = '820-orders';
const PROFILE_KEY = '820-profile';
const FINAL = new Set(['delivered', 'cancelled']);
export const emptyProfile: Profile = { name: '', phone: '', addresses: [], defaultAddress: 0 };

function read<T>(key: string, fallback: T): T {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }

export function loadOrders(): SavedOrder[] {
  const list = read<SavedOrder[]>(ORDERS_KEY, []);
  return Array.isArray(list) ? list.filter(o => o && /^[a-f0-9]{32}$/.test(o.id)).slice(0, 50) : [];
}
export function saveOrders(list: SavedOrder[]) { write(ORDERS_KEY, list.slice(0, 50)); }
export function loadProfile(): Profile {
  const p = read<Profile>(PROFILE_KEY, emptyProfile);
  return { name: String(p.name || ''), phone: String(p.phone || ''), addresses: Array.isArray(p.addresses) ? p.addresses.filter(a => typeof a === 'string').slice(0, 10) : [], defaultAddress: Number(p.defaultAddress) || 0 };
}
export function saveProfile(p: Profile) { write(PROFILE_KEY, p); }
/** Junta os dados usados no checkout ao perfil salvo. */
export function rememberCustomer(p: Profile, data: { name: string; phone: string; address: string; type: string }): Profile {
  const next = { ...p, name: data.name || p.name, phone: data.phone || p.phone };
  const addr = data.address.trim();
  if (data.type === 'delivery' && addr) {
    const i = next.addresses.findIndex(a => a.toLocaleLowerCase('pt-BR') === addr.toLocaleLowerCase('pt-BR'));
    if (i === -1) { next.addresses = [addr, ...next.addresses].slice(0, 10); next.defaultAddress = 0; }
    else next.defaultAddress = i;
  }
  return next;
}

const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const when = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };

export function OrdersTab({ orders, onUpdate, onReorder, onShop }: { orders: SavedOrder[]; onUpdate: (o: Partial<SavedOrder> & { id: string }) => void; onReorder: (o: SavedOrder) => void; onShop: () => void }) {
  const [error, setError] = useState('');
  const activeIds = orders.filter(o => !FINAL.has(o.status)).map(o => o.id).join(',');
  useEffect(() => {
    if (!activeIds) return;
    let disposed = false;
    async function refresh() {
      for (const id of activeIds.split(',')) {
        try {
          const res = await fetch(`/api/menu/orders/${id}`, { cache: 'no-store' });
          const body = await res.json();
          if (!res.ok) throw new Error(body.error);
          if (!disposed) { onUpdate({ id, status: body.status, total: body.total ?? undefined }); setError(''); }
        } catch (e) { if (!disposed) setError(e instanceof Error ? e.message : 'Falha ao atualizar.'); }
      }
    }
    void refresh();
    const t = setInterval(refresh, 8000);
    return () => { disposed = true; clearInterval(t); };
  }, [activeIds, onUpdate]);

  if (!orders.length) return <div className={styles.empty}><Receipt size={32} /><h3>Nenhum pedido ainda</h3><p>Seus pedidos feitos neste aparelho<br />aparecem aqui, com o status ao vivo.</p><button type="button" className={styles.secondary} onClick={onShop}>Ver o cardápio</button></div>;
  const active = orders.filter(o => !FINAL.has(o.status));
  const past = orders.filter(o => FINAL.has(o.status));
  const card = (o: SavedOrder) => <article key={o.id} className={styles.orderCard} data-status={o.status}>
    <div className={styles.orderCardTop}><strong>Pedido #{o.number}</strong><span className={styles.statusPill} data-status={o.status}>{statusLabels[o.status] || o.status}</span></div>
    <small>{when(o.createdAt)} · {o.table ? `Mesa ${o.table}` : o.type === 'delivery' ? 'Entrega' : 'Retirada'}</small>
    {o.items?.length > 0 && <ul>{o.items.map((i, n) => <li key={n}><span>{i.quantity}×</span> {i.name}{i.portion ? ` · ${i.portion}` : ''}</li>)}</ul>}
    {o.address && <small className={styles.orderAddr}><MapPin size={13} /> {o.address}</small>}
    <div className={styles.orderCardBottom}><strong>{money(o.total)}</strong>{o.items?.length > 0 && <button type="button" onClick={() => onReorder(o)}><RotateCcw size={15} /> Pedir de novo</button>}</div>
  </article>;
  return <div className={styles.ordersList}>
    {error && <p role="alert" className={styles.message}>{error}</p>}
    {active.length > 0 && <><h3 className={styles.listLabel}>Em andamento</h3>{active.map(card)}</>}
    {past.length > 0 && <><h3 className={styles.listLabel}>Histórico</h3>{past.map(card)}</>}
  </div>;
}

export function ProfileTab({ profile, onChange, orderCount }: { profile: Profile; onChange: (p: Profile) => void; orderCount: number }) {
  const [draft, setDraft] = useState<AddressParts>(emptyAddress);
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);
  function set(p: Profile) { onChange(p); setSaved(true); }
  useEffect(() => { if (!saved) return; const t = setTimeout(() => setSaved(false), 1600); return () => clearTimeout(t); }, [saved]);
  function addAddress() {
    if (!addressReady(draft)) return;
    set({ ...profile, addresses: [...profile.addresses, formatAddress(draft)].slice(0, 10) }); setDraft(emptyAddress); setAdding(false);
  }
  return <div className={styles.profile}>
    <div className={styles.profileHead}><span className={styles.avatar}>{(profile.name.trim()[0] || '8').toUpperCase()}</span><div><strong>{profile.name || 'Seu perfil'}</strong><small>{orderCount} {orderCount === 1 ? 'pedido' : 'pedidos'} neste aparelho</small></div></div>
    <label>Seu nome<input value={profile.name} maxLength={80} autoComplete="name" placeholder="Nome completo" onChange={e => set({ ...profile, name: e.target.value })} /></label>
    <label>Telefone / WhatsApp<input type="tel" inputMode="tel" value={profile.phone} maxLength={20} autoComplete="tel" placeholder="(16) 99999-9999" onChange={e => set({ ...profile, phone: e.target.value })} /></label>
    <fieldset className={styles.addresses}><legend>Endereços salvos</legend>
      {!profile.addresses.length && <p className={styles.hint}>Nenhum endereço ainda. Ele é salvo sozinho no seu primeiro pedido para entrega.</p>}
      {profile.addresses.map((a, i) => <div key={a + i} className={styles.addressRow} data-default={i === profile.defaultAddress}>
        <MapPin size={16} /><span>{a}</span>
        <button type="button" aria-label={i === profile.defaultAddress ? 'Endereço principal' : 'Usar como principal'} aria-pressed={i === profile.defaultAddress} onClick={() => set({ ...profile, defaultAddress: i })}><Star size={16} /></button>
        <button type="button" aria-label="Remover endereço" onClick={() => set({ ...profile, addresses: profile.addresses.filter((_, n) => n !== i), defaultAddress: 0 })}><Trash2 size={16} /></button>
      </div>)}
      {adding ? <div className={styles.newAddress}><AddressFields value={draft} onChange={setDraft} /><div className={styles.newAddressActions}><button type="button" className={styles.secondary} onClick={() => { setAdding(false); setDraft(emptyAddress); }}>Cancelar</button><button type="button" className={styles.primary} disabled={!addressReady(draft)} onClick={addAddress}>Salvar endereço</button></div></div>
        : <button type="button" className={styles.addAddressBtn} onClick={() => setAdding(true)}><Plus size={18} /> Adicionar endereço</button>}
    </fieldset>
    <p className={styles.hint} role="status">{saved ? '✓ Salvo neste aparelho' : 'Seus dados ficam salvos só neste aparelho e preenchem o pedido sozinhos.'}</p>
  </div>;
}

