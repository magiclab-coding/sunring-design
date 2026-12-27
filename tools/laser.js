// Entrada de dist/laser.js: el convertidor de SunEngine y el ZIP, en un solo archivo.
import { strToU8, zipSync } from "fflate";
import { laserFolder } from "@magiclab-coding/sunengine/laser";
globalThis.sunLaserZip = (list) => zipSync(Object.fromEntries(Object.entries(laserFolder(list)).map(([name, text]) => [name, strToU8(text)])));
