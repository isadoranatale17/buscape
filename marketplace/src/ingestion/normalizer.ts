import { ExtractedAttributes } from './types';

export class AttributeNormalizer {
  private static readonly BRANDS = [
    'Apple', 'Samsung', 'LG', 'Sony', 'Motorola', 'Xiaomi', 'Dell',
    'Lenovo', 'HP', 'Acer', 'Asus', 'Brastemp', 'Electrolux', 'Consul',
    'Midea', 'Panasonic', 'Philco', 'Mondial', 'Britânia', 'PlayStation', 'Xbox'
  ];

  private static readonly ACCESSORY_PATTERNS = [
    /\bcapa\b/i, /\bcapinha\b/i, /\bcase\b/i, /\bpel[íi]cula\b/i,
    /\bsuporte\b/i, /\bcabo\b/i, /\bcarregador\b(?!.*kit)/i,
    /\badaptador\b/i, /\bgaveta\b/i, /\bprateleira\b/i,
    /\bpe[çc]a de reposi[çc][ãa]o\b/i, /\bborracha de veda[çc][ãa]o\b/i
  ];

  /**
   * Normaliza o texto e extrai os atributos determinísticos
   */
  public static extract(title: string, description: string = ''): ExtractedAttributes {
    const combinedText = `${title} ${description}`.trim();

    // 1. Detecção de acessório (Anti-Mismatch)
    const isAccessory = this.ACCESSORY_PATTERNS.some(pattern => pattern.test(combinedText));

    // 2. Extração de Marca
    const brand = this.BRANDS.find(b =>
      new RegExp(`\\b${b}\\b`, 'i').test(combinedText)
    );

    // 3. Extração de Voltagem
    let voltage: '110V' | '220V' | 'BIVOLT' | undefined;
    if (/\bbivolt\b/i.test(combinedText)) {
      voltage = 'BIVOLT';
    } else if (/\b220\s*v(olts?)?\b/i.test(combinedText)) {
      voltage = '220V';
    } else if (/\b(110|127)\s*v(olts?)?\b/i.test(combinedText)) {
      voltage = '110V';
    }

    // 4. Extração de Capacidade (Armazenamento, Litros, Polegadas)
    let capacity: string | undefined;
    const storageMatch = combinedText.match(/\b(\d{1,4})\s*(gb|tb)\b/i);
    const literMatch = combinedText.match(/\b(\d{2,4})\s*(l|litros?)\b/i);
    const inchMatch = combinedText.match(/\b(\d{2,3})\s*(["']|polegadas?|pol)\b/i);

    if (storageMatch) {
      capacity = `${storageMatch[1]}${storageMatch[2].toUpperCase()}`;
    } else if (literMatch) {
      capacity = `${literMatch[1]}L`;
    } else if (inchMatch) {
      capacity = `${inchMatch[1]}"`;
    }

    // 5. Título normalizado para geração de tokens de busca
    const normalizedTitle = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      brand,
      capacity,
      voltage,
      isAccessory,
      normalizedTitle
    };
  }
}
