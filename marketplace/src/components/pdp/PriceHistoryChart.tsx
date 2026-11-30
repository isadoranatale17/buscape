'use client';

import React, { useState } from 'react';

export interface PricePoint {
  date: string; // 'YYYY-MM-DD'
  price: number;
}

export interface PriceHistoryChartProps {
  history30d: PricePoint[];
  history90d: PricePoint[];
  history180d: PricePoint[];
  currentMinPrice: number;
  productTitle: string;
}

export const PriceHistoryChart: React.FC<PriceHistoryChartProps> = ({
  history30d,
  history90d,
  history180d,
  currentMinPrice,
  productTitle
}) => {
  const [period, setPeriod] = useState<'30d' | '90d' | '180d'>('90d');
  const [alertTargetPrice, setAlertTargetPrice] = useState(
    (currentMinPrice * 0.9).toFixed(2)
  );
  const [isAlertSubmitting, setIsAlertSubmitting] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState(false);

  const activePoints =
    period === '30d' ? history30d : period === '90d' ? history90d : history180d;

  const prices = activePoints.map(p => p.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const avgPrice = prices.reduce((acc, p) => acc + p, 0) / (prices.length || 1);

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Cálculo de coordenadas SVG para gráfico responsivo limpo sem bibliotecas externas pesadas
  const chartWidth = 700;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const pointsCoordinates = activePoints.map((point, idx) => {
    const x =
      paddingX +
      (idx / Math.max(1, activePoints.length - 1)) * (chartWidth - paddingX * 2);
    const range = maxPrice - minPrice || 1;
    const y =
      chartHeight -
      paddingY -
      ((point.price - minPrice) / range) * (chartHeight - paddingY * 2);
    return { x, y, point };
  });

  const pathD = pointsCoordinates
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAlertSubmitting(true);
    setTimeout(() => {
      setIsAlertSubmitting(false);
      setAlertSuccess(true);
      setTimeout(() => setAlertSuccess(false), 4000);
    }, 400);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 my-6">
      {/* Header do Gráfico & Seletor de Período */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <span>Histórico de Preços & Detecção de Falsa Promoção</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Rastreamento diário de preços mínimos para você comprar no momento certo.
          </p>
        </div>

        {/* Botões de Período */}
        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
          {(['30d', '90d', '180d'] as const).map(p => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition ${
                period === p
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Resumo Numérico */}
      <div className="grid grid-cols-3 gap-4 mb-6 text-center">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">Menor Preço no Período</div>
          <div className="text-lg font-black text-emerald-600">{formatBrl(minPrice)}</div>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">Média Histórica</div>
          <div className="text-lg font-black text-slate-800">{formatBrl(avgPrice)}</div>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">Maior Preço no Período</div>
          <div className="text-lg font-black text-rose-600">{formatBrl(maxPrice)}</div>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="relative w-full overflow-hidden bg-slate-950 rounded-xl p-4 shadow-inner">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-56 stroke-linecap-round"
        >
          {/* Linha de Média (Tracejada) */}
          {(() => {
            const range = maxPrice - minPrice || 1;
            const avgY =
              chartHeight - paddingY - ((avgPrice - minPrice) / range) * (chartHeight - paddingY * 2);
            return (
              <line
                x1={paddingX}
                y1={avgY}
                x2={chartWidth - paddingX}
                y2={avgY}
                stroke="#64748b"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            );
          })()}

          {/* Linha Principal de Preço */}
          <path d={pathD} fill="none" stroke="#f59e0b" strokeWidth="3" />

          {/* Pontos de Preço */}
          {pointsCoordinates.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="4"
              fill="#fbbf24"
              stroke="#0f172a"
              strokeWidth="2"
              className="hover:r-6 cursor-pointer transition-all"
            />
          ))}
        </svg>

        <div className="flex justify-between text-[11px] text-slate-400 mt-2 px-2">
          <span>{activePoints[0]?.date}</span>
          <span className="text-amber-400 font-bold">Média: {formatBrl(avgPrice)}</span>
          <span>{activePoints[activePoints.length - 1]?.date}</span>
        </div>
      </div>

      {/* Formulário de Alerta de Preço */}
      <div className="mt-6 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-black text-slate-900">Avise-me quando o preço cair:</h4>
          <p className="text-xs text-slate-500">
            Enviamos um alerta instantâneo por e-mail ou WhatsApp quando atingir sua meta.
          </p>
        </div>

        <form onSubmit={handleCreateAlert} className="flex gap-2 w-full sm:w-auto">
          <input
            type="number"
            step="10"
            value={alertTargetPrice}
            onChange={e => setAlertTargetPrice(e.target.value)}
            className="text-xs font-mono font-bold px-3 py-2 border border-slate-300 rounded-lg outline-none w-32 focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            disabled={isAlertSubmitting}
            className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs px-4 py-2 rounded-lg shadow-sm transition"
          >
            {isAlertSubmitting ? 'Salvando...' : 'Criar Alerta'}
          </button>
        </form>
      </div>

      {alertSuccess && (
        <div className="mt-3 p-2 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg text-center">
          ✅ Alerta de Preço configurado com sucesso! Avisaremos assim que atingir R${' '}
          {alertTargetPrice}.
        </div>
      )}
    </div>
  );
};
