# 📐 PricePulse - Documento de Arquitetura de Software & Decisões Técnicas (Fase 1)

**Autor:** Principal Software Architect & Senior Full-Stack Engineer  
**Sistema:** PricePulse - Marketplace & Comparador de Preços Inteligente (Next-Gen)  
**Versão:** 1.0.0  

---

## 1. Visão Geral da Arquitetura

O **PricePulse** é projetado para operar sob o padrão de **Arquitetura Orientada a Eventos (EDA)** desacoplada, separando o caminho crítico de **Leitura de Ultra Baixa Latência (Read-Heavy / SEO-Driven)** do caminho assíncrono de **Ingestão e Deduplicação Contínua de Feeds (Write-Heavy / Event-Driven)**.

### 1.1 Diagrama de Arquitetura de Alto Nível (Mermaid.js)

```mermaid
flowchart TD
    subgraph Clients["Camada de Apresentação & Consumo"]
        UserBrowser["Navegador do Usuário / Web & Mobile"]
        SEOBots["Googlebot / Motores de Busca (SEO)"]
    end

    subgraph Edge["Camada de Borda & Cache Global (Cloudflare / Edge)"]
        CDN["Cloudflare Edge Network"]
        WAF["WAF & Anti-Bot Rate Limiting"]
    end

    subgraph FrontendApp["Frontend Server-Side (Next.js 14+ App Router)"]
        NextServer["Next.js Node.js Server (SSR / ISR)"]
        NextCache["Next.js Data Cache / ISR (Stale-While-Revalidate)"]
    end

    subgraph APILayer["Camada de Serviços & APIs (NestJS)"]
        APIGateway["NestJS API Gateway / BFF"]
        SearchService["Catalog & Faceted Search Service"]
        PricingService["True-Cost Engine (Preço + Frete + Cashback)"]
        AlertService["Price Alert & Notification Service"]
    end

    subgraph CacheAndFastRead["Camada de Leitura Otimizada & Cache"]
        RedisCluster["Redis 7 Cluster (Sessões, Rate Limit, Cache de Preços)"]
        TypesenseEngine["Typesense Cluster (Busca Facetada in-Memory <10ms)"]
    end

    subgraph DataStorage["Camada de Persistência Transacional & Vetorial"]
        PostgresMaster["PostgreSQL 16 Primary (OLTP + pgvector)"]
        PostgresReplica["PostgreSQL 16 Read Replica"]
        TimescalePartitions["Tabelas Particionadas de Histórico (PriceHistory)"]
    end

    subgraph IngestionPipeline["Pipeline Assíncrono de Ingestão & Matching"]
        FeedSources["Feeds Parceiros (XML, CSV, APIs, Scraping)"]
        QueueBroker["BullMQ / Redis Streams (Filas de Ingestão & Workers)"]
        DLQ["Dead Letter Queue (DLQ - Feeds Corrompidos)"]
        IngestionWorker["Worker de Normalização & Regex"]
        EmbeddingWorker["Worker de Vetorização & Cosine Matching (pgvector)"]
        QuarantineWorker["Worker de Quarentena Anti-Fraude & Anomalias"]
    end

    %% Fluxos de Usuário e SEO
    UserBrowser -->|HTTPS / Tráfego Web| WAF
    SEOBots -->|Indexação SSR| WAF
    WAF --> CDN
    CDN --> NextServer
    NextServer --> NextCache
    NextServer -->|GraphQL / REST Interno| APIGateway

    %% Fluxos da API
    APIGateway --> SearchService
    APIGateway --> PricingService
    APIGateway --> AlertService

    SearchService -->|Busca instantânea <10ms| TypesenseEngine
    PricingService -->|Consulta cache de frete e cotação| RedisCluster
    PricingService -->|Leitura de ofertas ativas| PostgresReplica
    SearchService -->|Fallback e dados enriquecidos| PostgresReplica

    %% Sincronização e Ingestão
    FeedSources -->|Pull / Webhooks diários| QueueBroker
    QueueBroker --> IngestionWorker
    IngestionWorker -->|Falha catastrófica de parsing| DLQ
    IngestionWorker --> EmbeddingWorker
    EmbeddingWorker -->|Verificação EAN / Cosseno pgvector| PostgresMaster
    EmbeddingWorker --> QuarantineWorker
    QuarantineWorker -->|Gravação de Ofertas & Histórico| PostgresMaster
    PostgresMaster -.->|Replicação Streaming| PostgresReplica
    PostgresMaster -->|CDC / Evento de Atualização| TypesenseEngine
    QuarantineWorker -->|Disparo de Alertas de Queda de Preço| AlertService
```

---

## 2. Justificativa Técnica das Escolhas de Stack

