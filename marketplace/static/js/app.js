// Frontend logic for BuscaRadar Engine

document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("search-form");
    const searchInput = document.getElementById("search-input");
    const cepInput = document.getElementById("cep-input");
    const welcomeState = document.getElementById("welcome-state");
    const loadingState = document.getElementById("loading-state");
    const resultsContainer = document.getElementById("results-container");
    const quickChips = document.querySelectorAll(".quick-chip");
    const filterTabs = document.querySelectorAll(".filter-tab");
    const btnCopyMd = document.getElementById("btn-copy-md");

    let currentComparisonData = null;
    let currentFilter = "all";

    // Handle quick chip clicks
    quickChips.forEach(chip => {
        chip.addEventListener("click", () => {
            const query = chip.getAttribute("data-query");
            searchInput.value = query;
            executeSearch(query, cepInput.value.trim());
        });
    });

    // Handle form submit
    searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        const cep = cepInput.value.trim();
        if (query) {
            executeSearch(query, cep);
        }
    });

    // Handle filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            filterTabs.forEach(t => {
                t.classList.remove("active", "bg-slate-900", "text-white");
                t.classList.add("bg-slate-100", "text-slate-700");
            });
            tab.classList.add("active", "bg-slate-900", "text-white");
            tab.classList.remove("bg-slate-100", "text-slate-700");
            
            currentFilter = tab.getAttribute("data-filter");
            renderOffersTable(currentComparisonData.all_offers, currentFilter);
        });
    });

    // Handle copy markdown
    btnCopyMd.addEventListener("click", () => {
        const mdText = document.getElementById("markdown-output").innerText;
        navigator.clipboard.writeText(mdText).then(() => {
            const originalHTML = btnCopyMd.innerHTML;
            btnCopyMd.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i> <span>Copiado com Sucesso!</span>';
            setTimeout(() => {
                btnCopyMd.innerHTML = originalHTML;
            }, 2500);
        });
    });

    // Execute API search
    async function executeSearch(query, cep) {
        welcomeState.classList.add("hidden");
        resultsContainer.classList.add("hidden");
        loadingState.classList.remove("hidden");

        try {
            let url = `/api/search?q=${encodeURIComponent(query)}`;
            if (cep) {
                url += `&cep=${encodeURIComponent(cep)}`;
            }

            const response = await fetch(url);
            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.error || "Erro ao realizar busca de ofertas.");
                loadingState.classList.add("hidden");
                welcomeState.classList.remove("hidden");
                return;
            }

            currentComparisonData = data;
            renderResults(data);

            loadingState.classList.add("hidden");
            resultsContainer.classList.remove("hidden");

            // Scroll to results
            resultsContainer.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (err) {
            console.error("Search error:", err);
            alert("Falha na conexão com o motor de comparação.");
            loadingState.classList.add("hidden");
            welcomeState.classList.remove("hidden");
        }
    }

    // Render all results
    function renderResults(data) {
        const entity = data.entity;
        const best = data.best_offer;

        // 1. Identified Product
        document.getElementById("prod-canonical-name").textContent = entity.canonical_name;
        document.getElementById("prod-category").textContent = entity.category;
        document.getElementById("prod-condition").textContent = `Estado: ${entity.condition}`;

        const specsContainer = document.getElementById("prod-specs-pills");
        specsContainer.innerHTML = "";
        entity.key_specs.forEach(spec => {
            const pill = document.createElement("span");
            pill.className = "text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg border border-slate-200";
            pill.textContent = spec;
            specsContainer.appendChild(pill);
        });

        // Median and Anomalies
        document.getElementById("median-price-val").textContent = data.median_price_formatted;
        const anomalyBadge = document.getElementById("anomaly-summary-badge");
        if (data.anomaly_count > 0) {
            anomalyBadge.className = "text-xs text-rose-600 font-bold flex items-center gap-1";
            anomalyBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${data.anomaly_count} oferta(s) atípica(s) detectada(s)`;
        } else {
            anomalyBadge.className = "text-xs text-emerald-600 font-medium";
            anomalyBadge.textContent = "Preços consistentes no mercado";
        }

        // 2. Veredito (Melhor Oferta)
        if (best) {
            document.getElementById("verdict-store").innerHTML = `${best.store_name} ${best.is_official_seller ? '<i class="fa-solid fa-circle-check text-blue-500 text-sm" title="Loja Oficial Verificada"></i>' : ''}`;
            document.getElementById("verdict-seller").innerHTML = `<i class="fa-solid fa-store text-emerald-600"></i> ${best.seller}`;
            document.getElementById("verdict-cash-price").textContent = best.cash_price_formatted;
            document.getElementById("verdict-installment").textContent = `${best.installments_count}x de ${best.installment_value_formatted} (Total: ${best.installment_price_formatted})`;
            document.getElementById("verdict-cet-price").textContent = best.effective_price_formatted;
            document.getElementById("verdict-link").href = best.direct_url;

            const diffParts = [];
            if (best.shipping_free || best.shipping_cost === 0) {
                diffParts.push("Frete Grátis");
            } else {
                diffParts.push(`Frete ${best.shipping_cost_formatted}`);
            }
            if (best.coupon_code) {
                diffParts.push(`Cupom ${best.coupon_code}`);
            }
            if (best.cashback_amount > 0) {
                diffParts.push(`${best.cashback_formatted} Cashback`);
            }
            document.getElementById("verdict-differential").innerHTML = `<i class="fa-solid fa-check-circle"></i> ${diffParts.join(" • ")}`;
        }

        // 3. Table of Offers
        renderOffersTable(data.all_offers, currentFilter);

        // 4. Insights do Especialista
        renderInsights(data);

        // 5. Markdown Report
        document.getElementById("markdown-output").textContent = data.markdown_report;
    }

    // Render offers table with filter
    function renderOffersTable(offers, filter) {
        const tbody = document.getElementById("offers-tbody");
        tbody.innerHTML = "";

        let filtered = offers;
        if (filter === "official") {
            filtered = offers.filter(o => o.is_official_seller);
        } else if (filter === "free-shipping") {
            filtered = offers.filter(o => o.shipping_free || o.shipping_cost === 0);
        } else if (filter === "safe-only") {
            filtered = offers.filter(o => !o.is_anomaly);
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400 text-xs">Nenhuma oferta atende aos filtros selecionados.</td></tr>`;
            return;
        }

        filtered.forEach((offer, idx) => {
            const tr = document.createElement("tr");
            tr.className = `hover:bg-slate-50 transition border-b border-slate-100 ${offer.is_anomaly ? 'bg-rose-50/40' : ''}`;

            // Loja / Seller
            const sellerBadge = offer.is_official_seller
                ? '<span class="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded ml-1">Oficial</span>'
                : '<span class="text-[10px] bg-slate-100 text-slate-600 font-medium px-1.5 py-0.5 rounded ml-1">Parceiro</span>';

            // Observações / Benefícios
            const benefits = [];
            if (offer.coupon_code) {
                benefits.push(`<span class="text-[10px] bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded">Cupom: ${offer.coupon_code}</span>`);
            }
            if (offer.cashback_amount > 0) {
                benefits.push(`<span class="text-[10px] bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded">+${offer.cashback_formatted} Volta</span>`);
            }
            const benefitsHTML = benefits.length > 0 ? benefits.join(" ") : '<span class="text-slate-400 text-xs">-</span>';

            // Anomalia
            let anomalyWarningHTML = "";
            if (offer.is_anomaly) {
                anomalyWarningHTML = `
                    <div class="mt-1 text-[11px] text-rose-700 font-bold flex items-center gap-1 anomaly-alert-badge">
                        <i class="fa-solid fa-triangle-exclamation text-rose-600"></i>
                        <span>[⚠️ PREÇO ATÍPICO] ${offer.anomaly_reason}</span>
                    </div>
                `;
            }

            tr.innerHTML = `
                <td class="py-3.5 px-4 font-semibold text-slate-900">
                    <div class="flex items-center gap-1.5">
                        <span>${offer.store_name}</span>
                        ${sellerBadge}
                    </div>
                    <div class="text-[11px] text-slate-500 font-normal truncate max-w-xs">${offer.seller}</div>
                    ${anomalyWarningHTML}
                </td>
                <td class="py-3.5 px-4 font-bold text-slate-900">${offer.cash_price_formatted}</td>
                <td class="py-3.5 px-4 text-xs text-slate-600">
                    <div>${offer.installments_count}x de ${offer.installment_value_formatted}</div>
                    <div class="text-[10px] text-slate-400">Total: ${offer.installment_price_formatted}</div>
                </td>
                <td class="py-3.5 px-4 text-xs text-slate-700">
                    <div class="font-medium ${offer.shipping_free ? 'text-emerald-600 font-bold' : ''}">
                        ${offer.shipping_cost_formatted}
                    </div>
                    <div class="text-[10px] text-slate-400">${offer.shipping_time_days} dias úteis</div>
                </td>
                <td class="py-3.5 px-4">${benefitsHTML}</td>
                <td class="py-3.5 px-4 bg-amber-50/50">
                    <span class="font-black text-emerald-700 text-base">${offer.effective_price_formatted}</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                    <a href="${offer.direct_url}" target="_blank" rel="noopener noreferrer"
                        class="inline-block bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg transition shadow-sm">
                        Ver oferta
                    </a>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Render insights
    function renderInsights(data) {
        // Market status badge
        const badgeContainer = document.getElementById("market-status-badge");
        if (data.price_status === "em_queda") {
            badgeContainer.innerHTML = '<span class="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full"><i class="fa-solid fa-arrow-trend-down mr-1"></i> Preço em Queda (Excelente Momento)</span>';
        } else if (data.price_status === "inflacionado") {
            badgeContainer.innerHTML = '<span class="bg-rose-100 text-rose-800 text-xs font-black px-3 py-1 rounded-full"><i class="fa-solid fa-arrow-trend-up mr-1"></i> Preço Inflacionado (Aguarde Promoções)</span>';
        } else {
            badgeContainer.innerHTML = '<span class="bg-slate-100 text-slate-800 text-xs font-black px-3 py-1 rounded-full"><i class="fa-solid fa-minus mr-1"></i> Preço na Média Histórica</span>';
        }

        document.getElementById("market-status-desc").textContent = data.price_status_description;

        // Attention points list
        const pointsList = document.getElementById("attention-points-list");
        pointsList.innerHTML = "";
        data.attention_points.forEach(point => {
            const li = document.createElement("li");
            li.className = "flex items-start gap-2 leading-tight";
            li.innerHTML = `<i class="fa-solid fa-circle-dot text-amber-500 text-[10px] mt-1 shrink-0"></i> <span>${point}</span>`;
            pointsList.appendChild(li);
        });

        // Recommendation text
        document.getElementById("purchase-rec-text").textContent = data.purchase_recommendation;
    }
});
