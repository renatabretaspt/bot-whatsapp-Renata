from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.triggers.cron import CronTrigger
from app.services.orchestrator import TrackerOrchestrator
from app.database.connection import DatabaseManager
from app.utils.logger import logger
import os

class PipelineScheduler:
    def __init__(self, orchestrator: TrackerOrchestrator):
        self.orchestrator = orchestrator
        self.scheduler = BlockingScheduler()

    def start(self):
        """Configurations of scheduled running hours pulling from .env or config arrays."""
        schedule_hours_str = os.getenv("SCHEDULE_HOURS", "08:00,12:00,18:00,22:00")
        hours_list = [h.strip() for h in schedule_hours_str.split(",") if h.strip()]
        
        logger.info(f"Parametrizando agendamento APScheduler nos horários: {hours_list}")
        
        for hour_str in hours_list:
            try:
                hour, minute = map(int, hour_str.split(":"))
                trigger = CronTrigger(hour=hour, minute=minute)
                self.scheduler.add_job(
                    func=self.orchestrator.run_pipeline,
                    trigger=trigger,
                    id=f"job_deal_pipeline_at_{hour:02d}_{minute:02d}",
                    replace_existing=True
                )
                logger.info(f"Agendador: Tarefa de oferta configurada com sucesso para as {hour_str}")
            except Exception as e:
                logger.error(f"Não foi possível registrar o agendamento para o horário [{hour_str}]: {e}")
                
        # Register a quick debug run options (if debugging mode is flagged on environment)
        # We can also execute a pipeline sweep immediately on startup:
        logger.info("Executando primeira carga de inicialização síncrona...")
        try:
             self.orchestrator.run_pipeline()
        except Exception as startup_err:
             logger.error(f"Falha ao executar carga síncrona inicial: {startup_err}")

        logger.info("Iniciando loop do agendamento APScheduler principal (Bloqueante 24h)...")
        try:
            self.scheduler.start()
        except (KeyboardInterrupt, SystemExit):
            logger.info("Agendador interrompido com sucesso pelo utilizador.")
