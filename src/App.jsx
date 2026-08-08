import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import QRCode from 'qrcode';
import { t } from './i18n.js';
import { calcItemAmount, calcItemGst, calcTotals, formatCurrency, generateInvoiceNumber, todayISO } from './utils/invoice.js';
import { buildUpiString } from './utils/upi.js';
import { generateInvoicePdf } from './utils/pdf.js';

const GST_RATES = [0, 5, 12, 18, 28];
const emptyDraft = { name: '', qty: '1', price: '', gstRate: '18' };

export default function App() {
  const [lang, setLang] = useState('en');
  const L = useCallback((key) => t(lang, key), [lang]);

  const [business, setBusiness] = useState({ name: '', gstin: '', address: '', upiId: '' });
  const [customer, setCustomer] = useState({ name: '', gstin: '' });
  const [invoiceMeta, setInvoiceMeta] = useState({ number: generateInvoiceNumber(), date: todayISO() });
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const nameRef = useRef(null);
  const qtyRef = useRef(null);
  const priceRef = useRef(null);

  const totals = useMemo(() => calcTotals(items), [items]);

  const upiString = useMemo(
    () =>
      buildUpiString({
        upiId: business.upiId,
        payeeName: business.name,
        amount: totals.grandTotal,
        invoiceNumber: invoiceMeta.number,
      }),
    [business.upiId, business.name, totals.grandTotal, invoiceMeta.number]
  );

  useEffect(() => {
    if (!upiString) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiString, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => setQrDataUrl(''));
    return () => {
      cancelled = true;
    };
  }, [upiString]);

  function addItemFromDraft() {
    if (!draft.name.trim()) {
      nameRef.current?.focus();
      return;
    }
    const newItem = {
      id: `${Date.now()}-${Math.random()}`,
      name: draft.name.trim(),
      qty: draft.qty || '1',
      price: draft.price || '0',
      gstRate: draft.gstRate || '18',
    };
    setItems((prev) => [...prev, newItem]);
    setDraft({ ...emptyDraft, gstRate: draft.gstRate });
    requestAnimationFrame(() => nameRef.current?.focus());
  }

  function handleNameKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (draft.name.trim()) {
        qtyRef.current?.focus();
        qtyRef.current?.select();
      }
    }
  }

  function handleQtyKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      priceRef.current?.focus();
      priceRef.current?.select();
    }
  }

  function handlePriceKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addItemFromDraft();
    }
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function updateItem(id, field, value) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function handleDownloadPdf() {
    generateInvoicePdf({ lang, business, customer, invoiceMeta, items, totals, qrDataUrl });
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>{L('appTitle')}</h1>
        <button type="button" className="lang-toggle" onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}>
          {L('languageToggle')}
        </button>
      </header>

      <main className="app-main">
        <section className="panel">
          <h2>{L('businessDetails')}</h2>
          <label>
            {L('businessName')}
            <input
              value={business.name}
              onChange={(e) => setBusiness({ ...business, name: e.target.value })}
            />
          </label>
          <label>
            {L('businessGstin')}
            <input
              value={business.gstin}
              onChange={(e) => setBusiness({ ...business, gstin: e.target.value })}
            />
          </label>
          <label>
            {L('businessAddress')}
            <input
              value={business.address}
              onChange={(e) => setBusiness({ ...business, address: e.target.value })}
            />
          </label>
          <label>
            {L('upiId')}
            <input
              value={business.upiId}
              placeholder="yourname@upi"
              onChange={(e) => setBusiness({ ...business, upiId: e.target.value })}
            />
          </label>
        </section>

        <section className="panel">
          <h2>{L('customerDetails')}</h2>
          <label>
            {L('customerName')}
            <input
              value={customer.name}
              onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
            />
          </label>
          <label>
            {L('customerGstin')}
            <input
              value={customer.gstin}
              onChange={(e) => setCustomer({ ...customer, gstin: e.target.value })}
            />
          </label>
          <label>
            {L('invoiceNumber')}
            <input
              value={invoiceMeta.number}
              onChange={(e) => setInvoiceMeta({ ...invoiceMeta, number: e.target.value })}
            />
          </label>
          <label>
            {L('invoiceDate')}
            <input
              type="date"
              value={invoiceMeta.date}
              onChange={(e) => setInvoiceMeta({ ...invoiceMeta, date: e.target.value })}
            />
          </label>
        </section>

        <section className="panel panel-wide">
          <h2>{L('items')}</h2>
          <p className="hint">{L('pressEnterHint')}</p>

          <table className="items-table">
            <thead>
              <tr>
                <th>{L('itemName')}</th>
                <th>{L('quantity')}</th>
                <th>{L('price')}</th>
                <th>{L('gstRate')}</th>
                <th>{L('amount')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const amount = calcItemAmount(item) + calcItemGst(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <input
                        value={item.name}
                        onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={item.qty}
                        onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={item.price}
                        onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                      />
                    </td>
                    <td>
                      <select
                        value={item.gstRate}
                        onChange={(e) => updateItem(item.id, 'gstRate', e.target.value)}
                      >
                        {GST_RATES.map((rate) => (
                          <option key={rate} value={rate}>
                            {rate}%
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="amount-cell">{formatCurrency(amount)}</td>
                    <td>
                      <button type="button" className="remove-btn" onClick={() => removeItem(item.id)}>
                        {L('remove')}
                      </button>
                    </td>
                  </tr>
                );
              })}

              <tr className="draft-row">
                <td>
                  <input
                    ref={nameRef}
                    value={draft.name}
                    placeholder={L('itemName')}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    onKeyDown={handleNameKeyDown}
                  />
                </td>
                <td>
                  <input
                    ref={qtyRef}
                    type="number"
                    min="0"
                    value={draft.qty}
                    onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
                    onKeyDown={handleQtyKeyDown}
                  />
                </td>
                <td>
                  <input
                    ref={priceRef}
                    type="number"
                    min="0"
                    value={draft.price}
                    placeholder="0"
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                    onKeyDown={handlePriceKeyDown}
                  />
                </td>
                <td>
                  <select
                    value={draft.gstRate}
                    onChange={(e) => setDraft({ ...draft, gstRate: e.target.value })}
                  >
                    {GST_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}%
                      </option>
                    ))}
                  </select>
                </td>
                <td className="amount-cell">—</td>
                <td>
                  <button type="button" className="add-btn" onClick={addItemFromDraft}>
                    {L('addItem')}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          {items.length === 0 && <p className="empty-hint">{L('noItemsYet')}</p>}

          <div className="totals">
            <div>
              <span>{L('subtotal')}</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            <div>
              <span>{L('cgst')}</span>
              <span>{formatCurrency(totals.cgst)}</span>
            </div>
            <div>
              <span>{L('sgst')}</span>
              <span>{formatCurrency(totals.sgst)}</span>
            </div>
            <div className="grand-total">
              <span>{L('grandTotal')}</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>{L('scanToPay')}</h2>
          {qrDataUrl ? (
            <img className="qr-code" src={qrDataUrl} alt="UPI QR code" width={200} height={200} />
          ) : (
            <p className="hint">{L('upiId')}</p>
          )}
        </section>

        <section className="panel actions-panel">
          <button type="button" className="download-btn" onClick={handleDownloadPdf} disabled={items.length === 0}>
            {L('downloadPdf')}
          </button>
          <p className="footer-note">{L('offlineReady')}</p>
        </section>
      </main>
    </div>
  );
}
