import re
with open('app/assets/dmrc_interactive_map.svg', 'r', encoding='utf-8') as f:
    data = f.read()
texts = re.findall(r'<text.*?</text>', data)
print("First 10 text tags:")
for t in texts[:10]:
    print(t)
