# 🏷️ BuscaRadar - Motor de Comparação de Preços & Descoberta de Ofertas

Um motor inteligente de busca, comparação e descoberta de ofertas no estilo **Buscapé / Zoom**, projetado estritamente com base nos princípios de **Entity Resolution**, **Custo Efetivo Total (CET)**, **Zero Alucinação** e **Filtros Anti-Fraude** definidos no [projeto.md](projeto.md).

---

## 🚀 Funcionalidades Principais

1. **Rigor de Correspondência (Entity Resolution):**
   - Normalização da consulta do usuário (Marca, Modelo, Voltagem, Capacidade e Estado).
   - Filtro estrito anti-acessórios: descarta capas, películas, peças de reposição e complementos que distorcem a comparação.
2. **Cálculo de Custo Efetivo Total (CET):**
   - Ordenação estrita pelo menor custo real:
     $$\text{Preço Efetivo} = \text{Preço Base} + \text{Frete Estimado} - \text{Cashback} - \text{Cupom Aplicável}$$
3. **Simulador de Frete por Região/CEP:**
   - Cálculo automático de fretes e prazos médios de entrega para todas as faixas de CEP brasileiras.
4. **Detecção de Anomalias e Filtro Anti-Fraude:**
   - Mediana dinâmica de preços entre lojas confiáveis.
   - Alerta `[⚠️ ALERTA DE PREÇO ATÍPICO]` para ofertas com mais de 40% de desconto em relação à mediana, identificando riscos de fraude, erro sistêmico de precificação ou anúncios suspeitos.
   - Distinção transparente entre Lojas Oficiais e Sellers Terceirizados (Marketplace).
5. **Insights do Especialista:**
   - Avaliação do momento de compra (*Em Queda*, *Na Média*, *Inflacionado*).
   - Pontos de atenção práticos (ex: voltagens incompatíveis 110V vs 220V, garantias).
   - Recomendação de compra fundamentada.
6. **Exportação Padronizada em Markdown:**
   - Botão para copiar instantaneamente o relatório no padrão exato especificado em [projeto.md](projeto.md).

---

## 📂 Estrutura do Projeto

```
marketplace/
├── core/
│   ├── __init__.py
│   ├── models.py              # Entidades: ProductEntity, Offer, ComparisonResult
│   ├── entity_resolution.py   # Resolução de entidades, voltagens, marcas e filtro de peças
│   ├── cet_calculator.py      # Cálculo da fórmula CET e estimativa por CEP
│   ├── anomaly_detector.py    # Cálculo de mediana, flag > 40% e insights do mercado
│   └── retrieval.py           # Agregador de busca (Mercado Livre + Redes Nacionais)
├── static/
│   ├── css/
│   │   └── style.css          # Estilos e animações
│   └── js/
│       └── app.js             # Lógica reativa da interface (busca, filtros, cópia de markdown)
├── templates/
│   └── index.html             # Interface web estilo Buscapé com Tailwind CSS
├── tests/
│   ├── __init__.py
│   ├── test_entity_resolution.py
│   ├── test_cet_calculator.py
│   ├── test_anomaly_detector.py
│   ├── test_retrieval.py
│   └── test_api.py
├── app.py                     # Servidor Flask e rotas da API REST
├── projeto.md                 # Especificação e diretrizes do motor
├── requirements.txt           # Dependências do projeto
└── README.md                  # Documentação completa
```

---

## 🛠️ Como Executar o Projeto

### 1. Pré-requisitos
- Python 3.10+ instalado.

### 2. Instalação das dependências
```bash
pip install -r requirements.txt
```

### 3. Execução dos Testes Automatizados
O projeto conta com 18 testes unitários e de integração cobrindo todas as regras de negócio:
```bash
python -m unittest discover tests -v
```

### 4. Inicialização do Servidor Web
```bash
python app.py
```
A aplicação estará disponível em `http://localhost:5000` (ou `http://127.0.0.1:5000`).

---

## 📡 Endpoints da API

- `GET /` — Interface web de usuário.
- `GET /api/search?q={termo}&cep={cep}` — Executa a resolução da entidade, busca paralela, cálculo de CET, detecção de anomalias e gera o relatório estruturado.
- `GET /api/shipping-estimate?cep={cep}&store={loja}` — Simula prazo e custo de frete baseado no CEP.
- `GET /api/health` — Verificação de saúde da aplicação.

---

## 📋 Exemplo de Saída Gerada (Formato projeto.md)

```markdown
### 🎯 Produto Identificado
**Geladeira Frost Free 400L Brastemp 110V**
*Especificações-chave consideradas:* Marca: Brastemp | Capacidade: 400L | Voltagem: 110V/127V | Estado: Novo

### 🏆 Veredito (Melhor Oferta)
* **Loja:** Amazon BR *(Vendido e entregue por: Amazon do Brasil)*
* **Preço à Vista (Pix/Boleto):** R$ 3.008,28
* **Preço Parcelado:** 10x de R$ 316,70 (Total: R$ 3.167,04)
* **Diferencial:** Frete Grátis / Cupom AMAZON100 (-R$ 100,00) / R$ 60,17 de Cashback
* **Custo Efetivo Total (CET):** **R$ 2.848,11**
* **Link Direto:** [Amazon BR](https://www.amazon.com.br)

### 📊 Comparativo de Lojas
| Loja / Seller | À Vista (Pix) | Parcelado | Frete / Obs | Custo Efetivo (CET) | Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Amazon BR (Oficial) | **R$ 3.008,28** | 10x R$ 316,70 | Frete Grátis / Cupom / Cashback | **R$ 2.848,11** | [Ver oferta](...) |
| Kabum (Oficial) | **R$ 2.790,95** | 10x R$ 310,11 | + R$ 24,90 frete | **R$ 2.750,00** | [Ver oferta](...) |
| Magalu (Oficial) | **R$ 2.974,37** | 10x R$ 323,30 | + R$ 24,90 frete | **R$ 2.860,04** | [Ver oferta](...) |
| MegaOfertasBR (Parceiro) | **R$ 1.346,00** | 3x R$ 527,84 | ⚠️ [PREÇO ATÍPICO] 57% abaixo da mediana | **R$ 1.346,00** | [Ver oferta](...) |

### 💡 Insights do Especialista
* **Análise de Histórico/Momento:** Momento excelente para compra! A melhor oferta legítima está 16.5% mais barata que a média do mercado.
* **Ponto de Atenção:** Atenção à Voltagem: Confirme a rede elétrica de sua residência (110V/127V).
* **Recomendação de Compra:** A melhor compra atual é na Amazon BR oferecendo a melhor relação entre segurança, preço e condições de pagamento.
```
