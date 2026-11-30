'use client';

import React, { useState } from 'react';

export interface BuyBoxOffer {
  merchantName: string;
  merchantLogo: string;
  isOfficialStore: boolean;
  cashPrice: number;
  installmentPrice: number;
  installmentsCount: number;
  installmentValue: number;
  shippingBase: number;
  isFreeShipping: boolean;
  cashbackPercent: number;
  couponCode?: string;
  couponDiscountValue: number;
  affiliateUrl: string;
  reputationScore: number;
}

export interface SmartBuyBoxProps {
  bestOffer: BuyBoxOffer;
  initialCep?: string;
}

export const SmartBuyBox: React.FC<SmartBuyBoxProps> = ({ bestOffer, initialCep = '01310-100' }) => {
  const [cep, setCep] = useState(initialCep);
  const [shippingCost, setShippingCost] = useState(bestOffer.isFreeShipping ? 0 : 19.90);
  const [shippingDays, setShippingDays] = useState(3);
  const [isSimulatingCep, setIsSimulatingCep] = useState(false);

  // Simulação de frete dinâmico por CEP
  const handleCepSimulate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length < 5) return;

    setIsSimulatingCep(true);
    setTimeout(() => {
      const firstDigit = cleanCep[0];
      if (firstDigit === '0' || firstDigit === '1') {
        setShippingCost(bestOffer.isFreeShipping ? 0 : 14.90);
        setShippingDays(2);
      } else if (firstDigit === '2' || firstDigit === '3') {
        setShippingCost(24.90);
        setShippingDays(4);
      } else {
        setShippingCost(39.90);
        setShippingDays(6);
      }
      setIsSimulatingCep(false);
    }, 300);
  };

  // Cálculo de Custo Total Real (True-Cost)
  const cashbackValue = (bestOffer.cashPrice * bestOffer.cashbackPercent) / 100;
  const trueCostFinal = Math.max(
    0,
    bestOffer.cashPrice + shippingCost - cashbackValue - bestOffer.couponDiscountValue
  );

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div className="bg-gradient-to-br from-amber-500/10 via-white to-amber-500/5 rounded-2xl border-2 border-amber-400 p-6 shadow-md">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-200">
        <div className="flex items-center gap-2">
          <span className="bg-amber-400 text-slate-900 text-xs font-black px-2.5 py-1 rounded-md shadow-sm uppercase tracking-wider">
            🏆 Melhor Oferta (True-Cost)
          </span>
          <span className="text-xs text-slate-500 font-medium">Preço Real Final com Frete & Cashback</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="font-bold text-slate-900">{bestOffer.merchantName}</span>
          {bestOffer.isOfficialStore && (
            <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
              Oficial
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Preços e True-Cost */}
        <div className="lg:col-span-7">
          <div className="text-xs text-slate-500 font-medium">À vista no Pix ou Boleto:</div>
          <div className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            {formatBrl(bestOffer.cashPrice)}
          </div>
          <div className="text-xs text-slate-600 mt-1">
            ou {bestOffer.installmentsCount}x de {formatBrl(bestOffer.installmentValue)} sem juros (Total:{' '}
            {formatBrl(bestOffer.installmentPrice)})
          </div>

          {/* Destaque do Preço Real Final (True-Cost) */}
          <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                Preço Real Final (True-Cost):
              </div>
              <div className="text-xs text-emerald-700">
                Preço + Frete ({shippingCost === 0 ? 'Grátis' : formatBrl(shippingCost)}) - Cashback (
                {formatBrl(cashbackValue)})
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-700">{formatBrl(trueCostFinal)}</div>
          </div>
        </div>

        {/* Input Rápido de CEP & Simulador de Frete */}
        <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <form onSubmit={handleCepSimulate} className="mb-3">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Calcular Frete & Prazo para seu CEP:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={cep}
                onChange={e => setCep(e.target.value)}
                placeholder="00000-000"
                maxLength={9}
                className="w-full text-xs font-mono px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                disabled={isSimulatingCep}
                className="bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs px-3 py-2 rounded-lg transition"
              >
                {isSimulatingCep ? '...' : 'Calcular'}
              </button>
            </div>
          </form>

          <div className="text-xs text-slate-600 flex justify-between items-center pt-2 border-t border-slate-100">
            <span>Entrega estimada ({shippingDays} dias úteis):</span>
            <span className="font-bold text-slate-900">
              {shippingCost === 0 ? (
                <span className="text-emerald-600">Frete Grátis</span>
              ) : (
                formatBrl(shippingCost)
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Dual CTA: Afiliado vs Checkout Nativo com Split */}
      <div className="mt-6 pt-4 border-t border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href={bestOffer.affiliateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-sm text-center py-3.5 px-4 rounded-xl shadow transition duration-150 flex items-center justify-center gap-2"
        >
          <span>Ir para a Loja ({bestOffer.merchantName})</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>

        <button
          type="button"
          onClick={() => alert('Iniciando Checkout Nativo PricePulse com Split de Pagamento Seguro.')}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm text-center py-3.5 px-4 rounded-xl shadow transition duration-150 flex items-center justify-center gap-2"
        >
          <span>Comprar Direto no PricePulse</span>
          <span className="text-[10px] bg-emerald-500 text-slate-950 font-black px-1.5 py-0.5 rounded uppercase">
            Split Nativo
          </span>
        </button>
      </div>
    </div>
  );
};