### 2.1 Frontend: Next.js (App Router), TypeScript, Tailwind CSS, Shadcn/UI
- **Core Web Vitals & SEO (SSR / ISR):** Em agregadores de compras, >70% do tráfego orgânico vem de pesquisas Google por termos como `"comprar [produto] menor preço"`. O Next.js com App Router permite renderização estática incremental (**ISR**) com `revalidate = 300` (5 minutos), entregando páginas pré-renderizadas com **TTFB < 50ms** e Schema.org (`Product` e `AggregateOffer` em JSON-LD) diretamente no payload HTML inicial.
- **Micro-frontends / Componentes:** Tailwind CSS + Shadcn/UI garantem um bundle CSS atômico sem runtime overhead, mantendo o *First Contentful Paint (FCP)* e *Largest Contentful Paint (LCP)* na faixa verde do Google Lighthouse.

### 2.2 Backend / API: Node.js com NestJS e TypeScript
- **Ecossistema Unificado:** Compartilhamento direto de DTOs, schemas de validação (`zod` / `class-validator`) e tipos entre backend e frontend.
- **Arquitetura Modular Enterprise:** NestJS implementa nativamente Dependency Injection, Guards (autenticação e RBAC), Interceptors (logging, métricas Prometheus e caching) e Exception Filters.
- **I/O Não Bloqueante e Workers:** O Node.js possui excelente desempenho em chamadas HTTP assíncronas concorrentes (cotação de APIs de frete e envio de webhooks). Para rotas de altíssimo tráfego, o adapter **Fastify** substitui o Express padrão, garantindo até 30.000 req/s por instância.

### 2.3 Banco de Dados & Armazenamento Especializado

#### A. PostgreSQL 16 com `pgvector`
- **Por que não um banco vetorial isolado (ex: Pinecone / Milvus)?**  
  Manter vetores de embeddings dentro do PostgreSQL via `pgvector` elimina o problema de consistência eventual e necessidade de transações distribuídas (2PC). Um único `INSERT` ou `UPDATE` transacional atualiza os dados relacionais do produto e seu embedding de 1536 dimensões (OpenAI text-embedding-3-small) ou 768 dimensões (nomic-embed-text).
- **Índice HNSW (Hierarchical Navigable Small World):** Utilizado sobre o vetor de características (`vector_cosine_ops`), permitindo buscas de similaridade semântica em menos de 15ms em coleções com milhões de vetores.

#### B. Typesense (Motor de Busca Facetada e Autocomplete)
- **Vantagem sobre Elasticsearch:** Typesense é escrito em C++, consome uma fração da memória RAM do Elasticsearch (sem o overhead de JVM e garbage collector pause), é construído nativamente com algoritmos de tolerância a erros de digitação (typo-tolerance) e ranqueamento por relevância com campos numéricos ponderados (preço, reputação, popularidade).
- **Indexação Instantânea:** O pipeline assíncrono sincroniza os produtos alterados em lotes para o Typesense via Outbox Pattern.

#### C. Redis 7 Cluster
- **Cache de True-Cost & Frete:** Cotações de frete por faixa de CEP (ex: primeiros 5 dígitos do CEP) são cacheadas com TTL de 24 horas, evitando milhares de requisições desnecessárias a Correios e transportadoras.
- **Proteção contra Cache Stampede:** Uso de Mutex distribuído via Redlock ou algoritmo probabilístico *XFetch (Early Expiration)*.
- **Rate Limiting:** Implementado via Token Bucket em scripts Lua atômicos para proteger a API de abuso.

#### D. Particionamento Nativo de Séries Temporais (`PriceHistory`)
- Históricos de preços geram centenas de milhões de registros por ano. A tabela `price_histories` é particionada por mês (`RANGE (recorded_at)`), viabilizando exclusão instantânea de partições antigas (*drop partition* sem lock) e *Partition Pruning* em consultas de 30/90/180 dias.

---

## 3. Estratégia de Resiliência e Tráfego

| Componente | Mecanismo de Resiliência | Estratégia de Fallback |
| :--- | :--- | :--- |
| **Integração de Feeds Parceiros** | Circuit Breaker (opossum) + Exponential Backoff | Isolamento da loja no estado 'DEGRADED', notificação para equipe de dados e DLQ |
| **API de Frete Externo** | Timeout agressivo de 800ms + Circuit Breaker | Fallback para tabela de frete médio regional estimada por histórico de CEP |
| **Typesense (Busca)** | Healthcheck com auto-failover | Fallback temporário para busca relacional com `pg_trgm` e `ILIKE` no PostgreSQL Read Replica |
| **Embeddings por IA** | Fila BullMQ com concurrency control e rate-limit do provedor | Fallback para correspondência determinística por EAN/GTIN e N-Gram token similarity |
