import urllib.request
import urllib.parse
import ssl

base_url = "https://www.nmrcnoida.com"
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

source_id = "1"
dest_id = "16"
data = f"{source_id}#{dest_id}"
encoded_data = urllib.parse.quote(data)
url = f"{base_url}/Captcha/EncryptString?EncryptString={encoded_data}"

req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, context=ctx) as response:
    raw_id = response.read().decode('utf-8')
    
encrypted_id = raw_id.strip('"')

encoded_id = urllib.parse.quote(encrypted_id)
planner_url = f"{base_url}/Passenger-Information/Journey-Planner-and-Fares?id={encoded_id}"

planner_req = urllib.request.Request(planner_url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(planner_req, context=ctx) as planner_response:
    html = planner_response.read().decode('utf-8')
    with open("scratch.html", "w", encoding="utf-8") as f:
        f.write(html)
    print("Done")
