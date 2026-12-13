'use client';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import styles from './Menu.module.css';

export type AddressParts = { cep: string; street: string; number: string; district: string; city: string; complement: string };
export const emptyAddress: AddressParts = { cep: '', street: '', number: '', district: '', city: 'Orlândia/SP', complement: '' };

/** Monta o texto único que o pedido já envia ao servidor. */
export function formatAddress(a: AddressParts) {
  const main = [a.street.trim(), a.number.trim()].filter(Boolean).join(', ');
  const place = [a.district.trim(), a.city.trim()].filter(Boolean).join(', ');
  return [main, place].filter(Boolean).join(' — ') + (a.complement.trim() ? ` · ${a.complement.trim()}` : '');
}
export const addressReady = (a: AddressParts) => a.street.trim().length >= 3 && a.number.trim().length > 0 && a.district.trim().length >= 2;

export default function AddressFields({ value, onChange, disabled }: { value: AddressParts; onChange: (a: AddressParts) => void; disabled?: boolean }) {
  const [cepStatus, setCepStatus] = useState('');
  const set = (k: keyof AddressParts, v: string) => onChange({ ...value, [k]: v });

  async function lookupCep(raw: string) {
    const cep = raw.replace(/\D/g, '');
    if (cep.length !== 8) return;
    setCepStatus('Buscando…');
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const body = await res.json();
      if (!res.ok || body.erro) throw new Error();
      onChange({ ...value, cep: raw, street: body.logradouro || value.street, district: body.bairro || value.district, city: body.localidade ? `${body.localidade}/${body.uf}` : value.city });
      setCepStatus(body.logradouro ? '' : 'CEP encontrado. Complete a rua.');
    } catch { setCepStatus('CEP não encontrado. Preencha os campos.'); }
  }

  return <div className={styles.addressFields}>
    <label className={styles.fCep}>CEP <span>opcional</span>
      <input inputMode="numeric" autoComplete="postal-code" maxLength={9} placeholder="00000-000" value={value.cep} disabled={disabled}
        onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2'); set('cep', v); if (v.replace(/\D/g, '').length === 8) void lookupCep(v); }} />
    </label>
    <p className={styles.cepStatus} role="status">{cepStatus === 'Buscando…' ? <><Loader2 size={14} className={styles.spinning} /> Buscando endereço…</> : cepStatus || 'Digite o CEP e a rua aparece sozinha.'}</p>
    <label className={styles.fStreet}>Rua / Avenida<input required autoComplete="address-line1" maxLength={150} placeholder="Ex.: Avenida Cinco" value={value.street} disabled={disabled} onChange={e => set('street', e.target.value)} /></label>
    <label className={styles.fNumber}>Número<input required inputMode="numeric" maxLength={10} placeholder="123" value={value.number} disabled={disabled} onChange={e => set('number', e.target.value)} /></label>
    <label className={styles.fDistrict}>Bairro<input required autoComplete="address-level3" maxLength={80} placeholder="Ex.: Centro" value={value.district} disabled={disabled} onChange={e => set('district', e.target.value)} /></label>
    <label className={styles.fComp}>Complemento <span>opcional</span><input autoComplete="address-line2" maxLength={120} placeholder="Apto, bloco, ponto de referência" value={value.complement} disabled={disabled} onChange={e => set('complement', e.target.value)} /></label>
  </div>;
}
