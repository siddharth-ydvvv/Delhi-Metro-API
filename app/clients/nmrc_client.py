import urllib.request
import urllib.parse
import urllib.error
import ssl
import re

class NmrcClient:
    def __init__(self):
        self.base_url = "https://www.nmrcnoida.com"
        self._ctx = ssl.create_default_context()
        self._ctx.check_hostname = False
        self._ctx.verify_mode = ssl.CERT_NONE

    def _fetch(self, url: str) -> str:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, context=self._ctx) as response:
            return response.read().decode('utf-8')

    def get_homepage(self) -> str:
        """Fetch the NMRC homepage to extract stations if needed."""
        return self._fetch(self.base_url)

    def get_encrypted_id(self, source_id: str, dest_id: str) -> str:
        """Get the encrypted ID for the journey planner."""
        data = f"{source_id}#{dest_id}"
        encoded_data = urllib.parse.quote(data)
        url = f"{self.base_url}/Captcha/EncryptString?EncryptString={encoded_data}"
        # The response is usually wrapped in double quotes
        raw_id = self._fetch(url)
        return raw_id.strip('"')

    def get_journey_planner_html(self, encrypted_id: str) -> str:
        """Fetch the journey planner results HTML."""
        encoded_id = urllib.parse.quote(encrypted_id)
        url = f"{self.base_url}/Passenger-Information/Journey-Planner-and-Fares?id={encoded_id}"
        return self._fetch(url)
