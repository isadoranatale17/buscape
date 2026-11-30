import os
from dataclasses import asdict
from flask import Flask, render_template, request, jsonify
from core.retrieval import OfferRetriever
from core.cet_calculator import CETCalculator
from core.models import ComparisonResult, Offer

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "marketplace-secret-dev-key")

def format_currency_brl(val: float) -> str:
    """Formata valor float para moeda brasileira R$ 1.234,56."""
    return f"R$ {val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")

def generate_markdown_report(result: ComparisonResult) -> str:
    """Gera o relatório estritamente no formato exigido pelo projeto.md."""
    entity = result.entity
    best = result.best_offer

    lines = []
    lines.append("### 🎯 Produto Identificado")
    lines.append(f"**{entity.canonical_name}**")
    specs_str = " | ".join(entity.key_specs) if entity.key_specs else "Especificações padrão da categoria"
    lines.append(f"*Especificações-chave consideradas:* {specs_str}\n")

    lines.append("### 🏆 Veredito (Melhor Oferta)")
    if best:
        seller_label = f"Vendido e entregue por: {best.seller}" if best.seller else "Loja Oficial"
        lines.append(f"* **Loja:** {best.store_name} *({seller_label})*")
        lines.append(f"* **Preço à Vista (Pix/Boleto):** {format_currency_brl(best.cash_price)}")
        lines.append(f"* **Preço Parcelado:** {best.installments_count}x de {format_currency_brl(best.installment_value)} (Total: {format_currency_brl(best.installment_price)})")
        
        diffs = []
        if best.shipping_free or best.shipping_cost == 0:
            diffs.append("Frete Grátis")
        elif best.shipping_cost > 0:
            diffs.append(f"Frete: {format_currency_brl(best.shipping_cost)}")
            
        if best.coupon_code and best.coupon_amount > 0:
            diffs.append(f"Cupom {best.coupon_code} (-{format_currency_brl(best.coupon_amount)})")
        if best.cashback_amount > 0:
            diffs.append(f"{format_currency_brl(best.cashback_amount)} de Cashback")
            
        diff_str = " / ".join(diffs) if diffs else "Melhor Custo Efetivo Total (CET)"
        lines.append(f"* **Diferencial:** {diff_str}")
        lines.append(f"* **Custo Efetivo Total (CET):** **{format_currency_brl(best.effective_price)}**")
        lines.append(f"* **Link Direto:** [{best.store_name}]({best.direct_url})\n")
    else:
        lines.append("*Nenhuma oferta válida encontrada.*\n")

    lines.append("### 📊 Comparativo de Lojas")
    lines.append("| Loja / Seller | À Vista (Pix) | Parcelado | Frete / Obs | Custo Efetivo (CET) | Link |")
    lines.append("| :--- | :--- | :--- | :--- | :--- | :--- |")

    for o in result.all_offers:
        seller_type = "Oficial" if o.is_official_seller else "Parceiro"
        loja_col = f"{o.store_name} ({seller_type})"
        vista_col = f"**{format_currency_brl(o.cash_price)}**"
        parc_col = f"{o.installments_count}x {format_currency_brl(o.installment_value)}"
        
        obs_parts = []
        if o.is_anomaly:
            obs_parts.append(f"⚠️ [PREÇO ATÍPICO] {o.anomaly_reason}")
        if o.shipping_free or o.shipping_cost == 0:
            obs_parts.append("Frete Grátis")
        else:
            obs_parts.append(f"+ {format_currency_brl(o.shipping_cost)} frete")
            
        if o.coupon_code:
            obs_parts.append(f"Cupom: {o.coupon_code}")
        if o.cashback_amount > 0:
            obs_parts.append(f"Cashback {format_currency_brl(o.cashback_amount)}")
            
        obs_col = " / ".join(obs_parts)
        cet_col = f"**{format_currency_brl(o.effective_price)}**"
        link_col = f"[Ver oferta]({o.direct_url})"
        
        lines.append(f"| {loja_col} | {vista_col} | {parc_col} | {obs_col} | {cet_col} | {link_col} |")

    lines.append("\n### 💡 Insights do Especialista")
    lines.append(f"* **Análise de Histórico/Momento:** {result.price_status_description}")
    for pt in result.attention_points:
        lines.append(f"* **Ponto de Atenção:** {pt}")
    lines.append(f"* **Recomendação de Compra:** {result.purchase_recommendation}")

    return "\n".join(lines)


