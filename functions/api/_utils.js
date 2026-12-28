export const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
export const fail=(message,status=400)=>json({error:message},status);
export const sameOrigin=request=>{const origin=request.headers.get("Origin");return !!origin&&origin===new URL(request.url).origin;};
export async function body(request){try{return await request.json()}catch{return null}}