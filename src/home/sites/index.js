// The order here is the order of the field buttons on the page.
import food from './food.js';
import beauty from './beauty.js';
import build from './build.js';
import shop from './shop.js';
import law from './law.js';
import clinic from './clinic.js';
import service from './service.js';
import events from './events.js';

export default Object.fromEntries([food, beauty, build, shop, law, clinic, service, events].map(f => [f.id, f]));