@app.route("/")
def index():
    """Página principal da interface web."""
    return render_template("index.html")


@app.route("/api/search", methods=["GET"])
def api_search():
    """
    Endpoint principal de busca e comparação.
    Query params:
    - q: Termo de busca (ex: 'geladeira frost free 400l brastemp 110v')
    - cep: CEP de destino para cálculo de frete (opcional)
    """
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"error": "Parâmetro 'q' (termo de busca) é obrigatório."}), 400

    cep = request.args.get("cep", "").strip() or None

    try:
        comparison_res = OfferRetriever.execute_comparison(query=query, cep=cep)
        markdown_text = generate_markdown_report(comparison_res)

        # Converter dataclasses para dict
        offers_data = []
        for o in comparison_res.all_offers:
            d = asdict(o)
            d["cash_price_formatted"] = format_currency_brl(o.cash_price)
            d["installment_value_formatted"] = format_currency_brl(o.installment_value)
            d["installment_price_formatted"] = format_currency_brl(o.installment_price)
            d["shipping_cost_formatted"] = "Grátis" if (o.shipping_free or o.shipping_cost == 0) else format_currency_brl(o.shipping_cost)
            d["effective_price_formatted"] = format_currency_brl(o.effective_price)
            d["cashback_formatted"] = format_currency_brl(o.cashback_amount)
            d["coupon_formatted"] = format_currency_brl(o.coupon_amount)
            offers_data.append(d)

        best_offer_data = None
        if comparison_res.best_offer:
            best_offer_data = asdict(comparison_res.best_offer)
            best_offer_data["cash_price_formatted"] = format_currency_brl(comparison_res.best_offer.cash_price)
            best_offer_data["installment_value_formatted"] = format_currency_brl(comparison_res.best_offer.installment_value)
            best_offer_data["installment_price_formatted"] = format_currency_brl(comparison_res.best_offer.installment_price)
            best_offer_data["shipping_cost_formatted"] = "Grátis" if (comparison_res.best_offer.shipping_free or comparison_res.best_offer.shipping_cost == 0) else format_currency_brl(comparison_res.best_offer.shipping_cost)
            best_offer_data["effective_price_formatted"] = format_currency_brl(comparison_res.best_offer.effective_price)
            best_offer_data["cashback_formatted"] = format_currency_brl(comparison_res.best_offer.cashback_amount)
            best_offer_data["coupon_formatted"] = format_currency_brl(comparison_res.best_offer.coupon_amount)

        return jsonify({
            "success": True,
            "entity": asdict(comparison_res.entity),
            "best_offer": best_offer_data,
            "all_offers": offers_data,
            "median_price": comparison_res.median_price,
            "median_price_formatted": format_currency_brl(comparison_res.median_price),
            "anomaly_count": comparison_res.anomaly_count,
            "price_status": comparison_res.price_status,
            "price_status_description": comparison_res.price_status_description,
            "attention_points": comparison_res.attention_points,
            "purchase_recommendation": comparison_res.purchase_recommendation,
            "markdown_report": markdown_text
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/shipping-estimate", methods=["GET"])
def api_shipping():
    """Calcula estimativa de frete por CEP."""
    cep = request.args.get("cep", "").strip()
    store = request.args.get("store", "Geral").strip()
    res = CETCalculator.estimate_shipping_by_cep(cep, store)
    res["cost_formatted"] = format_currency_brl(res["cost"])
    return jsonify(res)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "service": "Antigravity Price Comparison Engine"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    debug_mode = os.environ.get("FLASK_DEBUG", "0") in ("true", "1")
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
