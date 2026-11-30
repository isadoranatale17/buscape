'use client';

import React, { useState } from 'react';
import Image from 'next/image';

export interface ProductHeaderProps {
  title: string;
  brand: string;
  category: string;
  primaryImage: string;
  galleryImages: string[];
  reviewScoreAvg: number;
  totalReviews: number;
  thermometer: 'GREAT_TIME_TO_BUY' | 'FAIR_PRICE' | 'INFLATED_PRICE';
  discountFrom90dAvgPercent: number;
  specifications: Record<string, string>;
}

export const ProductHeader: React.FC<ProductHeaderProps> = ({
  title,
  brand,
  category,
  primaryImage,
  galleryImages,
  reviewScoreAvg,
  totalReviews,
  thermometer,
  discountFrom90dAvgPercent,
  specifications
}) => {
  const [selectedImage, setSelectedImage] = useState(primaryImage);

  const getThermometerBadge = () => {
    switch (thermometer) {
      case 'GREAT_TIME_TO_BUY':
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span>🔥 Excelente Momento para Comprar</span>
            <span className="font-medium text-emerald-700">({discountFrom90dAvgPercent}% abaixo da média de 90 dias)</span>
          </div>
        );
      case 'INFLATED_PRICE':
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
            <span>⚠️ Preço em Alta</span>
            <span className="font-medium text-rose-700">(Sugerimos aguardar promoção)</span>
          </div>
        );
      default:
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <span>⚖️ Preço na Média Histórica</span>
            <span className="font-medium text-amber-700">(Estável nos últimos 90 dias)</span>
          </div>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
      {/* Galeria de Fotos */}
      <div className="md:col-span-5 flex flex-col items-center">
        <div className="relative w-full h-80 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center p-4">
          <img
            src={selectedImage}
            alt={title}
            className="max-h-full max-w-full object-contain transition-all duration-300 hover:scale-105"
          />
        </div>
        {galleryImages.length > 0 && (
          <div className="flex gap-2 mt-4 overflow-x-auto w-full justify-center">
            {[primaryImage, ...galleryImages].map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImage(img)}
                className={`w-16 h-16 rounded-lg border-2 p-1 bg-white overflow-hidden transition ${
                  selectedImage === img ? 'border-amber-500 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`Miniatura ${idx + 1}`} className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detalhes do Produto & Termômetro */}
      <div className="md:col-span-7 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md">
              {brand}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500">{category}</span>
          </div>

          <h1 className="text-2xl lg:text-3xl font-black text-slate-900 leading-tight mb-3">
            {title}
          </h1>

          {/* Avaliações Consolidadas */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center text-amber-500 text-sm">
              {'★'.repeat(Math.round(reviewScoreAvg))}
              {'☆'.repeat(5 - Math.round(reviewScoreAvg))}
            </div>
            <span className="text-sm font-bold text-slate-800">{reviewScoreAvg.toFixed(1)}</span>
            <span className="text-xs text-slate-500">
              ({totalReviews.toLocaleString('pt-BR')} avaliações consolidadas de lojas verificadas)
            </span>
          </div>

          {/* Selo Termômetro de Preço */}
          <div className="mb-5">{getThermometerBadge()}</div>

          {/* Especificações-Chave */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Especificações Técnicas Validadas:
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(specifications).map(([key, val]) => (
                <div key={key} className="flex flex-col">
                  <span className="text-slate-400 capitalize">{key}:</span>
                  <span className="font-bold text-slate-800">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 text-[11px] text-slate-400 flex items-center gap-1.5">
          <span>🛡️ Produto canônico deduplicado via IA (pgvector) e auditado contra falsas promoções.</span>
        </div>
      </div>
    </div>
  );
};
