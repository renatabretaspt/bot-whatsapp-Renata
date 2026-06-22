import os
from openai import OpenAI
from app.utils.logger import logger

class AIFormatter:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")
        self.client = None
        if self.api_key and "seu_token" not in self.api_key:
             try:
                 self.client = OpenAI(api_key=self.api_key)
             except Exception as e:
                 logger.error(f"Erro ao inicializar cliente OpenAI: {e}")

    def generate_whatsapp_post(self, product_data: dict) -> str:
        """Uses OpenAI GPT models to format the product into a high-converting, styled WhatsApp offer message."""
        if not self.client:
            return self._fallback_formatter(product_data)

        prompt = (
            "Escreva uma mensagem de WhatsApp persuasiva em português detalhando a oferta abaixo.\n"
            "Siga rigorosamente estas regras:\n"
            "- Use emojis atraentes de fita/fogo/desconto.\n"
            "- Inclua o título curto e chamativo em caixa alta (ex: 🔥 SUPER PROMOÇÃO).\n"
            "- Mostre de forma clara o preço De (anterior) e Por (atual).\n"
            "- Destaque o percentual de desconto.\n"
            "- Liste até 3 características principais do produto em formato de lista rápida (bullets).\n"
            "- Exiba a avaliação e quantidade de vendas reais se fornecido.\n"
            "- Conclua com uma chamada forte compre agora seguida exatamente pelo link fornecido.\n"
            "- NÃO invente e NÃO adicione informações que não estão aqui.\n\n"
            "Dados do Produto:\n"
            f"- Nome: {product_data.get('name')}\n"
            f"- Marketplace: {product_data.get('marketplace')}\n"
            f"- Preço Atual: R$ {product_data.get('current_price'):.2f}\n"
            f"- Preço Anterior: R$ {product_data.get('previous_price', 0):.2f}\n"
            f"- Desconto: {product_data.get('discount_percentage') or 0:.1f}%\n"
            f"- Avaliação: {product_data.get('rating', 'N/A')}\n"
            f"- Vendas: {product_data.get('sales_count', 'N/A')}\n"
            f"- Link de Compra: {product_data.get('link')}\n"
        )

        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "Você é um especialista em redação de ofertas de e-commerce brasileiras e canais de promoção."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                max_tokens=350,
                timeout=12
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"Erro ao chamar OpenAI para gerar post de WhatsApp: {e}. Usando template alternativo padrão.")
            return self._fallback_formatter(product_data)

    def generate_short_title(self, full_title: str) -> str:
        """Condenses long messy marketplace titles into short highly readable clean product names."""
        if not self.client:
            return full_title[:45] + "..." if len(full_title) > 45 else full_title

        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "Você é especialista em identificar o nome real do produto e encurtá-lo para manchetes de ofertas de até 6 palavras. Retorne apenas o nome limpo do produto."},
                    {"role": "user", "content": f"Encurte este título longo mantendo a marca/modelo principal: {full_title}"}
                ],
                temperature=0.3,
                max_tokens=25,
                timeout=8
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"Erro chamando OpenAI para encurtar título: {e}")
            return full_title[:45] + "..." if len(full_title) > 45 else full_title

    def _fallback_formatter(self, product: dict) -> str:
        """High-quality fallback template to construct premium posts without active OpenAI keys."""
        old_price = product.get('previous_price')
        old_price_txt = f"De: ~~R$ {old_price:.2f}~~\n" if old_price else ""
        
        return (
            f"🔥 *OFERTA IMPERDÍVEL* no *{product.get('marketplace').upper()}*\n\n"
            f"📦 *{product.get('name')}*\n\n"
            f"{old_price_txt}"
            f"💰 *Por apenas: R$ {product.get('current_price'):.2f}*\n"
            f"💸 *Desconto incrível de {product.get('discount_percentage') or 0:.1f}%!*\n\n"
            f"⭐ Avaliação: {product.get('rating', '4.7')} / 5.0\n"
            f"🚚 Oportunidade com estoque altamente rotativo.\n\n"
            f"🛒 *Compre com facilidade no link oficial:*\n"
            f"{product.get('link')}"
        )
