export const theme=process.env.FILM_THEME??'light'
if(!['light','dark'].includes(theme))throw Error('Unknown FILM_THEME '+theme)
export const dark=theme==='dark'
export const root='../.captures/film-locales/'+(dark?'dark/':'')
