"""A Locsi integráció állandói."""

from datetime import timedelta

DOMAIN = "locsi"
SCAN_INTERVAL = timedelta(seconds=10)
# Az eszköz a parancsot szinkron hajtja végre (közben a felhő felé is jelent), ezért bő időkorlát.
REQUEST_TIMEOUT = 25
DEFAULT_DURATION = 10
MAX_DURATION = 180  # = firmware MAX_WATER_RUN_MIN
