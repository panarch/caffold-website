export const theme=process.env.FILM_THEME??'light'
if(!['light','dark'].includes(theme))throw Error('Unknown FILM_THEME '+theme)
export const dark=theme==='dark'
export const root='../.captures/film-locales/'+(dark?'dark/':'')

// The phone header uses the workspace panel color, including in Review.
// The divider is sampled from the rendered list after the light board curve.
export const surfaces={
 light:{appSurface:'#fdfdfd',phoneHeader:'#ffffff',headerSurface:'#fefefe',cardSurface:'#ffffff',dividerColor:'#cdcdcd'},
 dark:{appSurface:'#161616',phoneHeader:'#242424',headerSurface:'#1e1e1e',cardSurface:'#323232',dividerColor:'#4a4a4a'}
}
