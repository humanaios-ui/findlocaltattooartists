import artwork from './assets/flta-world-gorilla.webp';
import {createHandler} from './worker.mjs';
export default {fetch:createHandler(artwork)};
