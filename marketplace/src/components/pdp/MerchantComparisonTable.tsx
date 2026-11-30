'use client';

import React, { useState } from 'react';

export interface ComparisonOfferItem {
  id: string;
  merchantName: string;
  merchantLogo: string;
  isOfficialStore: boolean;
  reputationScore: number;
  cashPrice: number;
  installmentPrice: number;
  installmentsCount: number;
  installmentValue: number;
  shippingCost: number;
  isFreeShipping: boolean;
  cashbackPercent: number;
  couponCode?: string;
  affiliateUrl: string;
  inStock: boolean;
}

export interface MerchantComparisonTableProps {
  offers: ComparisonOfferItem[];
}

type SortOption = 'CASH_PRICE' | 'INSTALLMENT' | 'REPUTATION' | 'TRUE_COST';

export const MerchantComparisonTable: React.FC<MerchantComparisonTableProps> = ({ offers }) => {
  const [sortBy, setSortBy] = useState<SortOption>('TRUE_COST');
  const [onlyOfficial, setOnlyOfficial] = useState(false);

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const calculateTrueCost = (offer: ComparisonOfferItem) => {
    const cashback = (offer.cashPrice * offer.cashbackPercent) / 100;
    return offer.cashPrice + (offer.isFreeShipping ? 0 : offer.shippingCost) - cashback;
  };

  const filteredOffers = offers.filter(o => {
    if (onlyOfficial && !o.isOfficialStore) return false;
    return true;
  });

  const sortedOffers = [...filteredOffers].sort((a, b) => {
    switch (sortBy) {
      case 'CASH_PRICE':
        return a.cashPrice - b.cashPrice;
      case 'INSTALLMENT':
        return a.installmentValue - b.installmentValue;
      case 'REPUTATION':
        return b.reputationScore - a.reputationScore;
      case 'TRUE_COST':
      default:
        return calculateTrueCost(a) - calculateTrueCost(b);
    }
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden my-6">
      {/* Header da Tabela com Filtros e Ordenação */}
      <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <span>Comparativo Completo de Preços entre Lojas</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
              {sortedOffers.length} ofertas
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Compare preços à vista, parcelamento, condições de frete e reputação de cada vendedor.
          </p>
        </div>

        {/* Controles de Ordenação e Filtro */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-700 font-semibold mr-2 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOfficial}
              onChange={e => setOnlyOfficial(e.target.checked)}
              className="rounded border-slate-300 text-amber-500 focus:ring-amber-400"
            />
            <span>Apenas Lojas Oficiais</span>
          </label>

          <span className="text-xs text-slate-400">Ordenar por:</span>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as SortOption)}
            className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-amber-400"
          >
            <option value="TRUE_COST">Menor Preço Real (True-Cost)</option>
            <option value="CASH_PRICE">Menor Preço à Vista (Pix)</option>
            <option value="INSTALLMENT">Menor Parcela</option>
            <option value="REPUTATION">Melhor Avaliação da Loja</option>
          </select>
        </div>
      </div>

      {/* Conteúdo da Tabela */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Loja & Reputação</th>
              <th className="py-3 px-4">Preço à Vista</th>
              <th className="py-3 px-4">Parcelado</th>
              <th className="py-3 px-4">Frete Estimado</th>
              <th className="py-3 px-4">Benefícios</th>
              <th className="py-3 px-4 bg-amber-50/70 text-amber-950">Preço Real (True-Cost)</th>
              <th className="py-3 px-4 text-center">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedOffers.map((offer, index) => {
              const trueCost = calculateTrueCost(offer);
              const isBestRanked = index === 0;

              return (
                <tr
                  key={offer.id}
                  className={`hover:bg-slate-50 transition duration-150 ${
                    isBestRanked ? 'bg-amber-50/20' : ''
                  }`}
                >
                  {/* Loja e Reputação */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{offer.merchantName}</span>
                      {offer.isOfficialStore ? (
                        <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
                          Oficial
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 text-[10px] font-medium px-1.5 py-0.5 rounded">
                          Marketplace
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-amber-500 mt-0.5">
                      ★ {offer.reputationScore.toFixed(1)} <span className="text-slate-400">/ 5.0</span>
                    </div>
                  </td>

                  {/* Preço à Vista */}
                  <td className="py-4 px-4 font-black text-slate-900 text-base">
                    {formatBrl(offer.cashPrice)}
                  </td>

                  {/* Parcelado */}
                  <td className="py-4 px-4 text-xs text-slate-700">
                    <div>
                      {offer.installmentsCount}x de{' '}
                      <span className="font-bold">{formatBrl(offer.installmentValue)}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">Total: {formatBrl(offer.installmentPrice)}</div>
                  </td>

                  {/* Frete */}
                  <td className="py-4 px-4 text-xs">
                    {offer.isFreeShipping || offer.shippingCost === 0 ? (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                        Frete Grátis
                      </span>
                    ) : (
                      <span className="text-slate-700">{formatBrl(offer.shippingCost)}</span>
                    )}
                  </td>

                  {/* Benefícios */}
                  <td className="py-4 px-4 text-xs">
                    {offer.couponCode && (
                      <div className="text-purple-700 font-semibold">Cupom: {offer.couponCode}</div>
                    )}
                    {offer.cashbackPercent > 0 && (
                      <div className="text-emerald-700 font-semibold">{offer.cashbackPercent}% Cashback</div>
                    )}
                    {!offer.couponCode && offer.cashbackPercent === 0 && (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>

                  {/* True-Cost */}
                  <td className="py-4 px-4 bg-amber-50/40 font-black text-emerald-700 text-base">
                    {formatBrl(trueCost)}
                  </td>

                  {/* Botão */}
                  <td className="py-4 px-4 text-center">
                    <a
                      href={offer.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition"
                    >
                      Ir à Loja
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
