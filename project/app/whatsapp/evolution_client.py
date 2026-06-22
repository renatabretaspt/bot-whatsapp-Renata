import requests
import os
from app.utils.logger import logger

class EvolutionClient:
    def __init__(self, api_url: str = None, api_key: str = None, instance_name: str = None):
        self.api_url = api_url or os.getenv("EVOLUTION_API_URL")
        self.api_key = api_key or os.getenv("EVOLUTION_API_KEY")
        self.instance_name = instance_name or os.getenv("WHATSAPP_INSTANCE", "tracker_instance")
        
        # Clean URLs
        if self.api_url and self.api_url.endswith("/"):
            self.api_url = self.api_url[:-1]

    def _get_headers(self) -> dict:
        return {
            "apikey": self.api_key,
            "Content-Type": "application/json"
        }

    def check_instance_status(self) -> bool:
         """Check if instance is fully connected and active on Evolution API."""
         if not self.api_url or not self.api_key:
              logger.error("Credenciais da Evolution API incompletas.")
              return False
              
         url = f"{self.api_url}/instance/connectionState/{self.instance_name}"
         try:
              response = requests.get(url, headers=self._get_headers(), timeout=10)
              if response.status_code == 200:
                   data = response.json()
                   return data.get("instance", {}).get("state") == "open"
              return False
         except Exception as e:
              logger.error(f"Erro ao consultar status da instância: {e}")
              return False

    def fetch_qr_code(self) -> str:
         """Generates pairing QR Code string for WhatsApp connection if disconnected."""
         url = f"{self.api_url}/instance/connect/{self.instance_name}"
         try:
              response = requests.get(url, headers=self._get_headers(), timeout=10)
              if response.status_code == 200:
                   return response.json().get("code", "")
              return ""
         except Exception as e:
              logger.error(f"Erro ao buscar QR Code da instância: {e}")
              return ""

    def send_text_message(self, group_id: str, message: str) -> bool:
        """Sends clean formatted text message to a WhatsApp group."""
        url = f"{self.api_url}/message/sendText/{self.instance_name}"
        payload = {
            "number": group_id,
            "options": {
                "delay": 1200,
                "presence": "composing",
                "linkPreview": True
            },
            "text": message
        }
        try:
            response = requests.post(url, headers=self._get_headers(), json=payload, timeout=15)
            if response.status_code in [200, 201]:
                logger.info(f"Mensagem enviada com sucesso para o grupo: {group_id}")
                return True
            logger.error(f"Erro ao enviar texto para o grupo {group_id}: {response.text}")
            return False
        except Exception as e:
            logger.error(f"Exceção disparada no envio de texto: {e}")
            return False

    def send_image_message(self, group_id: str, image_url: str, caption: str) -> bool:
        """Sends an offer image along with message caption to a WhatsApp group."""
        if not image_url:
            # Fallback to sending text if product is missing image
            return self.send_text_message(group_id, caption)
            
        url = f"{self.api_url}/message/sendMedia/{self.instance_name}"
        payload = {
            "number": group_id,
            "mediaMessage": {
                "mediatype": "image",
                "media": image_url,
                "caption": caption
            }
        }
        try:
            response = requests.post(url, headers=self._get_headers(), json=payload, timeout=20)
            if response.status_code in [200, 201]:
                logger.info(f"Imagem enviada com sucesso com legenda para o grupo: {group_id}")
                return True
            logger.error(f"Falha de API ao enviar imagem para {group_id}: {response.text}")
            # Try plain text fallback if media sending is failing on Evolution instance
            return self.send_text_message(group_id, caption)
        except Exception as e:
            logger.error(f"Exceção disparada no envio de mídia: {e}")
            return self.send_text_message(group_id, caption)
