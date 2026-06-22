# Automação Pessoal de Varredura de Ofertas e Publicação no WhatsApp 🚀

Este projeto é uma ferramenta de automação pessoal de nível profissional concebida para monitorar, filtrar, comparar preços históricos e postar de modo 100% autônomo apenas as melhores promoções de produtos brasileiros no WhatsApp.

Projetada especificamente para execução em servidor único, a arquitetura utiliza **Python 3.12**, **Playwright (Chromium)**, **SQLite** para resiliência e histórico, **OpenAI (GPT-4o-mini)** para roteamento copywriter inteligente, e integra-se diretamente com o WhatsApp através do **Evolution API**.

---

## 📌 Arquitetura & Estrutura do Sistema

A automação é dividida em módulos desacoplados com fluxo de execução contínua:

1. **Scrapers (Playwright)**: Coletores independentes rodando em segundo plano que varrem seções de ofertas e promoções do dia de cada marketplace analisando estrutura DOM com retries e logs inteligentes.
2. **Product Filter**: Mecanismo inteligente avaliador de critérios mínimos (Desconto %, Avaliação por Estrelas, Volume de Vendas).
3. **Módulo de Histórico & Anti-Fraude (`is_real_discount`)**: Antes de publicar, o preço atual é cruzado com a tabela `price_history` do SQLite para garantir decréscimo real e impedir falsos descontos (compara com média histórica de preços reais coletados).
4. **Módulo Anti-Duplicação (`already_sent`)**: Utiliza hash MD5 exclusivo para barrar posts redundantes.
5. **AI Formatter (OpenAI)**: Transpila os detalhes crus em redações altamente engajadoras configuradas com emojis, descontos destacados e links limpos.
6. **Evolution API WhatsApp Bridge**: Dispõe envio instantâneo de imagens e descrições com suporte multiplos grupos.
7. **Task Scheduler (APScheduler)**: Daemon que agenda as varreduras diárias (Ex: `08:00`, `12:00`, `18:00`, `22:00`) alimentado por cron.

---

## 📂 Estrutura de Pastas Completa

```text
project/
├── app/
│   ├── scrapers/          # Scrapers direcionados (Shopee, Amazon, ML, Magalu, AliExpress)
│   ├── whatsapp/          # Cliente Evolution API pra envios
│   ├── ai/                # IA Geradora de Títulos e Copys (OpenAI)
│   ├── database/          # SQLite Managers e Inicializações de Schemas
│   ├── scheduler/         # Daemon de agendamento (APScheduler)
│   ├── filters/           # Regras de desconto mínimo, anti-fraude e deduplicação
│   ├── models/            # Dataclasses de tipagem
│   ├── services/          # Orquestrador central de execuções
│   └── utils/             # Logadores rotativos de arquivos
├── logs/                  # Logs rotativos gerados em arquivo
├── tests/                 # Suíte automatizada com Pytest
├── requirements.txt       # Arquivo de dependências Python
├── Dockerfile             # Setup do container com dependências de Navegador
├── docker-compose.yml     # Orquestrador único servidor Docker
├── .env                   # Parâmetros de credenciais (Criado localmente)
└── README.md              # Manual de instrução operacional
```

---

## 🛠️ Instalação Passo a Passo

### Pré-requisitos
Para rodar este bot você precisará ter instalado em sua máquina:
* **Docker** e **Docker Compose** instalados.
* Uma instância ativa da **Evolution API** conectada ao seu celular (usada para envio por grupo).
* Uma API Key da **OpenAI** (para formatação inteligente).

### Passo 1: Clone e Setup Inicial
Navegue ao diretório do projeto e crie o arquivo de configurações de ambiente `.env`:
```bash
cp .env.example .env
```

### Passo 2: Configuração Operacional
Abra o arquivo `.env` gerado e configure suas chaves do sistema:
* **`OPENAI_API_KEY`**: Insira seu token OpenAI.
* **`EVOLUTION_API_URL`**: URL raiz correspondente à sua Evolution (ex: `https://api.seuserver.com`).
* **`EVOLUTION_API_KEY`**: Chave mestre de autoridade de sua API.
* **`WHATSAPP_INSTANCE`**: Nome de sua instância ativa WhatsApp.
* **`GROUP_IDS`**: Insira os IDs dos grupos do WhatsApp para envio (separados por vírgula).
* **`MIN_DISCOUNT`**: Desconto percentual limite para as ofertas passarem no filtro (Padrão: `40`).

---

## 🚀 Execução

A maneira mais prática e recomendada de rodar é utilizando **Docker Compose**, que já monta a estrutura de logs de arquivos rotativos físicos e inicializa o SQLite.

### 1. Iniciar a aplicação em Segundo Plano (Modo Daemon)
```bash
docker-compose up --build -d
```

Este único comando irá compilar a imagem, instalar as dependências, baixar o navegador headless Chromium do Playwright, configurar os esquemas SQL e iniciar o monitor perpétuo.

### 2. Acompanhar a execução de Logs em tempo real
```bash
docker logs -f local_marketplace_tracker
```
Você verá o registro rotativo de scrapers sendo carregados e posts sendo disparados no WhatsApp.

### 3. Verificar o arquivo físico de Logs no seu Servidor
O contêiner monta a pasta `/app/logs` direto na sua máquina host. Para auditar os logs rotativos:
```bash
cat logs/app.log
```

### 4. Parar Execução
```bash
docker-compose down
```

---

## 🧪 Suíte de Testes
Para garantir a sanidade da pipeline e dos filtros sem rodar o navegador inteiro, fornecemos testes automatizados usando `pytest`. 

Para testar localmente fora do container:
```bash
pip install -r requirements.txt
pytest tests/
```

Dentro do contêiner ativo:
```bash
docker exec -it local_marketplace_tracker pytest tests/
```
