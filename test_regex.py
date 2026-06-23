import re
with open('scratch.html', 'r', encoding='utf-8') as f:
    html_content = f.read()

stations_match = re.search(r'Between Stations : <span[^>]*>\s*\(\s*(\d+)\s*Stations\s*\)\s*</span>', html_content, re.IGNORECASE)
timing_match = re.search(r'<strong>\s*Timing:\s*</strong>\s*([^\n<]+)', html_content, re.IGNORECASE)
distance_match = re.search(r'<strong>\s*Distance:\s*</strong>\s*([^\n<]+)', html_content, re.IGNORECASE)
fare_match = re.search(r'ticket-fare-card text-center bg-blue-dark mb-4.*?<p class="text-white"><i class="bi bi-currency-rupee"></i>\s*(\d+)/-</p>', html_content, re.DOTALL | re.IGNORECASE)
concessional_match = re.search(r'ticket-fare-card text-center bg-pink.*?<p class="text-white"><i class="bi bi-currency-rupee"></i>\s*(\d+)/-</p>', html_content, re.DOTALL | re.IGNORECASE)

print('stations:', stations_match.group(1) if stations_match else None)
print('timing:', timing_match.group(1).strip() if timing_match else None)
print('distance:', distance_match.group(1).strip() if distance_match else None)
print('fare:', fare_match.group(1) if fare_match else None)
print('concessional:', concessional_match.group(1) if concessional_match else None)

