import React from 'react';
import type { Metadata } from 'next';
import { ProductHeader } from '@/components/pdp/ProductHeader';
import { SmartBuyBox } from '@/components/pdp/SmartBuyBox';
import { MerchantComparisonTable } from '@/components/pdp/MerchantComparisonTable';
import { PriceHistoryChart } from '@/components/pdp/PriceHistoryChart';

// Dados mockados realistas para a PDP Canônica
const MOCK_PRODUCT = {
  id: 'prod-ps5-slim-1tb',
  title: 'Console PlayStation 5 Slim 1TB Edição Digital Bivolt',
  slug: 'playstation-5-slim-1tb-digital',
  brand: 'PlayStation',
  category: 'Games & Consoles',
  primaryImage: 'https://m.media-amazon.com/images/I/51rPq-35R5L._AC_SL1000_.jpg',
  galleryImages: [
    'https://m.media-amazon.com/images/I/61pD7xQW7kL._AC_SL1000_.jpg',
    'https://m.media-amazon.com/images/I/51sVwN4l+oL._AC_SL1000_.jpg'
  ],
  reviewScoreAvg: 4.9,
  totalReviews: 3420,
  minCashPrice: 3499.00,
  maxCashPrice: 3999.00,
  thermometer: 'GREAT_TIME_TO_BUY' as const,
  discountFrom90dAvgPercent: 11.4,
  specifications: {
    'armazenamento': 'SSD 1TB Ultra-Rápido',
    'voltagem': 'Bivolt (110V/220V)',
    'resolução': 'Até 4K a 120Hz com HDR',
    'mídia': '100% Digital',
    'garantia': '12 meses oficial Sony Brasil'
  },
  bestOffer: {
    merchantName: 'Amazon BR',
    merchantLogo: '/logos/amazon.svg',
    isOfficialStore: true,
    cashPrice: 3499.00,
    installmentPrice: 3799.00,
    installmentsCount: 10,
    installmentValue: 379.90,
    shippingBase: 0,
    isFreeShipping: true,
    cashbackPercent: 2.0,
    couponCode: 'PLAY100',
    couponDiscountValue: 100.00,
    affiliateUrl: 'https://www.amazon.com.br/dp/B0CL5KMK8H',
    reputationScore: 4.9
  },
  comparisonOffers: [
    {
      id: 'off-1',
      merchantName: 'Amazon BR',
      merchantLogo: '/logos/amazon.svg',
      isOfficialStore: true,
      reputationScore: 4.9,
      cashPrice: 3499.00,
      installmentPrice: 3799.00,
      installmentsCount: 10,
      installmentValue: 379.90,
      shippingCost: 0,
      isFreeShipping: true,
      cashbackPercent: 2.0,
      couponCode: 'PLAY100',
      affiliateUrl: 'https://www.amazon.com.br/dp/B0CL5KMK8H',
      inStock: true
    },
    {
      id: 'off-2',
      merchantName: 'Kabum',
      merchantLogo: '/logos/kabum.svg',
      isOfficialStore: true,
      reputationScore: 4.8,
      cashPrice: 3514.90,
      installmentPrice: 3820.00,
      installmentsCount: 10,
      installmentValue: 382.00,
      shippingCost: 19.90,
      isFreeShipping: false,
      cashbackPercent: 1.0,
      couponCode: 'NINJAPLAY',
      affiliateUrl: 'https://www.kabum.com.br/produto/ps5-slim',
      inStock: true
    },
    {
      id: 'off-3',
      merchantName: 'Magalu',
      merchantLogo: '/logos/magalu.svg',
      isOfficialStore: true,
      reputationScore: 4.8,
      cashPrice: 3599.00,
      installmentPrice: 3799.00,
      installmentsCount: 10,
      installmentValue: 379.90,
      shippingCost: 14.90,
      isFreeShipping: false,
      cashbackPercent: 3.0,
      affiliateUrl: 'https://www.magazineluiza.com.br/ps5-slim',
      inStock: true
    },
    {
      id: 'off-4',
      merchantName: 'Mercado Livre Oficial',
      merchantLogo: '/logos/ml.svg',
      isOfficialStore: true,
      reputationScore: 4.7,
      cashPrice: 3649.00,
      installmentPrice: 3649.00,
      installmentsCount: 10,
      installmentValue: 364.90,
      shippingCost: 0,
      isFreeShipping: true,
      cashbackPercent: 0,
      affiliateUrl: 'https://www.mercadolivre.com.br/ps5-slim',
      inStock: true
    }
  ],
  priceHistory: {
    '30d': [
      { date: '2026-11-01', price: 3799 },
      { date: '2026-11-10', price: 3699 },
      { date: '2026-11-20', price: 3599 },
      { date: '2026-11-30', price: 3499 }
    ],
    '90d': [
      { date: '2026-09-01', price: 3999 },
      { date: '2026-10-01', price: 3899 },
      { date: '2026-11-01', price: 3799 },
      { date: '2026-11-30', price: 3499 }
    ],
    '180d': [
      { date: '2026-06-01', price: 4199 },
      { date: '2026-08-01', price: 3999 },
      { date: '2026-10-01', price: 3899 },
      { date: '2026-11-30', price: 3499 }
    ]
  }
};

