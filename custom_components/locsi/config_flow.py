"""Beállító varázsló: mDNS felismerés, kézi megadás, PIN-csere."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.const import CONF_HOST, CONF_PIN, CONF_PORT
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.service_info.zeroconf import ZeroconfServiceInfo

from .api import (
    LocsiAuthError,
    LocsiClient,
    LocsiError,
    LocsiLockedError,
    LocsiOutdatedError,
    async_get_cloud,
)
from .const import CONF_CLOUD_TOKEN, CONF_CLOUD_URL, DEFAULT_CLOUD_URL, DOMAIN

PIN_SCHEMA = vol.Schema({vol.Required(CONF_PIN): str})


def _title(esp_id: str) -> str:
    return f"Locsi {esp_id.removeprefix('esp_')}"


class LocsiConfigFlow(ConfigFlow, domain=DOMAIN):
    """Locsi vezérlő hozzáadása."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> LocsiOptionsFlow:
        return LocsiOptionsFlow()

    def __init__(self) -> None:
        self._host = ""
        self._port = 80

    async def _async_check(
        self, host: str, port: int, pin: str
    ) -> tuple[str | None, dict[str, str]]:
        """Visszaadja az esp_id-t, vagy a hibakódot."""
        client = LocsiClient(async_get_clientsession(self.hass), host, port, pin)
        try:
            state = await client.async_get_state()
        except LocsiAuthError:
            return None, {"base": "invalid_auth"}
        except LocsiLockedError:
            return None, {"base": "locked"}
        except LocsiOutdatedError:
            return None, {"base": "outdated"}
        except (LocsiError, ValueError):
            return None, {"base": "cannot_connect"}
        return state["esp_id"], {}

    async def async_step_zeroconf(
        self, discovery_info: ZeroconfServiceInfo
    ) -> ConfigFlowResult:
        esp_id = discovery_info.properties.get("id")
        if not esp_id:
            return self.async_abort(reason="cannot_connect")
        self._host = discovery_info.host
        self._port = discovery_info.port or 80
        await self.async_set_unique_id(esp_id)
        # Ha már fel van véve és megváltozott az IP-címe, frissítjük.
        self._abort_if_unique_id_configured(
            updates={CONF_HOST: self._host, CONF_PORT: self._port}
        )
        self.context["title_placeholders"] = {"name": _title(esp_id)}
        return await self.async_step_zeroconf_confirm()

    async def async_step_zeroconf_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            pin = user_input[CONF_PIN].strip()
            esp_id, errors = await self._async_check(self._host, self._port, pin)
            if esp_id and esp_id != self.unique_id:
                errors = {"base": "wrong_device"}
            elif esp_id:
                return self.async_create_entry(
                    title=_title(esp_id),
                    data={
                        CONF_HOST: self._host,
                        CONF_PORT: self._port,
                        CONF_PIN: pin,
                    },
                )
        return self.async_show_form(
            step_id="zeroconf_confirm",
            data_schema=PIN_SCHEMA,
            errors=errors,
            description_placeholders={"host": self._host},
        )

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            data = {
                CONF_HOST: user_input[CONF_HOST].strip(),
                CONF_PORT: user_input[CONF_PORT],
                CONF_PIN: user_input[CONF_PIN].strip(),
            }
            esp_id, errors = await self._async_check(
                data[CONF_HOST], data[CONF_PORT], data[CONF_PIN]
            )
            if esp_id:
                await self.async_set_unique_id(esp_id, raise_on_progress=False)
                self._abort_if_unique_id_configured(updates=data)
                return self.async_create_entry(title=_title(esp_id), data=data)
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_HOST): str,
                    vol.Required(CONF_PORT, default=80): vol.All(
                        vol.Coerce(int), vol.Range(min=1, max=65535)
                    ),
                    vol.Required(CONF_PIN): str,
                }
            ),
            errors=errors,
        )

    async def async_step_reauth(
        self, entry_data: Mapping[str, Any]
    ) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        entry = self._get_reauth_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            pin = user_input[CONF_PIN].strip()
            esp_id, errors = await self._async_check(
                entry.data[CONF_HOST], entry.data[CONF_PORT], pin
            )
            if esp_id and esp_id != entry.unique_id:
                errors = {"base": "wrong_device"}
            elif esp_id:
                return self.async_update_reload_and_abort(
                    entry, data_updates={CONF_PIN: pin}
                )
        return self.async_show_form(
            step_id="reauth_confirm", data_schema=PIN_SCHEMA, errors=errors
        )


class LocsiOptionsFlow(OptionsFlowWithReload):
    """Opcionális felhő-kapcsolat: naptár-előzmények, kihagyások, okos terv."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            token = user_input.get(CONF_CLOUD_TOKEN, "").strip()
            url = user_input[CONF_CLOUD_URL].strip()
            if not token:
                return self.async_create_entry(data={})
            if not url.startswith("https://"):
                errors = {"base": "https_required"}
            else:
                try:
                    await async_get_cloud(async_get_clientsession(self.hass), url, token)
                except LocsiAuthError:
                    errors = {"base": "invalid_token"}
                except (LocsiError, ValueError):
                    errors = {"base": "cloud_unavailable"}
                else:
                    return self.async_create_entry(
                        data={CONF_CLOUD_TOKEN: token, CONF_CLOUD_URL: url}
                    )
        options = self.config_entry.options
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Optional(
                        CONF_CLOUD_TOKEN,
                        description={"suggested_value": options.get(CONF_CLOUD_TOKEN, "")},
                    ): str,
                    vol.Required(
                        CONF_CLOUD_URL,
                        default=options.get(CONF_CLOUD_URL, DEFAULT_CLOUD_URL),
                    ): str,
                }
            ),
            errors=errors,
        )
