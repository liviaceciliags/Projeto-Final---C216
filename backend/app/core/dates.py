from datetime import date, datetime
from zoneinfo import ZoneInfo

MARKET_TIMEZONE = ZoneInfo("America/Sao_Paulo")


def market_today() -> date:
    return datetime.now(MARKET_TIMEZONE).date()