// 1. SEO First: Geração Dinâmica de Metadados
export async function generateMetadata({
  params
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = MOCK_PRODUCT;
  const formattedMinPrice = product.minCashPrice.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  return {
    title: `${product.title} a partir de ${formattedMinPrice} com Frete Real | PricePulse`,
    description: `Compare o Preço Real Final (True-Cost) do ${product.title} entre as maiores lojas do Brasil. Histórico de 90 dias, alertas de preço e frete calculado para seu CEP.`,
    alternates: {
      canonical: `https://pricepulse.com.br/produto/${params.slug}`
    },
    openGraph: {
      title: `${product.title} - Menor Preço Garantido`,
      description: `Encontre ${product.title} com o melhor custo efetivo total nas lojas oficiais.`,
      images: [{ url: product.primaryImage }]
    }
  };
}

export default function CanonicalProductPDPPage({
  params
}: {
  params: { slug: string };
}) {
  const product = MOCK_PRODUCT;

  // 2. SEO First: Schema.org JSON-LD (Product & AggregateOffer) para Rich Snippets no Google
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: [product.primaryImage, ...product.galleryImages],
    description: `Comparador de preços para ${product.title}. Menor preço à vista e a prazo com cálculo de frete.`,
    brand: {
      '@type': 'Brand',
      name: product.brand
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.reviewScoreAvg.toString(),
      reviewCount: product.totalReviews.toString(),
      bestRating: '5',
      worstRating: '1'
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'BRL',
      lowPrice: product.minCashPrice.toString(),
      highPrice: product.maxCashPrice.toString(),
      offerCount: product.comparisonOffers.length.toString(),
      offers: product.comparisonOffers.map(offer => ({
        '@type': 'Offer',
        price: offer.cashPrice.toString(),
        priceCurrency: 'BRL',
        seller: {
          '@type': 'Organization',
          name: offer.merchantName
        },
        availability: offer.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: offer.affiliateUrl
      }))
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Schema.org JSON-LD Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. Header do Produto Canônico */}
      <ProductHeader
        title={product.title}
        brand={product.brand}
        category={product.category}
        primaryImage={product.primaryImage}
        galleryImages={product.galleryImages}
        reviewScoreAvg={product.reviewScoreAvg}
        totalReviews={product.totalReviews}
        thermometer={product.thermometer}
        discountFrom90dAvgPercent={product.discountFrom90dAvgPercent}
        specifications={product.specifications}
      />

      {/* 2. Buy Box Inteligente (True-Cost) */}
      <SmartBuyBox bestOffer={product.bestOffer} initialCep="01310-100" />

      {/* 3. Lista Comparativa de Lojas */}
      <MerchantComparisonTable offers={product.comparisonOffers} />

      {/* 4. Gráfico de Histórico de Preços & Detecção de Falsa Promoção */}
      <PriceHistoryChart
        history30d={product.priceHistory['30d']}
        history90d={product.priceHistory['90d']}
        history180d={product.priceHistory['180d']}
        currentMinPrice={product.minCashPrice}
        productTitle={product.title}
      />
    </main>
  );
}
