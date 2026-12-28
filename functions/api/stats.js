import {json} from "./_utils.js";
export async function onRequestGet(){return json({mode:"manual",limit:1000,registration:"signed-code",database_required:false,live_count_available:false})}