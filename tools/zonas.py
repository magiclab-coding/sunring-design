"""Hora estándar (sin horario de verano) de cada ciudad del atlas, en un archivo pequeño."""
import json, subprocess, sys, collections
from datetime import datetime
from zoneinfo import ZoneInfo
from timezonefinder import TimezoneFinder
dist = sys.argv[1]
cities = json.loads(subprocess.check_output(["node", "-e", "const vm=require('vm'),c={};vm.createContext(c);vm.runInContext(require('fs').readFileSync(process.argv[1]+'/atlas.js','utf8')+';this.C=cities',c);console.log(JSON.stringify(c.C))", dist]))
tf = TimezoneFinder(); hours = []
for name, cc, lat, lon in cities:
    z = ZoneInfo(tf.timezone_at(lat=lat, lng=lon))
    # El menor de enero y julio es la hora sin adelanto, en los dos hemisferios.
    hours.append(min(datetime(2026, m, 15, tzinfo=z).utcoffset().total_seconds()/3600 for m in (1, 7)))
byc = collections.defaultdict(collections.Counter)
for (n, cc, *_), h in zip(cities, hours): byc[cc][h] += 1
main = {cc: c.most_common(1)[0][0] for cc, c in byc.items()}
groups = collections.defaultdict(list)
for cc, h in sorted(main.items()): groups[h].append(cc)
rare = collections.defaultdict(list)
for i, ((n, cc, *_), h) in enumerate(zip(cities, hours)):
    if h != main[cc]: rare[h].append(i)
num = lambda h: f"{h:g}"
out = "// Hora oficial sin horario de verano, en horas respecto a UTC, de las ciudades de atlas.js.\n// Cada país lleva la suya y, aparte, las ciudades que no la siguen, por su posición en la lista.\n// Datos de la base de zonas horarias de IANA para 2026. Se genera con tools/zonas.py.\n"
out += "const zoneCountries={" + ",".join(f'"{num(h)}":"{" ".join(c)}"' for h, c in sorted(groups.items())) + "};\n"
out += "const zoneCities={" + ",".join(f'"{num(h)}":[{",".join(map(str, c))}]' for h, c in sorted(rare.items())) + "};\n"
out += """const zoneOfCountry={},zoneOfCity={};
for(const [h,list] of Object.entries(zoneCountries))for(const cc of list.split(' '))zoneOfCountry[cc]=+h;
for(const [h,list] of Object.entries(zoneCities))for(const i of list)zoneOfCity[i]=+h;
const cityZone=i=>zoneOfCity[i]??zoneOfCountry[cities[i][1]];
// Un punto cualquiera toma la hora de la ciudad más cercana del atlas.
let zoneKey='',zoneFound=0;
function zoneAt(lat,lon){
 const key=lat+'/'+lon;if(key===zoneKey)return zoneFound;
 const rad=Math.PI/180,to=(a,b)=>[Math.cos(a*rad)*Math.cos(b*rad),Math.cos(a*rad)*Math.sin(b*rad),Math.sin(a*rad)],[x,y,z]=to(lat,lon);
 let best=-2,index=0;
 cities.forEach((c,i)=>{const [X,Y,Z]=to(c[2],c[3]),near=x*X+y*Y+z*Z;if(near>best){best=near;index=i}});
 zoneKey=key;return zoneFound=cityZone(index);
}
"""
open(dist+"/zonas.js", "w").write(out); print(len(out), len(cities), {c[0]: h for c, h in zip(cities, hours) if c[0] in ("Zaragoza", "London", "New York", "Tokyo", "Sydney", "Mumbai", "Dublin", "Casablanca", "Las Palmas")})
