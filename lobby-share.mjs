// Fragments never reach preview crawlers. Only the display name goes in
// the query. The room code stays in the fragment and never grants a seat.
export function shareTitle(name){
 if(typeof name==='string'&&/^[\p{L}\p{N}]{1,10}$/u.test(name))return 'Join '+name+'’s game · Des of All Trades'
}
export function sharePage(url,html){
 if(url.pathname!=='/online.html')return
 const host=url.searchParams.get('host')
 const title=shareTitle(host)
 if(!title)return
 return html.replaceAll('Play Des of All Trades',title)
  .replace('property="og:url" content="https://desgame.ca/online.html"', 'property="og:url" content="https://desgame.ca/online.html?host='+encodeURIComponent(host)+'"')
}
