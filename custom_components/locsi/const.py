"""A Locsi integráció állandói."""

from datetime import timedelta

DOMAIN = "locsi"
SCAN_INTERVAL = timedelta(seconds=10)
# Az eszköz a parancsot szinkron hajtja végre (közben a felhő felé is jelent), ezért bő időkorlát.
REQUEST_TIMEOUT = 25
SCHEDULE_INTERVAL = 60  # mp – helyi ütemezés
CLOUD_INTERVAL = 120  # mp – felhős naptár és okos terv
CONF_CLOUD_TOKEN = "cloud_token"
CONF_CLOUD_URL = "cloud_url"
DEFAULT_CLOUD_URL = "https://slocsi.hu/api.php"
CARD_URL = "/locsi_static/locsi-card.js"
DEFAULT_DURATION = 10
MAX_DURATION = 180  # = firmware MAX_WATER_RUN_MIN
