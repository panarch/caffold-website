export const theme=process.env.FILM_THEME??'light'
if(!['light','dark'].includes(theme))throw Error('Unknown FILM_THEME '+theme)
export const dark=theme==='dark'
export const root='../.captures/film-locales/'+(dark?'dark/':'')

// Workspace base, header and raised cards from the pinned product. The
// divider is sampled from the rendered list, after the light board curve.
export const surfaces={
 light:{appSurface:'#fdfdfd',headerSurface:'#fefefe',cardSurface:'#ffffff',dividerColor:'#cdcdcd'},
 dark:{appSurface:'#161616',headerSurface:'#1e1e1e',cardSurface:'#323232',dividerColor:'#4a4a4a'}
}
